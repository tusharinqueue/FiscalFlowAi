// Pure math aur INR formatting helpers for Indian Mutual Funds & NSE/BSE stock market investments

// Fallback tier definitions used only for instant Create Goal modal preview before live market fetch
export const INVESTMENT_TIERS = [
  { name: 'Liquid Mutual Fund', type: 'low', rate: 0.068, displayRate: '6.8%' },
  { name: 'Flexi Cap Mutual Fund', type: 'medium', rate: 0.115, displayRate: '11.5%' },
  { name: 'Nifty Midcap 150 ETF', type: 'high', rate: 0.153, displayRate: '15.3%' }
]

// Compound interest / Future Value SIP formula:
// Calculates monthly SIP needed in INR to reach remaining goal target in monthsRemaining
export function calculateMonthlySip(currentAmount, targetAmount, annualRate, monthsRemaining) {
  if (monthsRemaining <= 0 || !targetAmount) return 0
  const r = annualRate / 12
  const pv = Number(currentAmount) || 0
  const fvTarget = Number(targetAmount) || 0
  const fvOfPv = pv * Math.pow(1 + r, monthsRemaining)
  const remainingFv = fvTarget - fvOfPv
  if (remainingFv <= 0) return 0
  if (r === 0) return remainingFv / monthsRemaining
  return (remainingFv * r) / (Math.pow(1 + r, monthsRemaining) - 1)
}

// Calculates estimated profit/returns over principal + monthly SIP deposits
export function calculateEstimatedReturns(currentAmount, targetAmount, monthlyPmt, monthsRemaining) {
  if (!targetAmount || monthsRemaining <= 0) return 0
  const returns = Number(targetAmount) - (Number(currentAmount || 0) + monthlyPmt * monthsRemaining)
  return returns > 0 ? returns : 0
}

// Formats an amount strictly in Indian Rupees (₹) using en-IN grouping (e.g. ₹1,00,000)
export function formatInr(amount, fractionDigits = 0) {
  return `₹${Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits
  })}`
}
