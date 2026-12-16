// Unit tests for investmentMath4.js SIP calculations, estimated returns, and INR formatting
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateMonthlySip,
  calculateEstimatedReturns,
  formatInr
} from '../src/member4/utils/investmentMath4.js'

test('calculateMonthlySip computes positive monthly investment for remaining target', () => {
  // ₹12,000 target ko 12% p.a. par 12 mahine mein paane ke liye SIP ~₹946 ke aas-paas aani chahiye
  const sip = calculateMonthlySip(0, 12000, 0.12, 12)
  assert.ok(sip > 900 && sip < 1000, `Expected SIP between 900 and 1000, got ${sip}`)
})

test('calculateMonthlySip returns 0 when current balance already compounds past target', () => {
  // Agar current amount pehle hi target ke barabar ya zyada hai toh 0 monthly SIP chahiye
  const sip = calculateMonthlySip(10000, 10000, 0.12, 12)
  assert.equal(sip, 0)
})

test('calculateMonthlySip handles 0% annual rate without NaN', () => {
  // 0% return par simple remaining / months division hona chahiye, NaN nahi aana chahiye
  const sip = calculateMonthlySip(0, 1200, 0, 12)
  assert.equal(sip, 100)
})

test('calculateEstimatedReturns computes non-negative returns', () => {
  // Total target - (current + monthly*months) = estimated profit; loss case mein 0 return hona chahiye
  const returns = calculateEstimatedReturns(1000, 15000, 900, 12)
  assert.equal(returns, 3200)
  assert.equal(calculateEstimatedReturns(15000, 10000, 0, 12), 0)
})

test('formatInr formats Indian Rupees with en-IN grouping', () => {
  assert.equal(formatInr(10000), '₹10,000')
  assert.equal(formatInr(125000), '₹1,25,000')
  assert.equal(formatInr(182.46, 2), '₹182.46')
})
