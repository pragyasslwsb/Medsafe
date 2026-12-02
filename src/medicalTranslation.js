function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function protectMedicalValues(texts, preservedValues) {
  const numericValues = texts.flatMap((text) => (
    text.match(/\d+(?:[.,]\d+)*(?:\s*(?:mg\/dL|g\/dL|mmol\/L|mmHg|mg|mcg|μg|µg|ml|mL|g|IU|%))?/gi) || []
  ))
  const tokens = [...new Set([...preservedValues, ...numericValues]
    .filter((value) => typeof value === 'string' && value.trim())
    .map((value) => value.trim()))]
    .sort((left, right) => right.length - left.length)
  if (!tokens.length) return { texts, restore: (value) => value }

  const tokenMap = new Map(tokens.map((value, index) => [
    value.toLocaleLowerCase(),
    `MEDSAFE_PRESERVE_${index}_XQZ`,
  ]))
  const pattern = new RegExp(tokens.map(escapeRegExp).join('|'), 'gi')
  const protectedTexts = texts.map((text) => text.replace(pattern, (value) => (
    tokenMap.get(value.toLocaleLowerCase())
  )))
  const expectedTokens = protectedTexts.map((text) => (
    [...text.matchAll(/MEDSAFE_PRESERVE_\d+_XQZ/g)].map((match) => match[0])
  ))
  const restore = (value, textIndex) => {
    let restored = value
    const expected = expectedTokens[textIndex]
    for (const token of new Set(expected)) {
      const count = expected.filter((item) => item === token).length
      const actualCount = restored.match(new RegExp(token, 'g'))?.length || 0
      if (actualCount !== count) {
        throw new Error('The translation could not preserve medical values. The original text is shown.')
      }
      const source = tokens.find((item) => tokenMap.get(item.toLocaleLowerCase()) === token)
      restored = restored.replaceAll(token, source)
    }
    return restored
  }
  return { texts: protectedTexts, restore }
}

export async function translateMedicalText(texts, language, sourceLanguage = 'en-IN', preservedValues = []) {
  if (!Array.isArray(texts) || texts.every((text) => !text) || language === sourceLanguage) {
    return texts
  }

  const protectedContent = protectMedicalValues(texts, preservedValues)
  const response = await fetch('/api/translate-medical-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ language, sourceLanguage, texts: protectedContent.texts }),
  })
  const result = await response.json().catch(() => null)

  if (!response.ok || !Array.isArray(result?.translations) || result.translations.length !== texts.length) {
    throw new Error(result?.error || 'Translation is unavailable. The original text is shown.')
  }
  if (result.translations.some((text) => typeof text !== 'string')) {
    throw new Error('The translation could not be completed. The original text is shown.')
  }

  return result.translations.map((text, index) => protectedContent.restore(text, index))
}
