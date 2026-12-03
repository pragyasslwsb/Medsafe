import React, { useEffect, useState } from 'react'
import { useLanguage } from '../i18n.js'
import { translateMedicalText } from '../medicalTranslation.js'
import './MedicineCompare.css'

const MAX_UPLOAD_BYTES = 7 * 1024 * 1024
const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MEDICINE_FIELDS = [
  ['activeIngredients', 'Active ingredients'],
  ['strength', 'Strength'],
  ['dosageForm', 'Dosage form'],
  ['typicalUses', 'Typical uses'],
  ['labelDirections', 'Label directions'],
  ['sideEffects', 'Side effects mentioned on label'],
  ['warnings', 'Warnings and precautions'],
]

function isValidComparison(value) {
  return Boolean(
    value
    && Array.isArray(value.medicines)
    && value.medicines.length === 2
    && value.medicines.every((medicine) => (
      medicine
      && typeof medicine.name === 'string'
      && ['clear', 'partially_readable', 'unreadable'].includes(medicine.labelStatus)
      && MEDICINE_FIELDS.every(([field]) => typeof medicine[field] === 'string')
    ))
    && value.comparison
    && typeof value.comparison.keyDifferences === 'string'
    && typeof value.comparison.ingredientOverlap === 'string',
  )
}

function supportedImageType(file) {
  if (ACCEPTED_IMAGE_TYPES.has(file.type)) return file.type
  if (file.type) return ''

  const extension = file.name.split('.').pop()?.toLowerCase()
  if (['jpg', 'jpeg'].includes(extension)) return 'image/jpeg'
  if (extension === 'png') return 'image/png'
  if (extension === 'webp') return 'image/webp'
  return ''
}

function fileToOptimizedBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read this photo. Please choose another image.'))
    reader.onload = () => {
      const image = new Image()
      image.onerror = () => reject(new Error('This photo could not be opened. Try a clear JPG, PNG, or WebP image.'))
      image.onload = () => {
        const maxDimension = 1600
        const scale = Math.min(1, maxDimension / Math.max(image.naturalWidth, image.naturalHeight))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('This browser could not prepare the photo. Please try another browser.'))
          return
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error('This photo could not be prepared. Please try again.'))
            return
          }
          if (blob.size > MAX_UPLOAD_BYTES) {
            reject(new Error('The prepared photo is over 7 MB. Choose a smaller image.'))
            return
          }

          const compressedReader = new FileReader()
          compressedReader.onerror = () => reject(new Error('This photo could not be prepared. Please try again.'))
          compressedReader.onload = () => {
            const dataUrl = String(compressedReader.result || '')
            const separator = dataUrl.indexOf(',')
            if (separator < 0) {
              reject(new Error('This photo could not be prepared. Please try again.'))
              return
            }
            resolve({ base64: dataUrl.slice(separator + 1), mediaType: 'image/jpeg' })
          }
          compressedReader.readAsDataURL(blob)
        }, 'image/jpeg', 0.82)
      }
      image.src = String(reader.result || '')
    }
    reader.readAsDataURL(file)
  })
}

export default function MedicineCompare() {
  const { language, t } = useLanguage()
  const [imageA, setImageA] = useState(null)
  const [imageB, setImageB] = useState(null)
  const [previewA, setPreviewA] = useState('')
  const [previewB, setPreviewB] = useState('')
  const [sourceComparison, setSourceComparison] = useState(null)
  const [comparison, setComparison] = useState(null)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [translationError, setTranslationError] = useState('')
  const [askMessages, setAskMessages] = useState([])
  const [askQuestion, setAskQuestion] = useState('')
  const [askLoading, setAskLoading] = useState(false)
  const [askError, setAskError] = useState('')

  useEffect(() => {
    let active = true
    if (!sourceComparison) {
      setComparison(null)
      return () => { active = false }
    }

    const descriptiveFields = ['typicalUses', 'labelDirections', 'sideEffects', 'warnings']
    const sourceValues = [
      ...sourceComparison.medicines.flatMap((medicine) => descriptiveFields.map((field) => medicine[field])),
      sourceComparison.comparison.keyDifferences,
      sourceComparison.comparison.ingredientOverlap,
    ]
    const preservedMedicineValues = sourceComparison.medicines.flatMap((medicine) => [
      medicine.name,
      medicine.activeIngredients,
      medicine.strength,
      medicine.dosageForm,
    ].filter((value) => typeof value === 'string' && value.trim()))

    if (language === 'en-IN') {
      setComparison(sourceComparison)
      setTranslationError('')
    } else {
      void translateMedicalText(sourceValues, language, 'en-IN', preservedMedicineValues).then((translations) => {
        if (!active) return
        let index = 0
        const medicines = sourceComparison.medicines.map((medicine) => {
          const translatedFields = Object.fromEntries(descriptiveFields.map((field) => (
            [field, translations[index++]]
          )))
          return { ...medicine, ...translatedFields }
        })
        setComparison({
          ...sourceComparison,
          medicines,
          comparison: {
            keyDifferences: translations[index++],
            ingredientOverlap: translations[index],
          },
        })
        setTranslationError('')
      }).catch(() => {
        if (!active) return
        setComparison(sourceComparison)
        setTranslationError(t('Could not reach the translation service. The original text is shown.'))
      })
    }

    return () => {
      active = false
    }
  }, [sourceComparison, language, t])

  useEffect(() => {
    if (!previewA) return undefined
    return () => URL.revokeObjectURL(previewA)
  }, [previewA])

  useEffect(() => {
    if (!previewB) return undefined
    return () => URL.revokeObjectURL(previewB)
  }, [previewB])

  const handlePhotoChange = (slot, file) => {
    setSourceComparison(null)
    setComparison(null)
    setAskMessages([])
    setAskQuestion('')
    setAskError('')
    setNotice('')
    if (slot === 'A') {
      setImageA(null)
      setPreviewA('')
    } else {
      setImageB(null)
      setPreviewB('')
    }
    if (!file) return

    if (!supportedImageType(file)) {
      setNotice('Choose a JPG, JPEG, PNG, or WebP photo.')
      return
    }
    if (!file.size || file.size > MAX_UPLOAD_BYTES) {
      setNotice('Each photo must be smaller than 7 MB.')
      return
    }

    const previewUrl = URL.createObjectURL(file)
    if (slot === 'A') {
      setImageA(file)
      setPreviewA(previewUrl)
    } else {
      setImageB(file)
      setPreviewB(previewUrl)
    }
  }

  const runComparison = async () => {
    if (!imageA || !imageB) {
      setNotice('Choose both medicine photos before comparing.')
      return
    }

    setNotice('')
    setSourceComparison(null)
    setComparison(null)
    setAskMessages([])
    setAskQuestion('')
    setAskError('')
    setLoading(true)
    try {
      const [photo1, photo2] = await Promise.all([
        fileToOptimizedBase64(imageA),
        fileToOptimizedBase64(imageB),
      ])
      const response = await fetch('/api/compare-medicines', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image1: photo1.base64,
          mediaType1: photo1.mediaType,
          image2: photo2.base64,
          mediaType2: photo2.mediaType,
          language: 'en-IN',
        }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Medicine comparison service not found. Restart the backend and try again.')
        }
        throw new Error(data?.error || 'The medicine photos could not be compared. Please try again.')
      }
      if (!isValidComparison(data)) {
        throw new Error('The comparison returned incomplete details. Please try again.')
      }
      setSourceComparison(data)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The comparison could not be completed. Please try again.'
      if (language === 'hi-IN') {
        try {
          const [translated] = await translateMedicalText([message], language, 'en-IN', sourceComparison?.medicines.flatMap((medicine) => [
            medicine.name,
            medicine.activeIngredients,
            medicine.strength,
            medicine.dosageForm,
          ]) || [])
          setNotice(translated)
        } catch {
          setNotice(t('The comparison could not be completed. Please try again.'))
        }
      } else {
        setNotice(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAskQuestion = async (event) => {
    event.preventDefault()
    const question = askQuestion.trim()
    if (!question || !sourceComparison || askLoading) return

    setAskError('')
    setAskMessages((previous) => [...previous, { role: 'user', text: question }])
    setAskQuestion('')
    setAskLoading(true)

    try {
      const compareContext = JSON.stringify({ medicines: sourceComparison.medicines, comparison: sourceComparison.comparison })
      const response = await fetch('/api/medicine-compare/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          compareContext,
          question,
          history: askMessages.map(({ role, text }) => ({ role, text })),
          language,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(data?.error || 'The medicine assistant could not answer. Please try again.')
      }
      if (typeof data?.answer !== 'string' || !data.answer.trim()) {
        throw new Error('The medicine assistant returned an empty answer. Please try again.')
      }

      setAskMessages((previous) => [
        ...previous,
        { role: 'assistant', text: data.answer.trim() },
      ])
    } catch (error) {
      setAskError(error instanceof Error ? error.message : 'Could not reach the medicine assistant. Please try again.')
    } finally {
      setAskLoading(false)
    }
  }
  return (
    <section className="panel compare-panel" aria-label={t('Medicine Photo Compare')}>
      <div className="panel-header">
        <span className="eyebrow">{t('MEDICINE PHOTO COMPARE')}</span>
        <h2>{t('Compare Two Medicine Photos')}</h2>
        <p className="muted">{t('Upload clear photos of both packages. Only information visible on the labels is compared.')}</p>
      </div>

      <div className="card compare-controls">
        <div className="compare-selectors">
          <div className="field">
            <label htmlFor="photo-compare-1"><span>{t('Medicine 1 package photo')}</span></label>
            <input
              id="photo-compare-1"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              disabled={loading}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                handlePhotoChange('A', file)
              }}
            />
            {previewA && <img src={previewA} alt={t('Preview of {medicine}', { medicine: imageA?.name || t('Medicine 1 package photo') })} />}
          </div>

          <div className="field">
            <label htmlFor="photo-compare-2"><span>{t('Medicine 2 package photo')}</span></label>
            <input
              id="photo-compare-2"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              disabled={loading}
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                handlePhotoChange('B', file)
              }}
            />
            {previewB && <img src={previewB} alt={t('Preview of {medicine}', { medicine: imageB?.name || t('Medicine 2 package photo') })} />}
          </div>
        </div>

        {notice && <div className="alert-banner" role="alert">{t(notice)}</div>}
        {translationError && <div className="alert-banner" role="status">{translationError}</div>}

        <div className="compare-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading || !imageA || !imageB}
            onClick={() => void runComparison()}
          >
            {loading ? t('Comparing medicinesâ€¦') : t('Compare Medicines')}
          </button>
          {loading && (
            <span className="compare-loading" role="status" aria-live="polite">
              {t('Reading both package labels. Blurry or unreadable text will be marked clearly.')}
            </span>
          )}
        </div>
      </div>

      {comparison && (
        <section className="medicine-comparison" aria-label={t('Medicine comparison results')}>
          <div className="compare-warning" role="note">
            {t('This comparison is based only on visible package-label information and may contain reading errors. It is not medical advice and does not recommend which medicine to take. Verify unclear details with a pharmacist or healthcare professional.')}
          </div>

          <div className="compare-table-wrap card">
            <table className="compare-table">
              <caption className="compare-sr-only">{t('Comparison of visible information on the two medicine package labels')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('Label information')}</th>
                  <th scope="col">{t('Medicine 1: {name}', { name: comparison.medicines[0].name })}</th>
                  <th scope="col">{t('Medicine 2: {name}', { name: comparison.medicines[1].name })}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>{t('Label readability')}</td>
                  <td>{t(comparison.medicines[0].labelStatus.replace('_', ' '))}</td>
                  <td>{t(comparison.medicines[1].labelStatus.replace('_', ' '))}</td>
                </tr>
                {MEDICINE_FIELDS.map(([field, label]) => (
                  <tr key={field}>
                    <td>{t(label)}</td>
                    <td>{comparison.medicines[0][field]}</td>
                    <td>{comparison.medicines[1][field]}</td>
                  </tr>
                ))}
                <tr>
                  <td>{t('Key differences')}</td>
                  <td className="comparison-summary-cell" colSpan="2" data-label={t('Comparison')}>
                    {comparison.comparison.keyDifferences}
                  </td>
                </tr>
                <tr>
                  <td>{t('Possible ingredient overlap')}</td>
                  <td className="comparison-summary-cell" colSpan="2" data-label={t('Comparison')}>
                    {comparison.comparison.ingredientOverlap}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          {sourceComparison && (
            <div className="compare-ask">
              <h3>{t('Ask MedSafe AI')}</h3>
              <p>{t('Ask questions about the two medicines shown above. MedSafe already has the extracted label details.')}</p>

              <div className="compare-chat" aria-live="polite">
                {askMessages.map((message, index) => (
                  <div
                    className={`compare-chat-message ${message.role}`}
                    key={`${message.role}-${index}`}
                  >
                    <strong>{message.role === 'user' ? t('You') : 'MedSafe AI'}</strong>
                    <p>{message.text}</p>
                  </div>
                ))}
                {askLoading && (
                  <div className="compare-chat-message assistant" role="status">
                    <strong>MedSafe AI</strong>
                    <p>{t('Thinking...')}</p>
                  </div>
                )}
              </div>

              {askError && <div className="alert-banner" role="alert">{t(askError)}</div>}

              <form className="compare-question-form" onSubmit={handleAskQuestion}>
                <input
                  type="text"
                  value={askQuestion}
                  onChange={(event) => setAskQuestion(event.target.value)}
                  maxLength={1000}
                  placeholder={t('Ask a question about these medicines...')}
                  aria-label={t('Ask a question about these medicines')}
                  disabled={askLoading}
                />
                <button type="submit" disabled={askLoading || !askQuestion.trim()}>
                  {askLoading ? t('Thinking...') : t('Send')}
                </button>
              </form>

              <p className="compare-safety-disclaimer">
                {t('Ye sirf jankari ke liye hai, doctor ki salah ka vikalp nahi. Photo ya label se padha hua data galat ya adhoora ho sakta hai—jo saaf na dikhe, use pakka na maanein.')}
              </p>
            </div>
          )}
        </section>
      )}
    </section>
  )
}


