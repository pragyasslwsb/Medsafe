const OCR_MODEL_ID = 'Xenova/trocr-small-printed'

const numberWords = new Map([
  ['zero', '0'], ['oh', '0'], ['one', '1'], ['two', '2'], ['three', '3'],
  ['four', '4'], ['five', '5'], ['six', '6'], ['seven', '7'], ['eight', '8'],
  ['nine', '9'], ['ten', '10'], ['eleven', '11'], ['twelve', '12'],
  ['thirteen', '13'], ['fourteen', '14'], ['fifteen', '15'], ['sixteen', '16'],
  ['seventeen', '17'], ['eighteen', '18'], ['nineteen', '19'], ['twenty', '20'],
  ['thirty', '30'], ['forty', '40'], ['fifty', '50'], ['sixty', '60'],
  ['seventy', '70'], ['eighty', '80'], ['ninety', '90'],
])

let recognizerPromise

async function getMeterRecognizer() {
  if (!recognizerPromise) {
    recognizerPromise = import('@huggingface/transformers')
      .then(({ pipeline }) => pipeline('image-to-text', OCR_MODEL_ID))
      .catch((error) => {
        recognizerPromise = null
        throw error
      })
  }

  return recognizerPromise
}

function applyThreshold(ctx, width, height, cutoff = 120) {
  const imageData = ctx.getImageData(0, 0, width, height)
  const data = imageData.data
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    const val = lum < cutoff ? 0 : 255
    data[i] = val
    data[i + 1] = val
    data[i + 2] = val
  }
  ctx.putImageData(imageData, 0, 0)
}

function renderVariantToDataUrl(img, mode) {
  const srcW = img.width || 1
  const srcH = img.height || 1

  let cropX = 0
  let cropY = 0
  let cropW = srcW
  let cropH = srcH

  if (mode === 'center') {
    cropW = Math.max(1, Math.round(srcW * 0.75))
    cropH = Math.max(1, Math.round(srcH * 0.6))
    cropX = Math.max(0, Math.round((srcW - cropW) / 2))
    cropY = Math.max(0, Math.round((srcH - cropH) * 0.28))
  }

  const maxSide = 960
  const scale = Math.min(1.5, maxSide / Math.max(cropW, cropH))
  const width = Math.max(1, Math.round(cropW * scale))
  const height = Math.max(1, Math.round(cropH * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''

  ctx.filter =
    mode === 'threshold'
      ? 'grayscale(1) contrast(1.8)'
      : mode === 'bright'
        ? 'grayscale(1) contrast(1.5) brightness(1.2)'
        : mode === 'center'
          ? 'grayscale(1) contrast(1.7) brightness(1.06)'
          : 'grayscale(1) contrast(1.5) brightness(1.04)'

  ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, width, height)
  if (mode === 'threshold') {
    applyThreshold(ctx, width, height, 120)
  }
  return canvas.toDataURL('image/png')
}

function loadImageVariants(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the selected photo.'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Could not load the selected photo.'))
      img.onload = () => {
        const urls = [
          renderVariantToDataUrl(img, 'full'),
          renderVariantToDataUrl(img, 'center'),
          renderVariantToDataUrl(img, 'bright'),
          renderVariantToDataUrl(img, 'threshold'),
        ].filter(Boolean)
        resolve(urls)
      }
      img.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

function normalizeOcrTextForNumbers(rawText) {
  return String(rawText || '')
    .replace(/\bpoint\b/gi, '.')
    .replace(/\b[a-z]+\b/gi, (word) => {
      const mapped = numberWords.get(word.toLowerCase())
      return mapped !== undefined ? mapped : word
    })
}

export function parseMeterReadingFromText(rawText, preferredType = 'sugar') {
  const text = normalizeOcrTextForNumbers(rawText).trim()
  const matches = text.match(/\d{1,4}(?:\.\d{1,2})?/g)?.map(Number) || []

  if (!matches.length) {
    throw new Error('No clear numbers found on the meter photo. Please try a clearer photo or enter manually.')
  }

  const hasBpCue = /\b(?:bp|sys|dia|mmhg|pulse|hr)\b/i.test(text)
  const resolvedType = hasBpCue || (preferredType === 'bp' && matches.length >= 2)
    ? 'bp'
    : 'sugar'

  if (resolvedType === 'bp') {
    const bpCandidates = matches.filter((n) => n >= 35 && n <= 260)
    if (bpCandidates.length < 2) {
      throw new Error('Could not read both systolic and diastolic BP numbers from the photo.')
    }

    const sortedTwo = [...bpCandidates.slice(0, 2)].sort((a, b) => b - a)
    const systolic = sortedTwo[0]
    const diastolic = sortedTwo[1]
    const pulseCandidate = bpCandidates.slice(2).find((n) => n >= 35 && n <= 220)

    return {
      type: 'bp',
      value: '',
      systolic: String(systolic),
      diastolic: String(diastolic),
      pulse: pulseCandidate ? String(pulseCandidate) : '',
      context: 'random',
      confidence: 0.72,
    }
  }

  const sugarCandidate = matches.find((n) => n >= 2 && n <= 650) ?? matches[0]
  return {
    type: 'sugar',
    value: String(sugarCandidate),
    systolic: '',
    diastolic: '',
    pulse: '',
    context: 'random',
    confidence: 0.72,
  }
}

async function runTesseractFallback(dataUrl) {
  try {
    const mod = await import('tesseract.js')
    const Tesseract = mod.default || mod
    const res = await Tesseract.recognize(dataUrl, 'eng')
    return String(res?.data?.text || '').trim()
  } catch {
    return ''
  }
}

export async function extractMeterReadingFromPhoto(file, preferredType = 'sugar') {
  const variants = await loadImageVariants(file)
  const recognizer = await getMeterRecognizer()
  let lastText = ''

  for (const dataUrl of variants) {
    const output = await recognizer(dataUrl)
    const firstEntry = Array.isArray(output) ? output[0] : output
    const extractedText = String(firstEntry?.generated_text || firstEntry?.text || '').trim()
    if (extractedText) lastText = extractedText
    console.log('[localMeterReader] raw OCR text:', extractedText)

    try {
      return {
        text: extractedText,
        ...parseMeterReadingFromText(extractedText, preferredType),
      }
    } catch {
      // Try next variant
    }
  }

  // Fallback to Tesseract on full and threshold variants
  for (const idx of [0, 3]) {
    if (!variants[idx]) continue
    const tessText = await runTesseractFallback(variants[idx])
    if (tessText) lastText = tessText
    console.log('[localMeterReader] tesseract fallback text:', tessText)

    try {
      return {
        text: tessText,
        ...parseMeterReadingFromText(tessText, preferredType),
      }
    } catch {
      // Continue
    }
  }

  return {
    text: lastText,
    ...parseMeterReadingFromText(lastText, preferredType),
  }
}
