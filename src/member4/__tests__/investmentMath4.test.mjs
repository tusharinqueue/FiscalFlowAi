import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateMonthlySip,
  calculateEstimatedReturns,
  convertUsdAmount,
  formatConvertedMoney
} from '../utils/investmentMath4.js'

test('calculateMonthlySip computes positive monthly investment for remaining target', () => {
  const sip = calculateMonthlySip(0, 12000, 0.12, 12)
  assert.ok(sip > 900 && sip < 1000, `Expected SIP between 900 and 1000, got ${sip}`)
})

test('calculateMonthlySip returns 0 when current balance already compounds past target', () => {
  const sip = calculateMonthlySip(10000, 10000, 0.12, 12)
  assert.equal(sip, 0)
})

test('calculateEstimatedReturns computes non-negative returns', () => {
  const returns = calculateEstimatedReturns(1000, 15000, 900, 12)
  assert.equal(returns, 3200)
  assert.equal(calculateEstimatedReturns(15000, 10000, 0, 12), 0)
})

test('convertUsdAmount and formatConvertedMoney apply live FX rates accurately', () => {
  const fxRates = { USD: 1, INR: 84.5, EUR: 0.92 }
  assert.equal(convertUsdAmount(100, 'INR', fxRates), 8450)
  assert.equal(formatConvertedMoney(100, 'USD', fxRates), '$100')
  assert.equal(formatConvertedMoney(100, 'INR', fxRates), '₹8,450')
})
