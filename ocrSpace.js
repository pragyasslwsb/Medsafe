import { classifyPrintedRange } from './reportClassification.js'

export const OCR_SPACE_MAX_BYTES = 1024 * 1024

export class OcrSpaceError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'OcrSpaceError'
    this.code = code
  }
}

export async function readOcrSpaceText(buffer, mediaType, { apiKey, fetchImpl = fetch } = {}) {
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new OcrSpaceError('API_KEY_MISSING', 'OCR.Space is not configured.')
  }
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw new OcrSpaceError('INVALID_FILE', 'The uploaded file is invalid.')
  }
  if (buffer.length > OCR_SPACE_MAX_BYTES) {
    throw new OcrSpaceError('FILE_TOO_LARGE', 'OCR.Space accepts files up to 1 MB.')
  }

  const fileExtension = {
    'application/pdf': 'pdf',
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }[mediaType]
  if (!fileExtension) {
    throw new OcrSpaceError('UNSUPPORTED_FILE', 'This file type is not supported by OCR.Space.')
  }

  const form = new FormData()
  form.set('apikey', apiKey.trim())
  form.set('language', 'eng')
  form.set('isOverlayRequired', 'false')
  form.set('file', new Blob([buffer], { type: mediaType }), `upload.${fileExtension}`)

  let response
  try {
    response = await fetchImpl('https://api.ocr.space/parse/image', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(30_000),
    })
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw new OcrSpaceError('TIMEOUT', 'OCR.Space took too long to respond.')
    }
    throw new OcrSpaceError('NETWORK', 'OCR.Space could not be reached.')
  }

  let result
  try {
    result = await response.json()
  } catch {
    throw new OcrSpaceError('INVALID_RESPONSE', 'OCR.Space returned an unreadable response.')
  }

  if (!response.ok) {
    if (response.status === 429) {
      throw new OcrSpaceError('QUOTA', 'OCR.Space request quota is unavailable.')
    }
    if ([401, 403].includes(response.status)) {
      throw new OcrSpaceError('AUTH', 'OCR.Space credentials were not accepted.')
    }
    throw new OcrSpaceError('PROVIDER', 'OCR.Space could not process this upload.')
  }

  const providerErrors = Array.isArray(result?.ErrorMessage)
    ? result.ErrorMessage.join(' ')
    : typeof result?.ErrorMessage === 'string'
      ? result.ErrorMessage
      : ''
  const failed = result?.IsErroredOnProcessing === true
    || String(result?.IsErroredOnProcessing).toLowerCase() === 'true'
    || Number(result?.OCRExitCode) >= 3
  if (failed) {
    if (/api[\s_-]?key|unauthorized|authentication/i.test(providerErrors)) {
      throw new OcrSpaceError('AUTH', 'OCR.Space credentials were not accepted.')
    }
    if (/page.{0,30}(?:limit|maximum|only)|(?:limit|maximum).{0,30}page/i.test(providerErrors)) {
      throw new OcrSpaceError('PDF_PAGE_LIMIT', 'OCR.Space free processing supports PDFs up to 3 pages.')
    }
    if (/quota|daily limit|monthly limit|rate limit/i.test(providerErrors)) {
      throw new OcrSpaceError('QUOTA', 'OCR.Space request quota is unavailable.')
    }
    throw new OcrSpaceError('PROVIDER', 'OCR.Space could not process this upload.')
  }

  if (!Array.isArray(result?.ParsedResults)) {
    throw new OcrSpaceError('INVALID_RESPONSE', 'OCR.Space returned no readable result.')
  }

  const text = result.ParsedResults
    .map((item) => typeof item?.ParsedText === 'string' ? item.ParsedText : '')
    .join('\n')
    .trim()
  if (!text) {
    throw new OcrSpaceError('EMPTY_RESULT', 'OCR.Space could not read text from this file.')
  }
  return text.slice(0, 100_000)
}

function normalizedLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').replace(/^[\s•*|]+|[\s|]+$/g, '').trim())
    .filter(Boolean)
}

function isPersonalOrAdministrativeLine(line) {
  return /^(?:patient(?:\s+(?:name|id|no|number))?|name|dob|date of birth|age|sex|gender|phone|mobile|address|mrn|registration(?:\s+(?:id|no|number))?|accession(?:\s+(?:id|no|number))?|report(?:\s+(?:date|id|no|number))?|hospital|clinic|doctor|prescriber)\b/i.test(line)
}

const strengthPattern = /\b\d+(?:\.\d+)?\s*(?:mg|mcg|μg|µg|g|ml|mL|iu|units?|%|meq|mmol)\b/i
const frequencyPattern = /\b(?:once\s+daily|twice\s+daily|once\s+a\s+day|twice\s+a\s+day|thrice\s+a\s+day|every\s+\d+\s+hours?|(?:\d+\s+)?times?\s+(?:a|per)\s+day|once|twice|thrice|daily|weekly|od|bd|bid|tid|qid|sos|prn|hs)\b|\b\d+\s*[-–/]\s*\d+\s*[-–/]\s*\d+\b/i
const timingPattern = /\b(?:before|after)\s+(?:food|meals?|eating)\b|\b(?:morning|afternoon|evening|night|bedtime)\b/i
const durationPattern = /\b(?:for\s+)?\d+\s*(?:days?|weeks?|months?)\b/i
const medicineLabelPattern = /^(?:(?:medicine|medication|drug|rx)\s*[:=-]\s*|(?:tab(?:let)?|cap(?:sule)?|syr(?:up)?|inj(?:ection)?|drops?|cream|ointment|suspension)\.?\s+)/i

export function parsePrescriptionOcrText(text) {
  const medicines = []
  for (const line of normalizedLines(text)) {
    if (isPersonalOrAdministrativeLine(line)) continue
    const labeled = medicineLabelPattern.exec(line)
    const body = labeled ? line.slice(labeled[0].length).trim() : line
    const strength = strengthPattern.exec(body)
    const frequency = frequencyPattern.exec(body)
    if (!labeled && !(strength && frequency)) continue

    const nameEnd = strength
      ? strength.index
      : frequency
        ? frequency.index
        : body.length
    const name = body.slice(0, nameEnd).replace(/[\s,;:=-]+$/, '').trim()
    if (!name || name.length > 120 || !/[a-z]/i.test(name)) continue

    const timing = timingPattern.exec(body)
    const duration = durationPattern.exec(body)
    const instructions = body.slice(name.length).replace(/^[\s,;:=-]+/, '').trim()
    const medicine = {
      name,
      generic_name: '',
      dose: strength?.[0]?.trim() || '',
      frequency: frequency?.[0]?.trim() || '',
      timing: timing?.[0]?.trim() || '',
      duration: duration?.[0]?.trim() || '',
      instructions,
      hindi: '',
      confidence: 0,
      uncertain_fields: ['generic_name', 'hindi'],
    }
    for (const field of ['dose', 'frequency', 'timing', 'duration']) {
      if (!medicine[field]) medicine.uncertain_fields.push(field)
    }
    medicines.push(medicine)
  }

  return {
    medicines,
    unclear: [
      'OCR text is not verified. Confirm every medicine name and instruction against the original prescription; no generic names or missing directions were inferred.',
      ...(medicines.length ? [] : ['No clearly labeled medicine lines could be extracted. Enter details manually after checking the original prescription.']),
    ],
    source: 'ocr-space',
  }
}

const labResultPattern = /(?:^|[\s:])([<>≤≥]?\s*[+-]?(?:\d+(?:\.\d+)?|\.\d+)|positive|negative|reactive|non[\s-]?reactive)(?=\s|$)/i
const labRangePattern = /(?:^|[\s|])(\[\s*(?:(?:<=|>=|≤|≥|<|>)\s*)?\d+(?:\.\d+)?(?:\s*(?:-|–|—|to)\s*\d+(?:\.\d+)?)?\s*\]|(?:(?:<=|>=|≤|≥|<|>)\s*\d+(?:\.\d+)?|\d+(?:\.\d+)?\s*(?:-|–|—|to)\s*\d+(?:\.\d+)?))\s*$/i

function explainLabResult(test) {
  const result = [test.value, test.unit].filter(Boolean).join(' ')
  if (test.status === 'low') {
    return `${result} report ki printed range (${test.reference_range}) se neeche hai.`
  }
  if (test.status === 'high') {
    return `${result} report ki printed range (${test.reference_range}) se upar hai.`
  }
  if (test.status === 'normal') {
    return `${result} report ki printed range (${test.reference_range}) ke andar hai.`
  }
  return 'Is result ke saath saaf printed reference range nahi mili, isliye high/low classify nahi kiya gaya.'
}

export function parseLabReportOcrText(text) {
  const tests = []
  const seen = new Set()
  for (const line of normalizedLines(text)) {
    if (isPersonalOrAdministrativeLine(line)) continue

    const rangeMatch = labRangePattern.exec(line)
    const printedRange = rangeMatch
      ? rangeMatch[1].replace(/^\[|\]$/g, '').replace(/\s+/g, ' ').trim()
      : ''
    const resultLine = rangeMatch ? line.slice(0, rangeMatch.index).trim() : line
    const resultMatch = labResultPattern.exec(resultLine)
    if (!resultMatch) continue

    const value = resultMatch[1].replace(/\s+/g, ' ').trim()
    const tokenStart = resultMatch.index + resultMatch[0].length - resultMatch[1].length
    const name = resultLine.slice(0, tokenStart).replace(/[\s:|,;-]+$/, '').trim()
    if (!name || name.length > 160 || !/[a-z]/i.test(name)) continue

    const unit = resultLine.slice(tokenStart + resultMatch[1].length)
      .replace(/^[\s:|,;-]+/, '')
      .replace(/^(?:reference\s*(?:range)?\s*:?\s*)/i, '')
      .trim()
    const key = `${name.toLowerCase()}|${value.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)

    const test = {
      name,
      value,
      unit,
      reference_range: printedRange,
      status: classifyPrintedRange(value, printedRange),
      meaning: '',
      method: '',
    }
    test.meaning = explainLabResult(test)
    tests.push(test)
  }

  const outsideRangeCount = tests.filter((test) => test.status === 'low' || test.status === 'high').length
  const normalCount = tests.filter((test) => test.status === 'normal').length
  const unknownCount = tests.filter((test) => test.status === 'unknown').length
  return {
    tests,
    summary: tests.length
      ? [
        `Report se ${tests.length} result(s) padhe gaye.`,
        outsideRangeCount ? `${outsideRangeCount} result(s) printed range se bahar hain.` : '',
        normalCount ? `${normalCount} result(s) printed range ke andar hain.` : '',
        unknownCount ? `${unknownCount} result(s) ko range ke bina classify nahi kiya gaya.` : '',
        'Yeh sirf report ki printed range se tulna hai, diagnosis nahi. Har number original report se milayein aur doctor se baat karein.',
      ].filter(Boolean).join(' ')
      : 'No result rows could be separated from the OCR text. Check the original report and enter the values manually.',
    questions_for_doctor: [],
    unclear: [
      'OCR is not a medical verifier. Confirm each test name, value, unit, reference range, and classification against the original report.',
      ...(tests.length ? [] : ['No clear lab result rows were extracted from this file.']),
    ],
    source: 'ocr-space',
  }
}
