import test from 'node:test'
import assert from 'node:assert/strict'
import { translateMedicalText } from '../src/medicalTranslation.js'

test('returns source text directly when the target language already matches', async () => {
  const source = ['Aspirin 75 mg']
  const originalFetch = globalThis.fetch
  globalThis.fetch = () => {
    throw new Error('fetch should not be called')
  }

  try {
    assert.deepEqual(await translateMedicalText(source, 'en-IN'), source)
    assert.deepEqual(source, ['Aspirin 75 mg'])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('requests and validates translated medical text without mutating its source', async () => {
  const source = ['Take after breakfast. Aspirin 75 mg']
  const originalFetch = globalThis.fetch
  let request
  globalThis.fetch = async (_url, options) => {
    request = JSON.parse(options.body)
    const preservedNumber = request.texts[0].match(/MEDSAFE_PRESERVE_\d+_XQZ/)?.[0]
    return {
      ok: true,
      json: async () => ({ translations: [`नाश्ते के बाद लें। Aspirin ${preservedNumber}`] }),
    }
  }

  try {
    assert.deepEqual(
      await translateMedicalText(source, 'hi-IN'),
      ['नाश्ते के बाद लें। Aspirin 75 mg'],
    )
    assert.deepEqual(source, ['Take after breakfast. Aspirin 75 mg'])
    assert.equal(request.language, 'hi-IN')
    assert.equal(request.sourceLanguage, 'en-IN')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('rejects translations that alter or omit a numeric medical value', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async (_url, options) => {
    const request = JSON.parse(options.body)
    return {
      ok: true,
      json: async () => ({ translations: [request.texts[0].replace(/MEDSAFE_PRESERVE_\d+_XQZ/g, '75')] }),
    }
  }

  try {
    await assert.rejects(
      translateMedicalText(['Take 75 mg daily.'], 'hi-IN'),
      /could not preserve medical values/,
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('does not accept incomplete translations', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ translations: [] }),
  })

  try {
    await assert.rejects(translateMedicalText(['one result'], 'hi-IN'), /Translation is unavailable/)
  } finally {
    globalThis.fetch = originalFetch
  }
})
