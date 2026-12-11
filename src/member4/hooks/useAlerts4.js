// Ye hook Zustand store (useAlertsStore4) ko connect karke current goals ke active alerts aur filter controls deta hai
import { useAlertsStore4 } from '../store/useAlertsStore4'

export function useAlerts4(goals = []) {
  const { dismissedIds, isBannerOpen, riskFilter, dismissAlert, resetDismissed, setRiskFilter, getFilteredAlerts } = useAlertsStore4()
  // Goals ke basis par urgent, overdue aur celebration alerts compute hote hain (dismissed wale chhodkar)
  const activeAlerts = getFilteredAlerts(goals)

  return { alerts: activeAlerts, dismissAlert, resetDismissed, isBannerOpen, riskFilter, setRiskFilter, dismissedCount: dismissedIds.length }
}
