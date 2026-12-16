import test from 'node:test'
import assert from 'node:assert/strict'
import { validateSubscriptionForm, validateProfileForm } from '../src/member2/utils/validationUtils2.js'

const VALID_SUBSCRIPTION = {
  name: '  Netflix Premium  ',
  category: 'Entertainment',
  amount: '649',
  billingCycle: 'Monthly',
  startDate: '2026-05-01',
  nextRenewalDate: '2026-06-01',
  paymentMethod: 'UPI',
  status: 'Active'
}

const VALID_PROFILE = {
  name: '  Chatnay Garg  ',
  email: 'chatnay@example.com',
  phone: '+91 98765 43210',
  currency: 'INR (₹)',
  monthlyBudget: '50000',
  occupation: '  Engineer  '
}

test('validateSubscriptionForm accepts valid subscription and trims name', () => {
  const result = validateSubscriptionForm(VALID_SUBSCRIPTION)
  assert.equal(result.isValid, true)
  assert.deepEqual(result.errors, {})
  assert.equal(result.sanitized.name, 'Netflix Premium')
  assert.equal(result.sanitized.amount, 649)
})

test('validateSubscriptionForm rejects empty or whitespace-only name', () => {
  const emptyRes = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, name: '' })
  assert.equal(emptyRes.isValid, false)
  assert.ok(emptyRes.errors.name)

  const wsRes = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, name: '   ' })
  assert.equal(wsRes.isValid, false)
  assert.ok(wsRes.errors.name)
})

test('validateSubscriptionForm rejects negative, zero, non-numeric, NaN, and Infinity amounts', () => {
  for (const badAmount of ['-100', -1, '0', 0, 'abc', '', NaN, Infinity, -Infinity]) {
    const result = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, amount: badAmount })
    assert.equal(result.isValid, false, `Expected amount ${String(badAmount)} to be rejected`)
    assert.ok(result.errors.amount)
  }
})

test('validateSubscriptionForm rejects invalid billing cycle, category, start date, and payment method', () => {
  const badCycle = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, billingCycle: 'Weekly' })
  assert.equal(badCycle.isValid, false)
  assert.ok(badCycle.errors.billingCycle)

  const badCategory = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, category: 'Gaming' })
  assert.equal(badCategory.isValid, false)
  assert.ok(badCategory.errors.category)

  const badDate = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, startDate: '2026-02-30' })
  assert.equal(badDate.isValid, false)
  assert.ok(badDate.errors.startDate)

  const badPayment = validateSubscriptionForm({ ...VALID_SUBSCRIPTION, paymentMethod: 'Crypto' })
  assert.equal(badPayment.isValid, false)
  assert.ok(badPayment.errors.paymentMethod)
})

test('validateProfileForm accepts valid profile and trims name and occupation', () => {
  const result = validateProfileForm(VALID_PROFILE)
  assert.equal(result.isValid, true)
  assert.deepEqual(result.errors, {})
  assert.equal(result.sanitized.name, 'Chatnay Garg')
  assert.equal(result.sanitized.occupation, 'Engineer')
  assert.equal(result.sanitized.monthlyBudget, '50000')
})

test('validateProfileForm rejects empty name', () => {
  const result = validateProfileForm({ ...VALID_PROFILE, name: '   ' })
  assert.equal(result.isValid, false)
  assert.ok(result.errors.name)
})

test('validateProfileForm rejects empty or malformed email', () => {
  for (const badEmail of ['', 'notanemail', 'user@', '@domain.com', 'user@domain', 'user@domain.c']) {
    const result = validateProfileForm({ ...VALID_PROFILE, email: badEmail })
    assert.equal(result.isValid, false, `Expected email "${badEmail}" to be rejected`)
    assert.ok(result.errors.email)
  }
})

test('validateProfileForm rejects negative, non-numeric, NaN, and Infinity monthly budget', () => {
  for (const badBudget of ['-500', -1, 'abc', NaN, Infinity, -Infinity]) {
    const result = validateProfileForm({ ...VALID_PROFILE, monthlyBudget: badBudget })
    assert.equal(result.isValid, false, `Expected budget ${String(badBudget)} to be rejected`)
    assert.ok(result.errors.monthlyBudget)
  }

  // Empty budget normalizes to '0' and is valid
  const emptyBudget = validateProfileForm({ ...VALID_PROFILE, monthlyBudget: '' })
  assert.equal(emptyBudget.isValid, true)
  assert.equal(emptyBudget.sanitized.monthlyBudget, '0')
})

test('validateProfileForm validates phone number only when provided', () => {
  const emptyPhone = validateProfileForm({ ...VALID_PROFILE, phone: '' })
  assert.equal(emptyPhone.isValid, true)

  for (const badPhone of ['123', 'abc-def-ghij', '98765abc10', '12345678901234567']) {
    const result = validateProfileForm({ ...VALID_PROFILE, phone: badPhone })
    assert.equal(result.isValid, false, `Expected phone "${badPhone}" to be rejected`)
    assert.ok(result.errors.phone)
  }
})
