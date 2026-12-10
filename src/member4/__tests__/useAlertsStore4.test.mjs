import test from 'node:test'
import assert from 'node:assert/strict'
import { useAlertsStore4 } from '../store/useAlertsStore4.js'

const getDateOffset = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

const SAMPLE_GOALS = [
  { id: 1, title: 'Emergency Fund', current: 5000, target: 5000, deadline: getDateOffset(30) },
  { id: 2, title: 'Vacation', current: 500, target: 2000, deadline: getDateOffset(3) },
  { id: 3, title: 'Laptop', current: 200, target: 1500, deadline: getDateOffset(-4) }
]

test('useAlertsStore4 classifies celebration, urgent, and overdue alerts', () => {
  useAlertsStore4.setState({ dismissedIds: [], riskFilter: 'all', isBannerOpen: true })
  const alerts = useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS)
  const types = alerts.map((a) => a.type)

  assert.deepEqual(types, ['celebration', 'urgent', 'overdue'])
})

test('useAlertsStore4 filters by risk type and supports dismiss/reset', () => {
  const store = useAlertsStore4.getState()
  store.resetDismissed()
  store.setRiskFilter('urgent')

  const urgentOnly = useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS)
  assert.equal(urgentOnly.length, 1)
  assert.equal(urgentOnly[0].id, 'urg-2')

  store.dismissAlert('urg-2')
  assert.equal(useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS).length, 0)

  store.resetDismissed()
  store.setRiskFilter('all')
  assert.equal(useAlertsStore4.getState().getFilteredAlerts(SAMPLE_GOALS).length, 3)
})
