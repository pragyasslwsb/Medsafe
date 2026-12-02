import assert from 'node:assert/strict'
import test from 'node:test'
import { normalizeMedicineComparison } from '../medicineComparison.js'

function comparisonWith(overrides = {}) {
  const medicine = {
    labelStatus: 'clear',
    name: 'Example medicine',
    activeIngredients: 'Ingredient A',
    strength: '10 mg',
    dosageForm: 'Tablet',
    typicalUses: '',
    labelDirections: '',
    sideEffects: '',
    warnings: '',
  }

  return {
    medicines: [{ ...medicine, ...overrides }, { ...medicine }],
    comparison: { keyDifferences: 'Different strengths', ingredientOverlap: 'Ingredient A appears on both labels' },
  }
}

test('normalizes missing label text without inventing details', () => {
  const result = normalizeMedicineComparison(comparisonWith())

  assert.equal(result.medicines[0].name, 'Example medicine')
  assert.equal(result.medicines[0].typicalUses, 'Not visible')
  assert.equal(result.medicines[0].labelDirections, 'Not visible')
  assert.equal(result.comparison.ingredientOverlap, 'Ingredient A appears on both labels')
})

test('marks every field unclear when a medicine label is unreadable', () => {
  const result = normalizeMedicineComparison(comparisonWith({
    labelStatus: 'unreadable',
    name: 'Guess',
    activeIngredients: 'Guess',
  }))

  assert.equal(result.medicines[0].name, 'Could not identify clearly')
  assert.equal(result.medicines[0].activeIngredients, 'Could not identify clearly')
  assert.equal(result.medicines[0].warnings, 'Could not identify clearly')
  assert.equal(result.comparison.keyDifferences, 'Could not identify clearly')
  assert.equal(result.comparison.ingredientOverlap, 'Could not identify clearly')
})

test('does not claim ingredient overlap when an ingredient is not visible', () => {
  const response = comparisonWith()
  response.medicines[1].activeIngredients = ''

  const result = normalizeMedicineComparison(response)
  assert.equal(result.comparison.ingredientOverlap, 'Could not identify clearly')
})

test('rejects incomplete or incorrectly typed comparison responses', () => {
  assert.equal(normalizeMedicineComparison({ medicines: [], comparison: {} }), null)
  assert.equal(normalizeMedicineComparison(comparisonWith({ strength: 10 })), null)
  assert.equal(normalizeMedicineComparison({
    ...comparisonWith(),
    medicines: [comparisonWith().medicines[0]],
  }), null)
})
