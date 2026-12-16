import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateNextRenewalDate,
  getDaysUntilRenewal,
  getRenewalStatus,
  isValidISODate,
  parseISODate
} from '../src/member2/utils/subscriptionUtils2.js'

test('calculateNextRenewalDate handles current and future start dates across all cycles', () => {
  const ref = '2026-05-10'

  // Current start date (equals referenceDate): advances 1 period
  assert.equal(calculateNextRenewalDate('2026-05-10', 'Monthly', ref), '2026-06-10')
  assert.equal(calculateNextRenewalDate('2026-05-10', 'Quarterly', ref), '2026-08-10')
  assert.equal(calculateNextRenewalDate('2026-05-10', 'Yearly', ref), '2027-05-10')

  // Future start date: preserves first-renewal behavior
  assert.equal(calculateNextRenewalDate('2026-07-15', 'Monthly', ref), '2026-08-15')
  assert.equal(calculateNextRenewalDate('2026-07-15', 'Quarterly', ref), '2026-10-15')
  assert.equal(calculateNextRenewalDate('2026-07-15', 'Yearly', ref), '2027-07-15')
})

test('calculateNextRenewalDate advances past start dates to today or future', () => {
  // Monthly past start date landing exactly on referenceDate
  assert.equal(calculateNextRenewalDate('2025-01-15', 'Monthly', '2026-12-15'), '2026-12-15')

  // Monthly past start date where same-month day already passed -> next month
  assert.equal(calculateNextRenewalDate('2025-01-10', 'Monthly', '2026-12-15'), '2027-01-10')

  // Quarterly past start date
  assert.equal(calculateNextRenewalDate('2025-02-20', 'Quarterly', '2026-12-15'), '2027-02-20')
  assert.equal(calculateNextRenewalDate('2025-03-15', 'Quarterly', '2026-12-15'), '2026-12-15')

  // Yearly past start date
  assert.equal(calculateNextRenewalDate('2022-06-01', 'Yearly', '2026-12-15'), '2027-06-01')
  assert.equal(calculateNextRenewalDate('2022-12-15', 'Yearly', '2026-12-15'), '2026-12-15')
})

test('calculateNextRenewalDate handles month-end dates (Jan 29, 30, 31) and preserves billing-day anchor', () => {
  // Jan 31 -> Feb (non-leap 2025) -> Mar 31 (anchor 31 preserved) -> Apr 30
  assert.equal(calculateNextRenewalDate('2025-01-31', 'Monthly', '2025-02-01'), '2025-02-28')
  assert.equal(calculateNextRenewalDate('2025-01-31', 'Monthly', '2025-03-01'), '2025-03-31')
  assert.equal(calculateNextRenewalDate('2025-01-31', 'Monthly', '2025-04-01'), '2025-04-30')
  assert.equal(calculateNextRenewalDate('2025-01-31', 'Monthly', '2025-05-01'), '2025-05-31')

  // Jan 30 -> Feb 28 (non-leap) -> Mar 30 (anchor 30 preserved) -> Apr 30
  assert.equal(calculateNextRenewalDate('2025-01-30', 'Monthly', '2025-02-01'), '2025-02-28')
  assert.equal(calculateNextRenewalDate('2025-01-30', 'Monthly', '2025-03-01'), '2025-03-30')

  // Jan 29 -> Feb 29 in leap year 2024, Feb 28 in non-leap year 2025, Mar 29 preserved
  assert.equal(calculateNextRenewalDate('2024-01-29', 'Monthly', '2024-02-01'), '2024-02-29')
  assert.equal(calculateNextRenewalDate('2024-01-29', 'Monthly', '2024-03-01'), '2024-03-29')
  assert.equal(calculateNextRenewalDate('2025-01-29', 'Monthly', '2025-02-01'), '2025-02-28')

  // Quarterly from Nov 30 -> Feb 28/29 -> May 30 (anchor 30 preserved)
  assert.equal(calculateNextRenewalDate('2023-11-30', 'Quarterly', '2024-01-01'), '2024-02-29')
  assert.equal(calculateNextRenewalDate('2023-11-30', 'Quarterly', '2024-03-01'), '2024-05-30')
})

test('calculateNextRenewalDate handles leap year Feb 29 across yearly and monthly cycles', () => {
  // Yearly from 2024-02-29: non-leap years clamp to Feb 28, next leap year 2028 returns Feb 29
  assert.equal(calculateNextRenewalDate('2024-02-29', 'Yearly', '2024-03-01'), '2025-02-28')
  assert.equal(calculateNextRenewalDate('2024-02-29', 'Yearly', '2025-03-01'), '2026-02-28')
  assert.equal(calculateNextRenewalDate('2024-02-29', 'Yearly', '2027-03-01'), '2028-02-29')

  // Monthly from 2024-02-29 -> 2024-03-29
  assert.equal(calculateNextRenewalDate('2024-02-29', 'Monthly', '2024-03-01'), '2024-03-29')
})

test('calculateNextRenewalDate avoids timezone off-by-one issues with Date objects', () => {
  // Local Date constructed at 23:59 should still resolve to its local calendar day
  const lateNightRef = new Date(2026, 11, 15, 23, 59, 59)
  assert.equal(calculateNextRenewalDate('2026-11-15', 'Monthly', lateNightRef), '2026-12-15')

  const earlyMorningRef = new Date(2026, 11, 16, 0, 1, 0)
  assert.equal(calculateNextRenewalDate('2026-11-15', 'Monthly', earlyMorningRef), '2027-01-15')
})

test('calculateNextRenewalDate and date validators reject invalid dates and unsupported cycles', () => {
  assert.equal(isValidISODate('2026-02-30'), false)
  assert.equal(isValidISODate('2025-02-29'), false)
  assert.equal(isValidISODate('2024-02-29'), true)
  assert.equal(isValidISODate('2026-13-01'), false)
  assert.equal(parseISODate('not-a-date'), null)

  assert.equal(calculateNextRenewalDate('', 'Monthly', '2026-12-15'), '')
  assert.equal(calculateNextRenewalDate('2026-02-30', 'Monthly', '2026-12-15'), '')
  assert.equal(calculateNextRenewalDate('2025-02-29', 'Yearly', '2026-12-15'), '')
  assert.equal(calculateNextRenewalDate('2026-01-15', 'Weekly', '2026-12-15'), '')
  assert.equal(calculateNextRenewalDate('2026-01-15', '', '2026-12-15'), '')
  assert.equal(calculateNextRenewalDate('2026-01-15', null, '2026-12-15'), '')
  assert.equal(calculateNextRenewalDate('2026-01-15', 'Monthly', 'invalid-ref'), '')
})

test('getDaysUntilRenewal and getRenewalStatus keep all status classifications consistent', () => {
  const ref = '2026-12-15'

  const overdueDays = getDaysUntilRenewal('2026-12-12', ref)
  assert.equal(overdueDays, -3)
  assert.deepEqual(getRenewalStatus(overdueDays), { text: 'Overdue by 3 days', cls: 'overdue' })

  const todayDays = getDaysUntilRenewal('2026-12-15', ref)
  assert.equal(todayDays, 0)
  assert.deepEqual(getRenewalStatus(todayDays), { text: 'Renews today', cls: 'urgent' })

  const urgentDays = getDaysUntilRenewal('2026-12-18', ref)
  assert.equal(urgentDays, 3)
  assert.deepEqual(getRenewalStatus(urgentDays), { text: 'Renews in 3 days', cls: 'urgent' })

  const upcomingDays = getDaysUntilRenewal('2026-12-25', ref)
  assert.equal(upcomingDays, 10)
  assert.deepEqual(getRenewalStatus(upcomingDays), { text: 'Renews in 10 days', cls: 'upcoming' })

  const scheduledDays = getDaysUntilRenewal('2027-01-10', ref)
  assert.equal(scheduledDays, 26)
  assert.deepEqual(getRenewalStatus(scheduledDays), { text: 'Upcoming', cls: 'scheduled' })

  assert.equal(getDaysUntilRenewal('2026-02-30', ref), null)
  assert.deepEqual(getRenewalStatus(null), { text: 'Unknown', cls: 'unknown' })
})
