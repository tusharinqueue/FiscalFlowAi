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


/**
 * 3. Category-wise Spending Breakdown (for Pie Chart)
 * Returns unique YYYY-MM months that have at least one expense transaction, sorted newest first.
 */
export function getAvailableExpenseMonths(transactions = []) {
  const monthSet = new Set()
  transactions.forEach((txn) => {
    if (txn && txn.type === 'expense' && typeof txn.date === 'string' && txn.date.length >= 7) {
      monthSet.add(txn.date.slice(0, 7))
    }
  })

  return Array.from(monthSet)
    .sort((a, b) => b.localeCompare(a))
    .map((ym) => {
      const [year, month] = ym.split('-')
      const label = new Date(Number(year), Number(month) - 1, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      })
      return { value: ym, label }
    })
}

/**
 * Groups expense transactions by existing category for the selected month ('all' or 'YYYY-MM').
 * Income transactions are excluded.
 */
export function getCategorySpendingBreakdown(transactions = [], selectedMonth = 'all') {
  const totalsByCategory = {}
  let totalExpenditure = 0

  transactions.forEach((txn) => {
    if (!txn || txn.type !== 'expense') return
    if (selectedMonth !== 'all' && String(txn.date || '').slice(0, 7) !== selectedMonth) {
      return
    }

    const category = txn.category || 'Other'
    const amount = Number(txn.amount || 0)
    if (amount <= 0 || Number.isNaN(amount)) return

    totalsByCategory[category] = (totalsByCategory[category] || 0) + amount
    totalExpenditure += amount
  })

  const items = Object.entries(totalsByCategory)
    .map(([name, value]) => ({
      name,
      value,
      percent: totalExpenditure > 0 ? Math.round((value / totalExpenditure) * 100) : 0,
    }))
    .sort((a, b) => b.value - a.value)

  return { totalExpenditure, items }
}
