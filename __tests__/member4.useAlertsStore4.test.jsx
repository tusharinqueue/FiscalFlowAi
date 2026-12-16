// Ye tests Zustand alerts store (useAlertsStore4) ki alert classification, filtering aur dismiss/reset logic verify karte hain
import test from 'node:test'
import assert from 'node:assert/strict'
import { useAlertsStore4 } from '../src/member4/store/useAlertsStore4.js'

// Dynamic test dates banane ke liye helper taaki test kabhi purana na ho
const getDateOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

// 3 sample goals: ek 100% complete (celebration), ek 3 din mein due (urgent), ek deadline nikal chuki (overdue)
const SAMPLE_GOALS = [
  { id: 1, title: 'Emergency Fund', current: 5000, target: 5000, deadline: getDateOffset(30) },
  { id: 2, title: 'Vacation', current: 500, target: 2000, deadline: getDateOffset(3) },
  { id: 3, title: 'Laptop', current: 200, target: 1500, deadline: getDateOffset(-4) }
]

test('useAlertsStore4 classifies celebration, urgent, and overdue alerts', () => {
  // Store reset karke check karte hain ki teeno goals sahi alert category mein aate hain ya nahi
  useAlertsStore4.setState({ dismissedIds: [], riskFilter: 'all', isBannerOpen: true })
  const alerts = useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS)
  const types = alerts.map((a) => a.type)

  assert.deepEqual(types, ['celebration', 'urgent', 'overdue'])
})

test('useAlertsStore4 filters by risk type and supports dismiss/reset', () => {
  // Filter ko 'urgent' par set karke dismiss aur reset actions ko step-by-step verify karte hain
  const store = useAlertsStore4.getState()
  store.resetDismissed()
  store.setRiskFilter('urgent')

  const urgentOnly = useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS)
  assert.equal(urgentOnly.length, 1)
  assert.equal(urgentOnly[0].id, 'urg-2')

  // Alert dismiss karne par active list 0 ho jani chahiye
  store.dismissAlert('urg-2')
  assert.equal(useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS).length, 0)

  // Reset karne par aur filter 'all' karne par teeno alerts wapas dikhne chahiye
  store.resetDismissed()
  store.setRiskFilter('all')
  assert.equal(useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS).length, 3)
})
