// Ye main Financial Goals dashboard page hai: yahan saare goals, summary cards, smart risk alerts aur lazy-loaded Create Goal modal milte hain
import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { useGoals4 } from '../hooks/useGoals4'
import { withGoalsProvider } from '../components/withGoalsProvider4'
import { useAlerts4 } from '../hooks/useAlerts4'
import { validateGoalForm } from '../utils/goalValidation4'
import GoalCard4 from '../components/GoalCard4'
import Button4 from '../components/Button4'
import '../styles/goals4.css'

// Modal ko lazy-load kiya hai taaki jab user "Create Goal" par click kare tabhi iska JS chunk download ho
const CreateGoalModal4 = lazy(() => import('../components/CreateGoalModal4'))

const INITIAL_GOAL_FORM = {
  title: '',
  icon: 'target',
  target: '',
  timeframeValue: '',
  timeframeUnit: 'years',
  deadline: ''
}

const ALERT_FILTERS = ['all', 'urgent', 'overdue', 'celebration']

// Ye main dashboard component saare goals, summary stats, risk alerts aur Create Goal modal manage karne ke liye use kiya hai
function GoalsPage4Base() {
  // Global goals Context se state/actions aur Zustand store se alerts nikal rahe hain
  const { goals, addGoal, totalSaved, totalTarget, goalsCompleted } = useGoals4()
  const { alerts, dismissAlert, resetDismissed, riskFilter, setRiskFilter, dismissedCount } = useAlerts4(goals)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [newGoal, setNewGoal] = useState(INITIAL_GOAL_FORM)
  const [touched, setTouched] = useState({})
  const [formErrors, setFormErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submitTimerRef = useRef(null)

  // Agar 250ms save delay ke dauran user page chhod de toh pending timer cleanup kar dete hain
  useEffect(() => {
    return () => {
      if (submitTimerRef.current) clearTimeout(submitTimerRef.current)
    }
  }, [])

  // Money format karne ke liye useCallback use kiya hai taaki GoalCard4 aur CreateGoalModal4 ko stable prop mile
  const formatMoney = useCallback((amt) => '₹' + Number(amt).toLocaleString('en-IN'), [])

  // Field change hone par state update hoti hai; agar field pehle se touched hai toh updater ke bahar live re-validate karte hain
  const handleFieldChange = useCallback((field, value) => {
    const updated = { ...newGoal, [field]: value }
    setNewGoal(updated)
    if (touched[field]) {
      const { errors } = validateGoalForm(updated)
      setFormErrors(errors)
    }
  }, [newGoal, touched])

  // Input se bahar nikalne (blur) par field ko touched mark karke errors dikhate hain
  const handleBlur = useCallback((field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const { errors } = validateGoalForm(newGoal)
    setFormErrors(errors)
  }, [newGoal])

  // Form submit hone par saare fields validate karke naya goal Context mein save karte hain
  const handleCreate = useCallback((e) => {
    e.preventDefault()
    setTouched({ title: true, target: true, timeframeValue: true, deadline: true })
    const { errors, isValid } = validateGoalForm(newGoal)
    setFormErrors(errors)
    if (!isValid) return

    setIsSubmitting(true)
    // Chhota sa UX delay taaki user save spinner dekh sake aur modal smoothly reset ho
    submitTimerRef.current = setTimeout(() => {
      addGoal(newGoal)
      setIsModalOpen(false)
      setNewGoal(INITIAL_GOAL_FORM)
      setTouched({})
      setFormErrors({})
      setIsSubmitting(false)
    }, 250)
  }, [addGoal, newGoal])

  // Modal kholne se pehle form aur validation state bilkul fresh kar dete hain
  const openModal = useCallback(() => {
    setNewGoal(INITIAL_GOAL_FORM)
    setTouched({})
    setFormErrors({})
    setIsModalOpen(true)
  }, [])

  // Cancel, backdrop click ya Escape dabane par modal ko cleanly band karne ke liye use kiya hai
  const closeModal = useCallback(() => {
    setIsModalOpen(false)
  }, [])

  return (
    <main className="goals-container">
      <header className="goals-header">
        <div>
          <h2>Financial Goals</h2>
          <span style={{ fontSize: '13px', color: 'var(--gd-muted)' }}>
            Plan, track, and fund your savings targets.
          </span>
        </div>
        <Button4 variant="primary" onClick={openModal} icon="+">Create Goal</Button4>
      </header>

      <section className="alert-filters-bar" aria-label="Risk alert filters">
        <div className="alert-filters">
          <span style={{ fontSize: '12px', color: 'var(--gd-muted)', marginRight: '6px', alignSelf: 'center' }}>Alerts:</span>
          {ALERT_FILTERS.map((filter) => (
            <button
              key={filter}
              type="button"
              className={`filter-pill ${riskFilter === filter ? 'active' : ''}`}
              onClick={() => setRiskFilter(filter)}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>
        {dismissedCount > 0 && (
          <button type="button" className="alert-reset-btn" onClick={resetDismissed}>
            Restore {dismissedCount} dismissed alert{dismissedCount > 1 ? 's' : ''}
          </button>
        )}
      </section>

      {alerts.length > 0 && (
        <section className="alerts-container" aria-label="Goal notifications">
          {alerts.map((a) => {
            const AlertIcon = a.type === 'celebration' ? CheckCircle2 : a.type === 'overdue' ? AlertCircle : AlertTriangle
            return (
              <div key={a.id} className={`goal-alert ${a.type}`} role="status">
                <div className="alert-body">
                  <span className="alert-icon" aria-hidden="true">
                    <AlertIcon size={17} />
                  </span>
                  <div><strong>{a.title}: </strong><span>{a.message}</span></div>
                </div>
                <div className="alert-actions">
                  <Link to={`/goals/${a.goalId}`} className="alert-link">View Goal →</Link>
                  <button
                    type="button"
                    className="alert-dismiss"
                    onClick={() => dismissAlert(a.id)}
                    title="Dismiss alert"
                    aria-label={`Dismiss ${a.title}`}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )
          })}
        </section>
      )}

      <section className="goals-summary" aria-label="Goals summary metrics">
        <div className="summary-card">
          <div className="summary-title">Total Saved</div>
          <div className="summary-value">{formatMoney(totalSaved)}</div>
        </div>
        <div className="summary-card">
          <div className="summary-title">Total Target</div>
          <div className="summary-value" style={{ color: 'var(--gd-ink)' }}>{formatMoney(totalTarget)}</div>
        </div>
        <div className="summary-card">
          <div className="summary-title">Goals Completed</div>
          <div className="summary-value" style={{ color: 'var(--gd-teal)' }}>{goalsCompleted}</div>
        </div>
      </section>

      <section aria-label="Goals list">
        {goals.length === 0 ? (
          <div className="empty-state">
            <h3>No goals yet</h3>
            <p>Click "Create Goal" to start saving for your future.</p>
          </div>
        ) : (
          <div className="goals-grid">
            {goals.map((goal) => (
              <GoalCard4 key={goal.id} goal={goal} formatMoney={formatMoney} />
            ))}
          </div>
        )}
      </section>

      {isModalOpen && (
        <Suspense fallback={<div className="modal-overlay"><div className="api-loader"><div className="spinner"></div> Loading goal form...</div></div>}>
          <CreateGoalModal4
            newGoal={newGoal}
            touched={touched}
            formErrors={formErrors}
            isSubmitting={isSubmitting}
            formatMoney={formatMoney}
            onFieldChange={handleFieldChange}
            onBlur={handleBlur}
            onSubmit={handleCreate}
            onClose={closeModal}
          />
        </Suspense>
      )}
    </main>
  )
}

const GoalsPage4 = withGoalsProvider(GoalsPage4Base)
export default GoalsPage4
