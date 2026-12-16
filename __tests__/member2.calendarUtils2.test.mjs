import test from 'node:test'
import assert from 'node:assert/strict'
import {
  formatCalendarDate,
  getDaysInCalendarMonth,
  getMonthCalendarGrid,
  getMonthlySubscriptionEvents
} from '../src/member2/utils/calendarUtils2.js'

test('getMonthCalendarGrid builds Sunday-aligned grid and handles leap February', () => {
  assert.equal(getDaysInCalendarMonth(2024, 2), 29)
  assert.equal(getDaysInCalendarMonth(2025, 2), 28)

  const dec2026 = getMonthCalendarGrid(2026, 12)
  assert.equal(dec2026.daysInMonth, 31)
  // Dec 1, 2026 is Tuesday (weekday 2)
  assert.equal(dec2026.startWeekday, 2)
  assert.equal(dec2026.cells[0], null)
  assert.equal(dec2026.cells[1], null)
  assert.deepEqual(dec2026.cells[2], { day: 1, dateString: '2026-12-01' })
  assert.equal(dec2026.cells.length % 7, 0)
})

test('getMonthlySubscriptionEvents flags renewal dates and aggregates multi-sub days', () => {
  const subs = [
    {
      id: 1,
      name: 'Netflix',
      category: 'Entertainment',
      amount: 649,
      billingCycle: 'Monthly',
      startDate: '2026-11-15',
      nextRenewalDate: '2026-12-15',
      paymentMethod: 'UPI',
      status: 'Active'
    },
    {
      id: 2,
      name: 'Spotify',
      category: 'Music',
      amount: 119,
      billingCycle: 'Monthly',
      startDate: '2026-10-15',
      nextRenewalDate: '2026-12-15',
      paymentMethod: 'UPI',
      status: 'Active'
    },
    {
      id: 3,
      name: 'Cancelled App',
      category: 'Software',
      amount: 999,
      billingCycle: 'Monthly',
      startDate: '2026-11-15',
      nextRenewalDate: '2026-12-15',
      paymentMethod: 'Credit Card',
      status: 'Cancelled'
    }
  ]

  const result = getMonthlySubscriptionEvents(subs, 2026, 12)
  assert.equal(result.monthTotalExpense, 768)
  assert.equal(result.monthRenewalCount, 2)
  assert.equal(result.maxDayExpense, 768)

  const day15 = result.eventsByDate['2026-12-15']
  assert.ok(day15)
  assert.equal(day15.totalExpense, 768)
  assert.equal(day15.renewalCount, 2)
  assert.equal(day15.items.length, 2)
  assert.equal(day15.items[0].name, 'Netflix')
  assert.equal(day15.items[0].eventType, 'next-renewal')
  assert.equal(day15.items[0].isRenewal, true)
  assert.equal(day15.items[1].name, 'Spotify')
})

test('getMonthlySubscriptionEvents decreases daily price after each subscription renewal flag date', () => {
  const subs = [
    {
      id: 1,
      name: 'Netflix',
      category: 'Entertainment',
      amount: 620, // 20/day in 31-day Dec
      billingCycle: 'Monthly',
      startDate: '2026-11-15',
      nextRenewalDate: '2026-12-15',
      paymentMethod: 'UPI',
      status: 'Active'
    },
    {
      id: 2,
      name: 'Spotify',
      category: 'Music',
      amount: 310, // 10/day in 31-day Dec
      billingCycle: 'Monthly',
      startDate: '2026-11-25',
      nextRenewalDate: '2026-12-25',
      paymentMethod: 'UPI',
      status: 'Active'
    }
  ]

  const dec = getMonthlySubscriptionEvents(subs, 2026, 12)

  // Before/on Dec 15: both Netflix (20/d) and Spotify (10/d) are included => 30/d
  assert.equal(dec.dailyByDate['2026-12-14'].subscriptions.length, 2)
  assert.ok(Math.abs(dec.dailyByDate['2026-12-14'].totalDailyExpense - 30) < 0.0001)
  assert.ok(Math.abs(dec.dailyByDate['2026-12-15'].totalDailyExpense - 30) < 0.0001)

  // After Netflix's Dec 15 flag (Dec 16): Netflix is excluded => drops to Spotify only (10/d)
  assert.equal(dec.dailyByDate['2026-12-16'].subscriptions.length, 1)
  assert.equal(dec.dailyByDate['2026-12-16'].subscriptions[0].name, 'Spotify')
  assert.ok(Math.abs(dec.dailyByDate['2026-12-16'].totalDailyExpense - 10) < 0.0001)

  // After Spotify's Dec 25 flag (Dec 26): both excluded => 0
  assert.equal(dec.dailyByDate['2026-12-26'].subscriptions.length, 0)
  assert.equal(dec.dailyByDate['2026-12-26'].totalDailyExpense, 0)
})

test('getMonthlySubscriptionEvents shows start date charge and stops projecting past nextRenewalDate', () => {
  const subs = [
    {
      id: 10,
      name: 'Cloud Pro',
      category: 'Cloud Storage',
      amount: 300,
      billingCycle: 'Monthly',
      startDate: '2026-01-31',
      nextRenewalDate: '2026-02-28',
      paymentMethod: 'Debit Card',
      status: 'Active'
    }
  ]

  const jan = getMonthlySubscriptionEvents(subs, 2026, 1)
  assert.equal(jan.monthTotalExpense, 300)
  assert.equal(jan.monthRenewalCount, 0)
  assert.equal(jan.eventsByDate['2026-01-31'].items[0].eventType, 'start')
  assert.equal(jan.eventsByDate['2026-01-31'].items[0].isRenewal, false)

  const feb = getMonthlySubscriptionEvents(subs, 2026, 2)
  assert.equal(feb.monthRenewalCount, 1)
  assert.equal(feb.eventsByDate['2026-02-28'].items[0].eventType, 'next-renewal')

  // Month after nextRenewalDate flag has no projected renewals or daily expense
  const mar = getMonthlySubscriptionEvents(subs, 2026, 3)
  assert.equal(mar.monthRenewalCount, 0)
  assert.equal(mar.dailyByDate['2026-03-01'].totalDailyExpense, 0)
  assert.equal(formatCalendarDate(2026, 3, 1), '2026-03-01')
})
