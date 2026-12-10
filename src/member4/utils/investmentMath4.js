// Pure investment math and live currency formatting helpers for Member 4

export const INVESTMENT_TIERS = [
  { name: 'Fixed Deposits', type: 'low', rate: 0.065, displayRate: '6.5%' },
  { name: 'Mutual Funds', type: 'medium', rate: 0.12, displayRate: '12.0%' },
  { name: 'Stocks / IPOs', type: 'high', rate: 0.18, displayRate: '18.0%' }
]

export const CURRENCY_META = {
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' }
}

export function calculateMonthlySip(currentAmount, targetAmount, annualRate, monthsRemaining) {
  if (monthsRemaining <= 0 || !targetAmount) return 0
  const r = annualRate / 12
  const pv = Number(currentAmount) || 0
  const fvTarget = Number(targetAmount) || 0
  const fvOfPv = pv * Math.pow(1 + r, monthsRemaining)
  const remainingFv = fvTarget - fvOfPv
  if (remainingFv <= 0) return 0
  return (remainingFv * r) / (Math.pow(1 + r, monthsRemaining) - 1)
}

export function calculateEstimatedReturns(currentAmount, targetAmount, monthlyPmt, monthsRemaining) {
  if (!targetAmount || monthsRemaining <= 0) return 0
  const returns = Number(targetAmount) - (Number(currentAmount || 0) + monthlyPmt * monthsRemaining)
  return returns > 0 ? returns : 0
}

export function convertUsdAmount(usdAmount, currency = 'USD', fxRates = { USD: 1 }) {
  const rate = fxRates?.[currency] ?? 1
  return Number(usdAmount || 0) * rate
}

export function formatConvertedMoney(usdAmount, currency = 'USD', fxRates = { USD: 1 }, fractionDigits = 0) {
  const meta = CURRENCY_META[currency] || CURRENCY_META.USD
  const converted = convertUsdAmount(usdAmount, currency, fxRates)
  return `${meta.symbol}${converted.toLocaleString(meta.locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  })}`
}
