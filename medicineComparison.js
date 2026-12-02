const medicineFields = [
  'name',
  'activeIngredients',
  'strength',
  'dosageForm',
  'typicalUses',
  'labelDirections',
  'sideEffects',
  'warnings',
]

const labelStatuses = new Set(['clear', 'partially_readable', 'unreadable'])

function normalizeText(value, fallback, maxLength) {
  const text = value.trim().slice(0, maxLength)
  return text || fallback
}

export function normalizeMedicineComparison(value) {
  if (
    !value
    || typeof value !== 'object'
    || Array.isArray(value)
    || !Array.isArray(value.medicines)
    || value.medicines.length !== 2
    || !value.comparison
    || typeof value.comparison !== 'object'
    || Array.isArray(value.comparison)
    || typeof value.comparison.keyDifferences !== 'string'
    || typeof value.comparison.ingredientOverlap !== 'string'
  ) {
    return null
  }

  const medicines = value.medicines.map((medicine) => {
    if (
      !medicine
      || typeof medicine !== 'object'
      || Array.isArray(medicine)
      || !labelStatuses.has(medicine.labelStatus)
      || medicineFields.some((field) => typeof medicine[field] !== 'string')
    ) {
      return null
    }

    return {
      labelStatus: medicine.labelStatus,
      ...Object.fromEntries(medicineFields.map((field) => [
        field,
        medicine.labelStatus === 'unreadable'
          ? 'Could not identify clearly'
          : normalizeText(
            medicine[field],
            field === 'name' ? 'Could not identify clearly' : 'Not visible',
            500,
          ),
      ])),
    }
  })

  if (medicines.some((medicine) => !medicine)) return null

  const comparisonUnavailable = medicines.some((medicine) => medicine.labelStatus === 'unreadable')
  const ingredientOverlapUnavailable = comparisonUnavailable
    || medicines.some((medicine) => ['Could not identify clearly', 'Not visible'].includes(medicine.activeIngredients))
  return {
    medicines,
    comparison: {
      keyDifferences: comparisonUnavailable
        ? 'Could not identify clearly'
        : normalizeText(value.comparison.keyDifferences, 'Could not identify clearly', 1200),
      ingredientOverlap: ingredientOverlapUnavailable
        ? 'Could not identify clearly'
        : normalizeText(value.comparison.ingredientOverlap, 'Could not identify clearly', 1200),
    },
  }
}
