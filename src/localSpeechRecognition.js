const SAMPLE_RATE = 16000
const MODEL_ID = 'Xenova/whisper-base'

let transcriberPromise

async function getTranscriber() {
  if (!transcriberPromise) {
    transcriberPromise = import('@huggingface/transformers')
      .then(({ pipeline }) => pipeline('automatic-speech-recognition', MODEL_ID))
      .catch((error) => {
        transcriberPromise = null
        throw error
      })
  }

  return transcriberPromise
}

function downsampleBuffer(buffer, inputSampleRate, targetSampleRate) {
  if (!buffer.length || inputSampleRate === targetSampleRate) {
    return new Float32Array(buffer)
  }
  const ratio = inputSampleRate / targetSampleRate
  const newLength = Math.max(1, Math.round(buffer.length / ratio))
  const result = new Float32Array(newLength)
  let offsetResult = 0
  let offsetBuffer = 0

  while (offsetResult < result.length) {
    const nextOffsetBuffer = Math.round((offsetResult + 1) * ratio)
    let accum = 0
    let count = 0
    for (let i = offsetBuffer; i < nextOffsetBuffer && i < buffer.length; i += 1) {
      accum += buffer[i]
      count += 1
    }
    result[offsetResult] = count > 0 ? accum / count : 0
    offsetResult += 1
    offsetBuffer = nextOffsetBuffer
  }

  return result
}

function mergeChunks(chunks) {
  const totalLength = chunks.reduce((sum, item) => sum + item.length, 0)
  const merged = new Float32Array(totalLength)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.length
  }
  return merged
}

export async function recordPcmAudio(stream, durationMs = 5000) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext
  if (!AudioContextConstructor) {
    throw new Error('This browser does not support audio recording.')
  }

  const audioContext = new AudioContextConstructor()
  if (audioContext.state === 'suspended') {
    await audioContext.resume()
  }

  const source = audioContext.createMediaStreamSource(stream)
  const processor = audioContext.createScriptProcessor(4096, 1, 1)
  const silentGain = audioContext.createGain()
  silentGain.gain.value = 0

  const pcmChunks = []
  let finished = false

  processor.onaudioprocess = (event) => {
    if (finished) return
    const input = event.inputBuffer.getChannelData(0)
    pcmChunks.push(new Float32Array(input))
  }

  source.connect(processor)
  processor.connect(silentGain)
  silentGain.connect(audioContext.destination)

  return new Promise((resolve) => {
    const stopRecording = async () => {
      if (finished) return
      finished = true
      window.clearTimeout(timer)
      try {
        processor.disconnect()
        source.disconnect()
        silentGain.disconnect()
      } catch {
        // Ignore disconnect errors during cleanup
      }
      const rawSamples = mergeChunks(pcmChunks)
      const resampled = downsampleBuffer(rawSamples, audioContext.sampleRate, SAMPLE_RATE)
      try {
        await audioContext.close()
      } catch {
        // Ignore close errors
      }
      resolve(resampled)
    }

    const timer = window.setTimeout(stopRecording, durationMs)
  })
}

export async function transcribeAudioBlob(input, language) {
  let audioData = input

  if (input instanceof Blob) {
    if (typeof OfflineAudioContext === 'undefined') {
      throw new Error('This browser does not support local audio processing.')
    }
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext
    if (!AudioContextConstructor) {
      throw new Error('This browser does not support local audio processing.')
    }
    const audioContext = new AudioContextConstructor()
    try {
      const arrayBuffer = await input.arrayBuffer()
      if (!arrayBuffer.byteLength) {
        throw new Error('No audio was recorded. Please try again.')
      }
      const decodedAudio = await audioContext.decodeAudioData(arrayBuffer)
      const frameCount = Math.ceil(decodedAudio.duration * SAMPLE_RATE)
      if (!frameCount) throw new Error('No recorded audio was available to transcribe.')

      const offlineContext = new OfflineAudioContext(1, frameCount, SAMPLE_RATE)
      const src = offlineContext.createBufferSource()
      src.buffer = decodedAudio
      src.connect(offlineContext.destination)
      src.start()
      const resampledAudio = await offlineContext.startRendering()
      audioData = resampledAudio.getChannelData(0)
    } finally {
      await audioContext.close()
    }
  }

  if (!(audioData instanceof Float32Array) || !audioData.length) {
    throw new Error('No recorded audio was available to transcribe.')
  }

  const transcriber = await getTranscriber()
  const result = await transcriber(audioData, {
    language: language === 'hi-IN' ? 'hindi' : 'english',
    task: 'transcribe',
  })

  return String(result?.text || '').trim()
}