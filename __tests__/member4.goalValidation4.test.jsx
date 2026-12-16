// Ye unit tests goalValidation4.js ke saare validation rules check karte hain (valid input, min/max limits, aur past date block)
import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGoalForm, validateDepositForm } from '../src/member4/utils/goalValidation4.js'

// Aaj se kuch din aage ya peeche ki date banane ka test helper
const getDateOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

test('validateGoalForm accepts valid goal inputs', () => {
  // Jab saare fields sahi aur future deadline ke saath hon toh isValid true aana chahiye
  const result = validateGoalForm({
    title: 'House Downpayment',
    target: '25000',
    timeframeValue: '5',
    timeframeUnit: 'years',
    deadline: getDateOffset(120)
  })
  assert.equal(result.isValid, true)
  assert.deepEqual(result.errors, {})
})

test('validateGoalForm rejects empty title, low target, and past deadline', () => {
  // Chhota title, ₹50 se kam target, 0 horizon aur past date par proper error messages milne chahiye
  const result = validateGoalForm({
    title: 'ab',
    target: '10',
    timeframeValue: '0',
    timeframeUnit: 'years',
    deadline: getDateOffset(-5)
  })
  assert.equal(result.isValid, false)
  assert.match(result.errors.title, /at least 3 characters/)
  assert.match(result.errors.target, /at least ₹50/)
  assert.match(result.errors.timeframeValue, /greater than 0/)
  assert.match(result.errors.deadline, /in the past/)
})

test('validateGoalForm enforces upper limits on target and timeframe', () => {
  // ₹100M se zyada target aur 50 saal se zyada duration reject hona chahiye
  const result = validateGoalForm({
    title: 'Mega Goal',
    target: '200000000',
    timeframeValue: '60',
    timeframeUnit: 'years',
    deadline: ''
  })
  assert.equal(result.isValid, false)
  assert.match(result.errors.target, /maximum limit/)
  assert.match(result.errors.timeframeValue, /50 years/)
})

test('validateDepositForm validates amount and note length', () => {
  // Positive amount valid hai, lekin negative amount aur 50 chars se lamba note invalid hona chahiye
  const ok = validateDepositForm('250', 'Monthly savings')
  assert.equal(ok.isValid, true)

  const bad = validateDepositForm('-10', 'x'.repeat(55))
  assert.equal(bad.isValid, false)
  assert.match(bad.errors.amount, /greater than ₹0/)
  assert.match(bad.errors.note, /50 characters/)
})
