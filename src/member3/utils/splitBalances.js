/**
 * Applies a single expense (standard equal-split or itemized 'bill' with memberShares)
 * onto a running member balances map.
 */
export function applyExpenseToBalances(balances, exp) {
  if (!exp) return

  if (exp.memberShares && typeof exp.memberShares === 'object') {
    Object.entries(exp.memberShares).forEach(([member, rawShare]) => {
      const share = Number(rawShare) || 0
      if (share > 0 && member !== exp.paidBy) {
        balances[member] = (balances[member] ?? 0) - share
        balances[exp.paidBy] = (balances[exp.paidBy] ?? 0) + share
      }
    })
    return
  }

  if (!Array.isArray(exp.splitAmong) || exp.splitAmong.length === 0) return
  const share = Number(exp.amount) / exp.splitAmong.length
  exp.splitAmong.forEach(member => {
    if (member !== exp.paidBy) {
      balances[member] = (balances[member] ?? 0) - share
      balances[exp.paidBy] = (balances[exp.paidBy] ?? 0) + share
    }
  })
}

