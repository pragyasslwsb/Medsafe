const spokenNumberWords = new Map([
  ['zero', 0], ['oh', 0], ['one', 1], ['two', 2], ['three', 3], ['four', 4],
  ['five', 5], ['six', 6], ['seven', 7], ['eight', 8], ['nine', 9], ['ten', 10],
  ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fourteen', 14],
  ['fifteen', 15], ['sixteen', 16], ['seventeen', 17], ['eighteen', 18],
  ['nineteen', 19], ['twenty', 20], ['thirty', 30], ['forty', 40],
  ['fifty', 50], ['sixty', 60], ['seventy', 70], ['eighty', 80],
  ['ninety', 90], ['hundred', 100], ['thousand', 1000],
  ['\u0936\u0942\u0928\u094d\u092f', 0],
  ['\u090f\u0915', 1],
  ['\u0926\u094b', 2],
  ['\u0924\u0940\u0928', 3],
  ['\u091a\u093e\u0930', 4],
  ['\u092a\u093e\u0901\u091a', 5],
  ['\u092a\u093e\u0902\u091a', 5],
  ['\u091b\u0939', 6],
  ['\u0938\u093e\u0924', 7],
  ['\u0906\u0920', 8],
  ['\u0928\u094c', 9],
  ['\u0926\u0938', 10],
  ['\u0917\u094d\u092f\u093e\u0930\u0939', 11],
  ['\u092c\u093e\u0930\u0939', 12],
  ['\u0924\u0947\u0930\u0939', 13],
  ['\u091a\u094c\u0926\u0939', 14],
  ['\u092a\u0902\u0926\u094d\u0930\u0939', 15],
  ['\u0938\u094b\u0932\u0939', 16],
  ['\u0938\u0924\u094d\u0930\u0939', 17],
  ['\u0905\u0920\u093e\u0930\u0939', 18],
  ['\u0909\u0928\u094d\u0928\u0940\u0938', 19],
  ['\u092c\u0940\u0938', 20],
  ['\u0924\u0940\u0938', 30],
  ['\u091a\u093e\u0932\u0940\u0938', 40],
  ['\u092a\u091a\u093e\u0938', 50],
  ['\u0938\u093e\u0920', 60],
  ['\u0938\u0924\u094d\u0924\u0930', 70],
  ['\u0905\u0938\u094d\u0938\u0940', 80],
  ['\u0928\u092c\u094d\u092c\u0947', 90],
  ['\u0938\u094c', 100],
  ['\u0938\u094c', 100],
  ['\u0939\u091c\u093e\u0930', 1000],
])

function collapseSpacedDigits(text) {
  return text.replace(/(?:\b\d\b[\s,-]*){2,4}/g, (match) => match.replace(/[\s,-]+/g, ''))
}

function firstSpokenNumber(text) {
  const collapsed = collapseSpacedDigits(text)
  const numericMatch = /\b\d{1,4}\b/.exec(collapsed)
  if (numericMatch) return Number(numericMatch[0])

  const tokens = collapsed.toLowerCase().match(/[a-z]+|[\u0900-\u097f]+/g) || []
  let numberTokens = []
  let total = 0
  let current = 0
  let singleDigitChain = ''

  const flushSingleDigits = () => {
    if (!singleDigitChain) return null
    const val = Number(singleDigitChain)
    singleDigitChain = ''
    return Number.isFinite(val) ? val : null
  }

  const finishNumber = () => {
    const chainVal = flushSingleDigits()
    if (chainVal !== null && !numberTokens.length) return chainVal
    if (!numberTokens.length) return null
    const value = total + current
    numberTokens = []
    total = 0
    current = 0
    return value
  }

  for (const token of tokens) {
    if (token === 'and' && numberTokens.length) continue

    const value = spokenNumberWords.get(token)
    if (value === undefined) {
      const completed = finishNumber()
      if (completed !== null) return completed
      continue
    }

    if (value >= 0 && value <= 9 && !numberTokens.length && singleDigitChain.length < 4) {
      singleDigitChain += String(value)
      continue
    }

    if (singleDigitChain) {
      const prefixNum = Number(singleDigitChain)
      singleDigitChain = ''
      current += prefixNum
    }

    numberTokens.push(token)
    if (value === 100 || value === 1000) {
      if (value === 100) {
        current = (current || 1) * value
      } else {
        total += (current || 1) * value
        current = 0
      }
    } else {
      current += value
    }
  }

  return finishNumber()
}

export function collectSpeechResults(
  results,
  resultIndex = 0,
  initialFinalTranscript = '',
  initialLastFinalIndex = 0,
) {
  let finalTranscript = initialFinalTranscript
  let interimTranscript = ''
  let lastFinalResultIndex = initialLastFinalIndex

  if (!results || typeof results.length !== 'number') {
    return {
      finalTranscript,
      interimTranscript,
      lastFinalResultIndex,
    }
  }

  const startIndex = Math.max(0, Number(resultIndex) || 0)

  for (let i = startIndex; i < results.length; i += 1) {
    const item = results[i]
    const transcript = String(item?.[0]?.transcript || '').trim()
    if (!transcript) continue

    if (item.isFinal) {
      if (i >= lastFinalResultIndex) {
        finalTranscript = [finalTranscript, transcript].filter(Boolean).join(' ').trim()
        lastFinalResultIndex = i + 1
      }
    } else {
      interimTranscript = [interimTranscript, transcript].filter(Boolean).join(' ').trim()
    }
  }

  return {
    finalTranscript,
    interimTranscript,
    lastFinalResultIndex,
  }
}

export function parseSpokenReading(transcript, selectedType) {
  const devanagariDigits = '\u0966\u0967\u0968\u0969\u096a\u096b\u096c\u096d\u096e\u096f'
  if (typeof transcript !== 'string' || !transcript.trim()) {
    throw new Error('No speech was recognized. Please try again or type the reading.')
  }

  const normalized = collapseSpacedDigits(
    transcript
      .trim()
      .replace(/[\u0966-\u096f]/g, (digit) => String(devanagariDigits.indexOf(digit))),
  )

  const isBloodPressure = /\bbp\b|blood pressure|\u092c\u0940\u092a\u0940|\u092c\u094d\u0932\u0921\s*\u092a\u094d\u0930\u0947\u0936\u0930/i.test(normalized)
  const isSugar = /sugar|glucose|\u0936\u0941\u0917\u0930|\u0917\u094d\u0932\u0942\u0915\u094b\u091c\u093c|\u0917\u094d\u0932\u0942\u0915\u094b\u091c/i.test(normalized)
  const pulseMatch = /(?:\b(?:pulse|heart\s*rate|hr)\b|\u092a\u0932\u094d\u0938|\u0939\u093e\u0930\u094d\u091f\s*\u0930\u0947\u091f)[^\d]{0,20}(\b\d{1,4}\b)/i.exec(normalized)

  const numbersText = pulseMatch
    ? `${normalized.slice(0, pulseMatch.index)} ${normalized.slice(pulseMatch.index + pulseMatch[0].length)}`
    : normalized

  const type = isBloodPressure ? 'bp' : isSugar ? 'sugar' : pulseMatch ? 'bp' : selectedType
  const numbers = numbersText.match(/\b\d{1,4}\b/g)?.map(Number) || []

  if (type === 'bp') {
    if (numbers.length < 2) {
      if (pulseMatch && !isBloodPressure) {
        return {
          type,
          value: '',
          systolic: '',
          diastolic: '',
          pulse: pulseMatch[1],
          context: 'random',
        }
      }
      throw new Error('Please say both blood pressure numbers, such as "BP 130 over 85".')
    }

    return {
      type: 'bp',
      value: '',
      systolic: String(numbers[0]),
      diastolic: String(numbers[1]),
      pulse: pulseMatch ? pulseMatch[1] : '',
      context: 'random',
    }
  }

  const sugarValue = numbers[0] ?? firstSpokenNumber(numbersText)
  if (sugarValue === null || sugarValue === undefined) {
    throw new Error('Please say a blood sugar number, such as "sugar 140".')
  }

  const lower = normalized.toLowerCase()
  let context = 'random'
  if (/fasting|empty stomach|\u0916\u093e\u0932\u0940\s*\u092a\u0947\u091f/i.test(lower)) {
    context = 'fasting'
  } else if (/after meal|post meal|\u0916\u093e\u0928\u093e|\u0916\u093e\u0928\u0947\s*\u0915\u0947\s*\u092c\u093e\u0926/i.test(lower)) {
    context = 'after meal'
  }

  return {
    type: 'sugar',
    value: String(sugarValue),
    systolic: '',
    diastolic: '',
    pulse: '',
    context,
  }
}