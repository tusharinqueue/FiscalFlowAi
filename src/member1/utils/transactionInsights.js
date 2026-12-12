/**
 * Pure JavaScript helpers for Unusual Spending Detection and Spending Impact Analysis.
 * No AI calls here — all math and comparisons use real transaction & budget data.
 */

function formatRupees(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })
}

/**
 * 1. Unusual Spending Detection
 * Compares an expense transaction against the user's other expenses in the same category.
 * Requires at least 2 prior/other transactions in that category to avoid random flags.
 */
export function detectUnusualSpending(transaction, allTransactions = []) {
  if (!transaction || transaction.type !== 'expense') {
    return { isUnusual: false, categoryAverage: 0, ratio: 0, message: null }
  }

  const otherSameCategory = allTransactions.filter(
    (txn) =>
      txn &&
      txn.type === 'expense' &&
      txn.category === transaction.category &&
      String(txn.id) !== String(transaction.id)
  )

  // Need at least 2 other transactions in the same category for a meaningful baseline
  if (otherSameCategory.length < 2) {
    return { isUnusual: false, categoryAverage: 0, ratio: 0, message: null }
  }

  const totalOther = otherSameCategory.reduce((sum, txn) => sum + Number(txn.amount || 0), 0)
  const categoryAverage = totalOther / otherSameCategory.length

  if (categoryAverage <= 0) {
    return { isUnusual: false, categoryAverage: 0, ratio: 0, message: null }
  }

  const ratio = Number(transaction.amount) / categoryAverage
  const isUnusual = ratio >= 1.5

  return {
    isUnusual,
    categoryAverage,
    ratio,
    message: isUnusual
      ? `Your ${transaction.category.toLowerCase()} expense (${formatRupees(transaction.amount)}) is considerably higher than your usual ${formatRupees(Math.round(categoryAverage))} average in this category.`
      : null,
  }
}

/**
 * 2. Spending Impact Analysis
 * Calculates what % of the remaining monthly budget for that category this transaction consumes.
 */
export function calculateBudgetImpact(transaction, allTransactions = [], categoryBudgets = {}) {
  if (!transaction || transaction.type !== 'expense') {
    return { hasBudget: false, message: null }
  }

  const category = transaction.category || 'Other'
  const monthlyBudget = Number(categoryBudgets?.[category])

  if (!monthlyBudget || Number.isNaN(monthlyBudget) || monthlyBudget <= 0) {
    return {
      hasBudget: false,
      category,
      message: `No monthly budget set for ${category}.`,
    }
  }

  // Sum other expenses in the same category and same month (YYYY-MM)
  const txnMonth = String(transaction.date || '').slice(0, 7)
  const spentBefore = allTransactions
    .filter((txn) => {
      if (!txn || txn.type !== 'expense') return false
      if (txn.category !== category) return false
      if (String(txn.id) === String(transaction.id)) return false
      if (txnMonth && String(txn.date || '').slice(0, 7) !== txnMonth) return false
      return true
    })
    .reduce((sum, txn) => sum + Number(txn.amount || 0), 0)

  const remainingBefore = monthlyBudget - spentBefore
  const amount = Number(transaction.amount || 0)

  if (remainingBefore <= 0) {
    return {
      hasBudget: true,
      exceeded: true,
      percent: 100,
      monthlyBudget,
      remainingBefore: 0,
      message: `Your ${category} budget (${formatRupees(monthlyBudget)}) was already used up this month before this ${formatRupees(amount)} expense.`,
    }
  }

  const percent = Math.round((amount / remainingBefore) * 100)
  const exceeded = amount > remainingBefore

  return {
    hasBudget: true,
    exceeded,
    percent,
    monthlyBudget,
    remainingBefore,
    message: exceeded
      ? `This ${formatRupees(amount)} purchase exceeds your remaining ${formatRupees(remainingBefore)} ${category} budget (${percent}%).`
      : `This ${formatRupees(amount)} purchase accounts for ${percent}% of your remaining ${category} budget.`,
  }
}

