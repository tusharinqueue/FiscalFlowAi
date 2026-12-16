import { useMemo, useState } from 'react'
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, Flag, X } from 'lucide-react'
import { CategoryIcon } from '../../components/ui/category-icon'
import { parseISODate } from '../utils/subscriptionUtils2'
import {
  formatCalendarDate,
  getMonthCalendarGrid,
  getMonthlySubscriptionEvents
} from '../utils/calendarUtils2'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
]

function formatReadableDate(dateString) {
  const parts = parseISODate(dateString)
  if (!parts) return dateString
  const dateObj = new Date(Date.UTC(parts.year, parts.month - 1, parts.day))
  return dateObj.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  })
}

export default function SubscriptionCalendar2({ subscriptions }) {
  const now = new Date()
  const todayString = formatCalendarDate(
    now.getFullYear(),
    now.getMonth() + 1,
    now.getDate()
  )

  const [viewMonth, setViewMonth] = useState({
    year: now.getFullYear(),
    month: now.getMonth() + 1
  })
  const [selectedDate, setSelectedDate] = useState(null)

  const grid = useMemo(
    () => getMonthCalendarGrid(viewMonth.year, viewMonth.month),
    [viewMonth.year, viewMonth.month]
  )

  const monthlyData = useMemo(
    () => getMonthlySubscriptionEvents(subscriptions, viewMonth.year, viewMonth.month),
    [subscriptions, viewMonth.year, viewMonth.month]
  )

  const selectedDayData = selectedDate
    ? monthlyData.eventsByDate[selectedDate] || {
        dateString: selectedDate,
        totalExpense: 0,
        renewalCount: 0,
        items: []
      }
    : null

  const selectedDayDaily = selectedDate
    ? monthlyData.dailyByDate[selectedDate] || {
        totalDailyExpense: 0,
        subscriptions: []
      }
    : null

  const goToPrevMonth = () => {
    setSelectedDate(null)
    setViewMonth(current =>
      current.month === 1
        ? { year: current.year - 1, month: 12 }
        : { year: current.year, month: current.month - 1 }
    )
  }

  const goToNextMonth = () => {
    setSelectedDate(null)
    setViewMonth(current =>
      current.month === 12
        ? { year: current.year + 1, month: 1 }
        : { year: current.year, month: current.month + 1 }
    )
  }

  const goToToday = () => {
    const current = new Date()
    const currentString = formatCalendarDate(
      current.getFullYear(),
      current.getMonth() + 1,
      current.getDate()
    )
    setViewMonth({
      year: current.getFullYear(),
      month: current.getMonth() + 1
    })
    setSelectedDate(currentString)
  }

  const handleDayClick = dateString => {
    setSelectedDate(current => (current === dateString ? null : dateString))
  }

  return (
    <section className="m2-calendar-section" id="subscription-calendar-section">
      {/* Header & Month Navigation */}
      <div className="m2-calendar-header">
        <div>
          <h2 className="m2-calendar-title" id="subscription-calendar-heading">
            <CalendarDays size={18} aria-hidden="true" />
            Subscription Expense Calendar
          </h2>
          <p className="m2-calendar-subtitle">
            See daily subscription spending, renewal flags, and click any day for a per-subscription breakdown.
          </p>
        </div>

        <div className="m2-calendar-nav">
          <button
            type="button"
            className="m2-cal-nav-btn"
            id="btn-cal-prev"
            aria-label="Previous month"
            onClick={goToPrevMonth}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span className="m2-cal-month-label" id="cal-month-label">
            {MONTH_NAMES[viewMonth.month - 1]} {viewMonth.year}
          </span>
          <button
            type="button"
            className="m2-cal-nav-btn"
            id="btn-cal-next"
            aria-label="Next month"
            onClick={goToNextMonth}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="m2-cal-today-btn"
            id="btn-cal-today"
            onClick={goToToday}
          >
            Today
          </button>
        </div>
      </div>

      {/* Month Summary & Legend */}
      <div className="m2-calendar-summary">
        <div className="m2-cal-summary-pills">
          <div className="m2-cal-stat-pill">
            <span className="m2-cal-stat-pill__label">Month Total</span>
            <span className="m2-cal-stat-pill__value" id="cal-month-total">
              ₹{Math.round(monthlyData.monthTotalExpense).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="m2-cal-stat-pill">
            <span className="m2-cal-stat-pill__label">Renewals</span>
            <span className="m2-cal-stat-pill__value" id="cal-month-renewals" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Flag size={12} aria-hidden="true" /> {monthlyData.monthRenewalCount}
            </span>
          </div>
          <div className="m2-cal-stat-pill">
            <span className="m2-cal-stat-pill__label">Daily Avg</span>
            <span className="m2-cal-stat-pill__value" id="cal-daily-avg">
              ₹{Math.round(monthlyData.dailyAverageSpend).toLocaleString('en-IN')}/d
            </span>
          </div>
        </div>

        <div className="m2-cal-legend" aria-label="Calendar legend">
          <span className="m2-cal-legend-item">
            <Flag size={11} aria-hidden="true" /> Renewal
          </span>
          <span className="m2-cal-legend-item">
            <span className="m2-cal-legend-dot" /> Billed
          </span>
          <span className="m2-cal-legend-item">
            <span className="m2-cal-legend-daily">₹/d</span> Daily avg
          </span>
        </div>
      </div>

      <div className="m2-calendar-body">
        <div className="m2-calendar-grid-wrap">
          {/* Weekday Labels */}
          <div className="m2-calendar-weekdays" aria-hidden="true">
            {WEEKDAYS.map(day => (
              <div key={day} className="m2-calendar-weekday">
                {day}
              </div>
            ))}
          </div>

          {/* Compact 7-Column Calendar Grid */}
          <div className="m2-calendar-grid" role="grid" aria-label="Subscription expense calendar">
            {grid.cells.map((cell, index) => {
              if (!cell) {
                return <div key={`empty-${index}`} className="m2-cal-cell m2-cal-cell--empty" />
              }

              const dayEntry = monthlyData.eventsByDate[cell.dateString]
              const dayDaily = monthlyData.dailyByDate[cell.dateString]
              const hasExpense = Boolean(dayEntry && dayEntry.totalExpense > 0)
              const hasRenewals = Boolean(dayEntry && dayEntry.renewalCount > 0)
              const dayDailyAmount = dayDaily ? dayDaily.totalDailyExpense : 0
              const hasDailyAvg = dayDailyAmount > 0
              const isToday = cell.dateString === todayString
              const isSelected = cell.dateString === selectedDate
              const intensityPct =
                hasExpense && monthlyData.maxDayExpense > 0
                  ? Math.max(22, Math.round((dayEntry.totalExpense / monthlyData.maxDayExpense) * 100))
                  : 0

              const dailyRounded = Math.round(dayDailyAmount)
              const dayAriaLabel = [
                formatReadableDate(cell.dateString),
                hasExpense
                  ? `₹${Math.round(dayEntry.totalExpense)} billed`
                  : hasDailyAvg
                    ? `₹${dailyRounded} daily expense`
                    : '₹0',
                hasRenewals ? `${dayEntry.renewalCount} renewal flag` : ''
              ]
                .filter(Boolean)
                .join(', ')

              return (
                <button
                  key={cell.dateString}
                  type="button"
                  id={`cal-day-${cell.dateString}`}
                  className={[
                    'm2-cal-cell',
                    hasExpense ? 'm2-cal-cell--has-expense' : '',
                    hasRenewals ? 'm2-cal-cell--has-renewal' : '',
                    isToday ? 'm2-cal-cell--today' : '',
                    isSelected ? 'm2-cal-cell--selected' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={dayAriaLabel}
                  aria-pressed={isSelected}
                  onClick={() => handleDayClick(cell.dateString)}
                >
                  <div className="m2-cal-cell__top">
                    <span className="m2-cal-cell__num">{cell.day}</span>
                    {hasRenewals && (
                      <span
                        className="m2-cal-flag-badge"
                        title={dayEntry.items
                          .filter(item => item.isRenewal)
                          .map(item => `${item.name} (₹${item.amount})`)
                          .join(', ')}
                      >
                        <Flag size={9} aria-hidden="true" />{dayEntry.renewalCount > 1 ? dayEntry.renewalCount : ''}
                      </span>
                    )}
                  </div>

                  <div className="m2-cal-cell__body">
                    {hasExpense ? (
                      <>
                        <span className="m2-cal-cell__amount">
                          ₹{Math.round(dayEntry.totalExpense).toLocaleString('en-IN')}
                        </span>
                        <div className="m2-cal-spend-bar-track" aria-hidden="true">
                          <div
                            className="m2-cal-spend-bar-fill"
                            style={{ width: `${intensityPct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <span className="m2-cal-cell__daily-amount">
                        {hasDailyAvg
                          ? `₹${dailyRounded.toLocaleString('en-IN')}/d`
                          : '₹0'}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Selected Day Per-Subscription Breakdown Panel */}
        {selectedDayData && (
          <div
            className="m2-cal-breakdown"
            id="cal-day-breakdown"
            role="region"
            aria-label={`Spending breakdown for ${selectedDayData.dateString}`}
          >
            <div className="m2-cal-breakdown__header">
              <div>
                <h3 className="m2-cal-breakdown__title" style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
                  <CalendarDays size={16} aria-hidden="true" />
                  {formatReadableDate(selectedDayData.dateString)}
                </h3>
                <p className="m2-cal-breakdown__sub">
                  {selectedDayData.items.length > 0
                    ? `${selectedDayData.items.length} subscription${selectedDayData.items.length > 1 ? 's' : ''} billed • Total: ₹${Math.round(selectedDayData.totalExpense).toLocaleString('en-IN')}`
                    : selectedDayDaily && selectedDayDaily.totalDailyExpense > 0
                      ? `Daily expense: ₹${selectedDayDaily.totalDailyExpense.toFixed(2)}/day`
                      : 'Daily expense: ₹0 (all subscription flags passed)'}
                </p>
              </div>
              <button
                type="button"
                className="m2-cal-breakdown__close"
                id="btn-close-cal-breakdown"
                aria-label="Close day breakdown"
                onClick={() => setSelectedDate(null)}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            {selectedDayData.items.length > 0 ? (
              <div className="m2-cal-breakdown__list">
                {selectedDayData.items.map(item => {
                  const sharePct =
                    selectedDayData.totalExpense > 0
                      ? Math.round((item.amount / selectedDayData.totalExpense) * 100)
                      : 0

                  return (
                    <div className="m2-cal-breakdown-item" key={`${item.id}-${item.eventType}`}>
                      <div className="m2-cal-breakdown-item__top">
                        <div className="m2-cal-breakdown-item__info">
                          <span className="m2-cal-breakdown-item__icon" aria-hidden="true">
                            <CategoryIcon category={item.category} size={16} />
                          </span>
                          <div>
                            <div className="m2-cal-breakdown-item__name-row">
                              <span className="m2-cal-breakdown-item__name">{item.name}</span>
                              <span
                                className={`m2-cal-event-badge ${
                                  item.isRenewal
                                    ? 'm2-cal-event-badge--renewal'
                                    : 'm2-cal-event-badge--start'
                                }`}
                              >
                                {item.eventType === 'next-renewal' ? (
                                  <><Flag size={10} aria-hidden="true" style={{ marginRight: 4 }} />Next Renewal</>
                                ) : item.eventType === 'projected-renewal' ? (
                                  <><Flag size={10} aria-hidden="true" style={{ marginRight: 4 }} />Renewal</>
                                ) : (
                                  <><CalendarPlus size={10} aria-hidden="true" style={{ marginRight: 4 }} />Start Date</>
                                )}
                              </span>
                            </div>
                            <span className="m2-cal-breakdown-item__meta">
                              {item.category} • {item.billingCycle} • {item.paymentMethod}
                            </span>
                          </div>
                        </div>

                        <div className="m2-cal-breakdown-item__price">
                          <strong>₹{item.amount.toLocaleString('en-IN')}</strong>
                          <span>{sharePct}% of day</span>
                        </div>
                      </div>

                      <div className="m2-cal-breakdown-bar-track" aria-hidden="true">
                        <div
                          className="m2-cal-breakdown-bar-fill"
                          style={{ width: `${sharePct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="m2-cal-breakdown__empty">
                No subscriptions renew or start on this date. Below is each active subscription&apos;s daily cost.
              </p>
            )}

            {selectedDayDaily && selectedDayDaily.subscriptions.length > 0 ? (
              <div className="m2-cal-daily-section">
                <h4 className="m2-cal-daily-section__title">
                  Active Subscriptions on This Day (₹{selectedDayDaily.totalDailyExpense.toFixed(2)}/day)
                </h4>
                <div className="m2-cal-daily-grid">
                  {selectedDayDaily.subscriptions.map(sub => (
                    <div key={sub.id} className="m2-cal-daily-chip">
                      <span className="m2-cal-daily-chip__name" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <CategoryIcon category={sub.category} size={13} />
                        {sub.name}
                      </span>
                      <span className="m2-cal-daily-chip__cost">
                        ₹{sub.dailyCost.toFixed(2)}/d
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="m2-cal-breakdown__empty">
                No active subscriptions remain on this day after their renewal flag dates.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
