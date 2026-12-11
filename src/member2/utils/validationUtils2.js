import {
  BILLING_CYCLE_OPTIONS,
  CATEGORY_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  STATUS_OPTIONS,
  isValidISODate
} from './subscriptionUtils2.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_ALLOWED_CHARS_REGEX = /^\+?[\d\s\-()]+$/

/**
 * Parse a finite number from user input, rejecting empty strings, booleans, NaN, and Infinity
 */
function parseFiniteNumber(value) {
  if (typeof value === 'boolean' || value === null || value === undefined) {
    return null
  }
  const normalized = typeof value === 'string' ? value.trim() : value
  if (normalized === '') return null

  const numericValue = Number(normalized)
  return Number.isFinite(numericValue) ? numericValue : null
}

/**
 * Validate subscription form fields and return field-level errors + sanitized values
 */
export function validateSubscriptionForm(formData) {
  const data = formData && typeof formData === 'object' ? formData : {}
  const errors = {}

  const trimmedName = typeof data.name === 'string' ? data.name.trim() : ''
  if (!trimmedName) {
    errors.name = 'Subscription name is required.'
  }

  if (!CATEGORY_OPTIONS.includes(data.category)) {
    errors.category = 'Please select a valid category.'
  }

  const parsedAmount = parseFiniteNumber(data.amount)
  if (parsedAmount === null || parsedAmount <= 0) {
    errors.amount = 'Amount must be a valid positive number.'
  }

  if (!BILLING_CYCLE_OPTIONS.includes(data.billingCycle)) {
    errors.billingCycle = 'Billing cycle must be Monthly, Quarterly, or Yearly.'
  }

  if (!PAYMENT_METHOD_OPTIONS.includes(data.paymentMethod)) {
    errors.paymentMethod = 'Please select a valid payment method.'
  }

  if (!isValidISODate(data.startDate)) {
    errors.startDate = 'Please select a valid start date.'
  }

  if (!isValidISODate(data.nextRenewalDate)) {
    errors.nextRenewalDate = 'Next renewal date must be a valid date.'
  }

  if (!STATUS_OPTIONS.includes(data.status)) {
    errors.status = 'Please select a valid status.'
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...data,
      name: trimmedName,
      amount: parsedAmount ?? 0
    }
  }
}

/**
 * Validate user profile form fields and return field-level errors + sanitized values
 */
export function validateProfileForm(formData) {
  const data = formData && typeof formData === 'object' ? formData : {}
  const errors = {}

  const trimmedName = typeof data.name === 'string' ? data.name.trim() : ''
  if (!trimmedName) {
    errors.name = 'Full name is required.'
  }

  const trimmedEmail = typeof data.email === 'string' ? data.email.trim() : ''
  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  const rawPhone = typeof data.phone === 'string' ? data.phone.trim() : ''
  if (rawPhone) {
    const digitsOnly = rawPhone.replace(/\D/g, '')
    if (
      !PHONE_ALLOWED_CHARS_REGEX.test(rawPhone) ||
      digitsOnly.length < 7 ||
      digitsOnly.length > 15
    ) {
      errors.phone = 'Please enter a valid phone number (7-15 digits).'
    }
  }

  const rawBudget =
    typeof data.monthlyBudget === 'string'
      ? data.monthlyBudget.trim()
      : data.monthlyBudget
  let normalizedBudget = '0'

  if (rawBudget !== '' && rawBudget !== null && rawBudget !== undefined) {
    const parsedBudget = parseFiniteNumber(rawBudget)
    if (parsedBudget === null || parsedBudget < 0) {
      errors.monthlyBudget = 'Monthly budget must be a valid non-negative number.'
    } else {
      normalizedBudget = String(parsedBudget)
    }
  }

  const trimmedOccupation =
    typeof data.occupation === 'string' ? data.occupation.trim() : ''

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      ...data,
      name: trimmedName,
      email: trimmedEmail,
      phone: rawPhone,
      occupation: trimmedOccupation,
      monthlyBudget: normalizedBudget
    }
  }
}
