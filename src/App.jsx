import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider } from './shared/context/AuthContext'
import { TransactionsProvider } from './shared/context/TransactionsContext'
import { ThemeProvider } from './member3/context/ThemeContext'
import Member1Layout from './member1/components/Member1Layout'
import { GoalsProvider4 } from './member4/context/GoalsContext4'
import { syncAllModulesToServer } from './shared/services/jsonServerSync'

// Unified spatial glassmorphism stylesheet
import './styles/spatial-ui.css'

// Route-level code splitting (each page loads on demand)
const LoginPage1 = lazy(() => import('./member1/pages/LoginPage1'))
const DashboardPage1 = lazy(() => import('./member1/pages/DashboardPage1'))
const TransactionsPage1 = lazy(() => import('./member1/pages/TransactionsPage1'))
const SubscriptionsPage2 = lazy(() => import('./member2/pages/SubscriptionsPage2'))
const ProfilePage2 = lazy(() => import('./member2/pages/ProfilePage2'))
const SplitwisePage = lazy(() => import('./member3/pages/SplitwisePage'))
const GoalsPage4 = lazy(() => import('./member4/pages/GoalsPage4'))
const GoalDetailsPage4 = lazy(() => import('./member4/pages/GoalDetailsPage4'))

function PageFallback() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '240px', gap: '10px', color: 'var(--gd-muted)' }}>
      <span className="spinner" aria-hidden="true" />
      <span>Loading view...</span>
    </div>
  )
}

function App() {
  useEffect(() => {
    syncAllModulesToServer()
    const onFocus = () => {
      syncAllModulesToServer()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [])

  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <TransactionsProvider>
            <Suspense fallback={<PageFallback />}>
              <Routes>
                <Route path="/login" element={<LoginPage1 />} />

                {/* Protected routes wrapped in shared layout */}
                <Route path="/" element={<Member1Layout />}>
                  <Route index element={<Navigate to="/dashboard" replace />} />
                  <Route path="dashboard" element={<DashboardPage1 />} />
                  <Route path="transactions" element={<TransactionsPage1 />} />
                  <Route path="subscriptions" element={<SubscriptionsPage2 />} />
                  <Route path="profile" element={<ProfilePage2 />} />
                  <Route path="splitwise" element={<SplitwisePage />} />

                  {/* Member 4 Routes wrapped in shared GoalsProvider4 */}
                  <Route
                    element={
                      <GoalsProvider4>
                        <Outlet />
                      </GoalsProvider4>
                    }
                  >
                    <Route path="goals" element={<GoalsPage4 />} />
                    <Route path="goals/:id" element={<GoalDetailsPage4 />} />
                  </Route>
                </Route>

                {/* Dedicated direct /subscriptions route */}
                <Route
                  path="/subscriptions"
                  element={<Navigate to="/subscriptions" replace />}
                />

                {/* catch all route for 404 */}
                <Route
                  path="*"
                  element={
                    <div style={{ textAlign: 'center', padding: '50px', color: 'var(--gd-ink)' }}>
                      <h2>404 - Page Not Found</h2>
                      <a href="/dashboard" style={{ color: 'var(--gd-teal)' }}>
                        Go to Dashboard
                      </a>
                    </div>
                  }
                />
              </Routes>
            </Suspense>
          </TransactionsProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
