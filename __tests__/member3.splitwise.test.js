// Member 3 (Splitwise & Bill Scanner) - Jest unit tests
import { describe, test, expect } from '@jest/globals'
import { applyExpenseToBalances } from '../src/member3/utils/splitBalances.js'

describe('Member 3 - Splitwise applyExpenseToBalances', () => {
  test('splits a standard expense equally among selected members', () => {
    // Tushar pays ₹300 split among 3 friends -> ₹100 each
    const balances = { Tushar: 0, Chittu: 0, Vidushi: 0 }

    applyExpenseToBalances(balances, {
      amount: 300,
      paidBy: 'Tushar',
      splitAmong: ['Tushar', 'Chittu', 'Vidushi'],
    })

    // Payer gets back ₹200 total; the other two each owe ₹100
    expect(balances).toEqual({
      Tushar: 200,
      Chittu: -100,
      Vidushi: -100,
    })
  })

  test('applies custom itemized bill shares from scanned receipt', () => {
    // Tushar paid a scanned bill where Chittu ordered ₹150 and Vidushi ordered ₹250
    const balances = { Tushar: 0, Chittu: 0, Vidushi: 0 }

    applyExpenseToBalances(balances, {
      amount: 400,
      paidBy: 'Tushar',
      expenseType: 'bill',
      memberShares: {
        Tushar: 0,
        Chittu: 150,
        Vidushi: 250,
      },
    })

    expect(balances.Tushar).toBe(400)
    expect(balances.Chittu).toBe(-150)
    expect(balances.Vidushi).toBe(-250)
  })

  test('keeps net balances summing to zero and ignores invalid inputs', () => {
    const balances = { Tushar: 0, Chittu: 0, Vidushi: 0 }

    applyExpenseToBalances(balances, {
      amount: 200,
      paidBy: 'Chittu',
      splitAmong: ['Chittu', 'Tushar'],
    })

    // Null or empty participant list should safely do nothing
    applyExpenseToBalances(balances, null)
    applyExpenseToBalances(balances, { amount: 500, paidBy: 'Vidushi', splitAmong: [] })

    // Group net balance invariant: sum of all balances is always 0
    const netSum = Object.values(balances).reduce((sum, val) => sum + val, 0)
    expect(netSum).toBe(0)
  })
})

