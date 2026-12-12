import {
  calculateNextRenewalDate,
  normalizeMonthlyAmount,
  parseISODate
} from './subscriptionUtils2.js'

const VALID_CYCLES = {
  monthly: 1,
  quarterly: 3,
  yearly: 12
}

/**
 * Return number of days in a 1-indexed calendar month
 */
export function getDaysInCalendarMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/**
 * Format year, month (1-12), day into YYYY-MM-DD
 */
export function formatCalendarDate(year, month, day) {
  const yyyy = String(year).padStart(4, '0')
  const mm = String(month).padStart(2, '0')
  const dd = String(day).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/**
 * Build a 7-column Sunday-start calendar grid for a given year and 1-indexed month
 */
export function getMonthCalendarGrid(year, month) {
  const daysInMonth = getDaysInCalendarMonth(year, month)
  const startWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const cells = []

  for (let i = 0; i < startWeekday; i += 1) {
    cells.push(null)
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      dateString: formatCalendarDate(year, month, day)
    })
  }

  while (cells.length % 7 !== 0) {
    cells.push(null)
  }

  return {
    year,
    month,
    daysInMonth,
    startWeekday,
    cells
  }
}

/**
 * Resolve a subscription's billing/renewal event in a specific (year, month), if any
 */
function getSubscriptionEventInMonth(sub, year, month) {
  if (!sub || sub.status !== 'Active') return null

  const amount = Number(sub.amount)
  if (!Number.isFinite(amount) || amount <= 0) return null

  const daysInMonth = getDaysInCalendarMonth(year, month)
  const nextRenewalParts = parseISODate(sub.nextRenewalDate)

  // 1. Exact nextRenewalDate in this month always gets the primary renewal flag
  if (
    nextRenewalParts &&
    nextRenewalParts.year === year &&
    nextRenewalParts.month === month
  ) {
    return {
      id: sub.id,
      name: sub.name,
      category: sub.category || 'Other',
      amount,
      billingCycle: sub.billingCycle || 'Monthly',
      paymentMethod: sub.paymentMethod || 'Other',
      dateString: formatCalendarDate(year, month, nextRenewalParts.day),
      eventType: 'next-renewal',
      isRenewal: true
    }
  }

  // 2. Otherwise check startDate + billingCycle for start date or projected renewals
  const startParts = parseISODate(sub.startDate)
  const cycleKey =
    typeof sub.billingCycle === 'string' ? sub.billingCycle.trim().toLowerCase() : ''
  const cycleMonths = VALID_CYCLES[cycleKey]

  if (!startParts || !cycleMonths) return null

  const startTotalMonths = startParts.year * 12 + (startParts.month - 1)
  const viewTotalMonths = year * 12 + (month - 1)
  const diffMonths = viewTotalMonths - startTotalMonths

  if (diffMonths < 0 || diffMonths % cycleMonths !== 0) return null

  const dayInMonth = Math.min(startParts.day, daysInMonth)
  const dateString = formatCalendarDate(year, month, dayInMonth)

  // Initial start date (month 0) is shown as start charge, subsequent cycle dates as renewals
  if (diffMonths === 0) {
    return {
      id: sub.id,
      name: sub.name,
      category: sub.category || 'Other',
      amount,
      billingCycle: sub.billingCycle,
      paymentMethod: sub.paymentMethod || 'Other',
      dateString,
      eventType: 'start',
      isRenewal: false
    }
  }

  // If nextRenewalDate is already set, do not project events after that renewal flag
  if (sub.nextRenewalDate) {
    return null
  }

  return {
    id: sub.id,
    name: sub.name,
    category: sub.category || 'Other',
    amount,
    billingCycle: sub.billingCycle,
    paymentMethod: sub.paymentMethod || 'Other',
    dateString,
    eventType: 'projected-renewal',
    isRenewal: true
  }
}

/**
 * Resolve the effective renewal flag date (YYYY-MM-DD) for an active subscription
 */
function getEffectiveRenewalDate(sub) {
  if (parseISODate(sub.nextRenewalDate)) {
    return sub.nextRenewalDate
  }
  const calculated = calculateNextRenewalDate(sub.startDate, sub.billingCycle)
  return parseISODate(calculated) ? calculated : ''
}

/**
 * Aggregate per-day subscription expenses, renewal flags, and daily normalized costs for a month.
 * Days after a subscription's renewal flag date exclude that subscription from daily expense.
 */
export function getMonthlySubscriptionEvents(subscriptions, year, month) {
  const list = Array.isArray(subscriptions) ? subscriptions : []
  const daysInMonth = getDaysInCalendarMonth(year, month)
  const eventsByDate = {}
  const dailyByDate = {}
  let monthTotalExpense = 0
  let monthRenewalCount = 0
  let maxDayExpense = 0

  const activeSubs = list.filter(
    sub => sub && sub.status === 'Active' && Number.isFinite(Number(sub.amount)) && Number(sub.amount) > 0
  )

  activeSubs.forEach(sub => {
    const event = getSubscriptionEventInMonth(sub, year, month)
    if (!event) return

    if (!eventsByDate[event.dateString]) {
      eventsByDate[event.dateString] = {
        dateString: event.dateString,
        totalExpense: 0,
        renewalCount: 0,
        items: []
      }
    }

    const dayEntry = eventsByDate[event.dateString]
    dayEntry.items.push(event)
    dayEntry.totalExpense += event.amount
    if (event.isRenewal) {
      dayEntry.renewalCount += 1
      monthRenewalCount += 1
    }
    monthTotalExpense += event.amount
    if (dayEntry.totalExpense > maxDayExpense) {
      maxDayExpense = dayEntry.totalExpense
    }
  })

  // Sort items within each day by highest price first
  Object.values(eventsByDate).forEach(dayEntry => {
    dayEntry.items.sort((a, b) => b.amount - a.amount)
  })

  // Precompute per-day normalized subscription costs, excluding any sub after its renewal flag
  const subDailyConfigs = activeSubs.map(sub => {
    const monthlyEquivalent = normalizeMonthlyAmount(sub.amount, sub.billingCycle)
    return {
      id: sub.id,
      name: sub.name,
      category: sub.category || 'Other',
      billingCycle: sub.billingCycle || 'Monthly',
      amount: Number(sub.amount),
      dailyCost: monthlyEquivalent / daysInMonth,
      renewalDate: getEffectiveRenewalDate(sub)
    }
  })

  let sumAllDaysDailyExpense = 0

  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateString = formatCalendarDate(year, month, day)
    const includedSubs = subDailyConfigs
      .filter(sub => !sub.renewalDate || dateString <= sub.renewalDate)
      .sort((a, b) => b.dailyCost - a.dailyCost)

    const totalDailyExpense = includedSubs.reduce((sum, sub) => sum + sub.dailyCost, 0)
    sumAllDaysDailyExpense += totalDailyExpense

    dailyByDate[dateString] = {
      totalDailyExpense,
      subscriptions: includedSubs
    }
  }

  const dailyAverageSpend = daysInMonth > 0 ? sumAllDaysDailyExpense / daysInMonth : 0
  const dailyPerSubscription = subDailyConfigs
    .map(({ renewalDate: _renewalDate, ...rest }) => rest)
    .sort((a, b) => b.dailyCost - a.dailyCost)

  return {
    daysInMonth,
    eventsByDate,
    dailyByDate,
    monthTotalExpense,
    monthRenewalCount,
    maxDayExpense,
    dailyAverageSpend,
    dailyPerSubscription
  }
}
