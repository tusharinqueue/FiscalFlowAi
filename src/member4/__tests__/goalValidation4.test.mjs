import test from 'node:test'
import assert from 'node:assert/strict'
import { validateGoalForm, validateDepositForm } from '../utils/goalValidation4.js'

const getDateOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

test('validateGoalForm accepts valid goal inputs', () => {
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
  const result = validateGoalForm({
    title: 'ab',
    target: '10',
    timeframeValue: '0',
    timeframeUnit: 'years',
    deadline: getDateOffset(-5)
  })
  assert.equal(result.isValid, false)
  assert.match(result.errors.title, /at least 3 characters/)
  assert.match(result.errors.target, /at least \$50/)
  assert.match(result.errors.timeframeValue, /greater than 0/)
  assert.match(result.errors.deadline, /in the past/)
})

test('validateGoalForm enforces upper limits on target and timeframe', () => {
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
  const ok = validateDepositForm('250', 'Monthly savings')
  assert.equal(ok.isValid, true)

  const bad = validateDepositForm('-10', 'x'.repeat(55))
  assert.equal(bad.isValid, false)
  assert.match(bad.errors.amount, /greater than \$0/)
  assert.match(bad.errors.note, /50 characters/)
})
