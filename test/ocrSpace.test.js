import assert from 'node:assert/strict'
import test from 'node:test'
import {
  OCR_SPACE_MAX_BYTES,
  OcrSpaceError,
  parseLabReportOcrText,
  parsePrescriptionOcrText,
  readOcrSpaceText,
} from '../ocrSpace.js'

test('submits the upload to OCR.Space using server-side multipart credentials', async () => {
  let capturedUrl
  let capturedOptions
  const text = await readOcrSpaceText(Buffer.from('%PDF-1.7\n'), 'application/pdf', {
    apiKey: 'server-only-key',
    fetchImpl: async (url, options) => {
      capturedUrl = url
      capturedOptions = options
      return new Response(JSON.stringify({
        IsErroredOnProcessing: false,
        ParsedResults: [{ ParsedText: 'Hemoglobin 13.5 g/dL 12.0-16.0' }],
      }), { status: 200 })
    },
  })

  assert.equal(capturedUrl, 'https://api.ocr.space/parse/image')
  assert.equal(capturedOptions.method, 'POST')
  assert.equal(capturedOptions.body.get('apikey'), 'server-only-key')
  assert.equal(capturedOptions.body.get('language'), 'eng')
  assert.equal(capturedOptions.body.get('file').type, 'application/pdf')
  assert.equal(text, 'Hemoglobin 13.5 g/dL 12.0-16.0')
})

test('rejects missing credentials and files above the OCR.Space size limit before networking', async () => {
  let requestCount = 0
  const fetchImpl = async () => {
    requestCount += 1
    throw new Error('fetch should not be called')
  }
  await assert.rejects(
    readOcrSpaceText(Buffer.from('file'), 'image/png', { fetchImpl }),
    (error) => error instanceof OcrSpaceError && error.code === 'API_KEY_MISSING',
  )
  await assert.rejects(
    readOcrSpaceText(Buffer.alloc(OCR_SPACE_MAX_BYTES + 1), 'image/png', { apiKey: 'test', fetchImpl }),
    (error) => error instanceof OcrSpaceError && error.code === 'FILE_TOO_LARGE',
  )
  assert.equal(requestCount, 0)
})

test('reports provider failures and empty OCR without returning fabricated text', async () => {
  await assert.rejects(
    readOcrSpaceText(Buffer.from('file'), 'image/jpeg', {
      apiKey: 'test',
      fetchImpl: async () => new Response(JSON.stringify({
        IsErroredOnProcessing: true,
        ErrorMessage: ['PDF page limit exceeded'],
      }), { status: 200 }),
    }),
    (error) => error instanceof OcrSpaceError && error.code === 'PDF_PAGE_LIMIT',
  )
  await assert.rejects(
    readOcrSpaceText(Buffer.from('file'), 'image/jpeg', {
      apiKey: 'test',
      fetchImpl: async () => new Response(JSON.stringify({
        IsErroredOnProcessing: false,
        ParsedResults: [{ ParsedText: '' }],
      }), { status: 200 }),
    }),
    (error) => error instanceof OcrSpaceError && error.code === 'EMPTY_RESULT',
  )
})

test('extracts only explicit prescription lines and leaves missing fields uncertain', () => {
  const result = parsePrescriptionOcrText([
    'Patient Name: Example Person',
    'Medicine: Metformin 500 mg, 1-0-1 after food for 30 days',
    'Take care and follow up',
  ].join('\n'))

  assert.equal(result.source, 'ocr-space')
  assert.equal(result.medicines.length, 1)
  assert.equal(result.medicines[0].name, 'Metformin')
  assert.equal(result.medicines[0].dose, '500 mg')
  assert.equal(result.medicines[0].frequency, '1-0-1')
  assert.equal(result.medicines[0].timing, 'after food')
  assert.equal(result.medicines[0].duration, 'for 30 days')
  assert.equal(result.medicines[0].generic_name, '')
  assert.equal(result.medicines[0].confidence, 0)
  assert.equal(result.medicines.length && JSON.stringify(result).includes('Example Person'), false)

  const incomplete = parsePrescriptionOcrText('Medicine: Drugname')
  assert.equal(incomplete.medicines[0].name, 'Drugname')
  assert.deepEqual(incomplete.medicines[0].uncertain_fields, [
    'generic_name', 'hindi', 'dose', 'frequency', 'timing', 'duration',
  ])
})

test('extracts lab values and classifies only against the printed reference range', () => {
  const result = parseLabReportOcrText([
    'Patient ID: 123456',
    'Hemoglobin 10.2 g/dL 12.0-16.0',
    'Glucose 100 mg/dL',
    'Cholesterol 228 mg/dL <200',
  ].join('\n'))

  assert.equal(result.source, 'ocr-space')
  assert.deepEqual(result.tests.map(({ name, value, reference_range, status }) => ({
    name, value, reference_range, status,
  })), [
    { name: 'Hemoglobin', value: '10.2', reference_range: '12.0-16.0', status: 'low' },
    { name: 'Glucose', value: '100', reference_range: '', status: 'unknown' },
    { name: 'Cholesterol', value: '228', reference_range: '<200', status: 'high' },
  ])
  assert.equal(JSON.stringify(result).includes('123456'), false)
  assert.match(result.tests[0].meaning, /printed range \(12\.0-16\.0\) se neeche hai/)
  assert.match(result.summary, /2 result\(s\) printed range se bahar hain/)
  assert.match(result.summary, /sirf report ki printed range se tulna hai, diagnosis nahi/)
})

test('does not make up a lab result when OCR text has no clear result rows', () => {
  const result = parseLabReportOcrText('Patient Name: Example Person\nResults unavailable')
  assert.deepEqual(result.tests, [])
  assert.match(result.summary, /No result rows/)
  assert.equal(JSON.stringify(result).includes('Example Person'), false)
})
