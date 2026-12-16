// Ye single Goal Detail page hai (/goals/:id) — isme milestones, What-If simulator, live FX REST API recommendations, deposit form aur delete confirm milta hai
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { AlertCircle, AlertTriangle, Check, CheckCircle2, Target } from 'lucide-react'
import { GoalIcon } from '../../components/ui/category-icon'
import { useGoals4 } from '../hooks/useGoals4'
import { withGoalsProvider } from '../components/withGoalsProvider4'
import { useInvestment4 } from '../hooks/useInvestment4'
import { useAlerts4 } from '../hooks/useAlerts4'
import { validateDepositForm } from '../utils/goalValidation4'
import InputField4 from '../components/InputField4'
import Button4 from '../components/Button4'
import '../styles/goals4.css'

// Heavy analytics sections ko lazy-load kiya hai taaki main bundle light rahe
const PredictiveSimulator4 = lazy(() => import('../components/PredictiveSimulator4'))
const InvestmentRecommendations4 = lazy(() => import('../components/InvestmentRecommendations4'))

// Goal ke timeframe ya deadline se approximate months remaining nikalne ka helper
function getMonthsRemaining(g) {
  if (!g) return 0
  if (g.timeframeValue) return g.timeframeUnit === 'years' ? Number(g.timeframeValue) * 12 : Number(g.timeframeValue)
  if (!g.deadline) return 0
  const parts = g.deadline.split('-').map(Number)
  const endDate = (parts.length === 3 && !parts.some(isNaN))
    ? new Date(parts[0], parts[1] - 1, parts[2])
    : new Date(g.deadline)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  if (endDate <= today) return 0
  const diffDays = Math.ceil((endDate - today) / (1000 * 60 * 60 * 24))
  return Math.max(1, Math.ceil(diffDays / 30.44))
}

// Ye single Goal Detail page component kisi ek goal ki progress, milestones, simulator, FX investments aur deposit/delete actions dikhane ke liye use kiya hai
function GoalDetailsPage4Base() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { goals, depositToGoal, deleteGoal, getGoalById } = useGoals4()
  // Agar custom deposit form invalid ho toh user ko turant amount input par focus karane ke liye ref
  const depositInputRef = useRef(null)

  const [goal, setGoal] = useState(null)
  const [depositAmount, setDepositAmount] = useState('')
  const [depositNote, setDepositNote] = useState('')
  const [depositErrors, setDepositErrors] = useState({})
  const [depositTouched, setDepositTouched] = useState({})
  const [simRate, setSimRate] = useState(500)
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false)

  // Jab bhi URL id ya goals list change ho (jaise deposit ke baad), local goal state ko sync karte hain
  useEffect(() => {
    const found = getGoalById(id)
    setGoal(found || null)
  }, [id, goals, getGoalById])

  // Money format karne ke liye useCallback use kiya hai taaki PredictiveSimulator4 ko har render pe naya function na mile
  const formatMoney = useCallback((amt) => '$' + Number(amt).toLocaleString(), [])
  const goalTarget = Number(goal?.target) || 0
  const percent = goal && goalTarget > 0 ? Math.min(((Number(goal.current) || 0) / goalTarget) * 100, 100) : 0
  const remaining = goal ? Math.max(goalTarget - (Number(goal.current) || 0), 0) : 0
  const isCompleted = percent >= 100

  const monthsRemaining = useMemo(() => getMonthsRemaining(goal), [goal])

  // Live FX API hook + alerts hook
  const investmentState = useInvestment4(goal, monthsRemaining, isCompleted)
  const { alerts } = useAlerts4(goal ? [goal] : [])
  const goalAlert = alerts[0]

  // 4 milestone tiers (25%, 50%, 75%, 100%) calculate karna
  const milestones = useMemo(() => {
    if (!goal) return []
    return [
      { label: '25% Seeded', amount: Math.round(goal.target * 0.25), achieved: percent >= 25 },
      { label: '50% Halfway', amount: Math.round(goal.target * 0.50), achieved: percent >= 50 },
      { label: '75% Stretch', amount: Math.round(goal.target * 0.75), achieved: percent >= 75 },
      { label: '100% Achieved', amount: Number(goal.target), achieved: percent >= 100 }
    ]
  }, [goal, percent])

  // What-If simulator ke liye projected completion date, daily/weekly target aur ahead/behind status nikalna
  const simForecast = useMemo(() => {
    const monthsNeeded = simRate > 0 && remaining > 0 ? Math.ceil(remaining / simRate) : 0
    const projectedDate = new Date()
    projectedDate.setDate(1)
    projectedDate.setMonth(projectedDate.getMonth() + monthsNeeded)
    const completionDateText = isCompleted
      ? 'Completed'
      : (monthsNeeded > 0 ? projectedDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Now')
    const dailyRate = Math.ceil(simRate / 30)
    const weeklyRate = Math.ceil(simRate / 4)

    let paceStatus = 'ontrack'
    let paceMessage = 'On track. At this pace you will meet your target smoothly.'

    if (isCompleted) {
      paceStatus = 'completed'
      paceMessage = 'Goal is already completed.'
    } else if (goal?.deadline) {
      // YYYY-MM-DD ko local date mein parse karte hain taaki UTC timezone shift se month calculation galat na ho
      const parts = goal.deadline.split('-').map(Number)
      const deadlineDate = (parts.length === 3 && !parts.some(isNaN))
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date(goal.deadline)
      if (!isNaN(deadlineDate.getTime())) {
        const diffMonths = (deadlineDate.getFullYear() - projectedDate.getFullYear()) * 12 + (deadlineDate.getMonth() - projectedDate.getMonth())
        if (diffMonths > 0) {
          paceStatus = 'ahead'
          paceMessage = `Ahead of schedule: you will hit your goal ${diffMonths} month${diffMonths > 1 ? 's' : ''} before your deadline.`
        } else if (diffMonths < 0) {
          paceStatus = 'behind'
          paceMessage = `Behind schedule: you will finish ${Math.abs(diffMonths)} month${Math.abs(diffMonths) > 1 ? 's' : ''} after your deadline.`
        }
      }
    } else if (goal?.timeframeValue) {
      const origMonths = goal.timeframeUnit === 'years' ? Number(goal.timeframeValue) * 12 : Number(goal.timeframeValue)
      const diffMonths = origMonths - monthsNeeded
      if (diffMonths > 0) {
        paceStatus = 'ahead'
        paceMessage = `Ahead of schedule: you will finish ${diffMonths} month${diffMonths > 1 ? 's' : ''} ahead of your timeline.`
      } else if (diffMonths < 0) {
        paceStatus = 'behind'
        paceMessage = `Behind schedule: you will need ${Math.abs(diffMonths)} extra month${Math.abs(diffMonths) > 1 ? 's' : ''} beyond your timeline.`
      }
    }

    return { monthsNeeded, completionDateText, dailyRate, weeklyRate, paceStatus, paceMessage }
  }, [goal?.deadline, goal?.timeframeValue, goal?.timeframeUnit, isCompleted, remaining, simRate])

  // Preset (+$100/+$500/+$1000) aur custom deposit form dono isi handler se chalte hain
  const handleDeposit = useCallback((e, customAmt = null, customNote = null) => {
    if (e) e.preventDefault()
    if (!goal) return
    const amount = customAmt !== null ? customAmt : depositAmount
    const note = customNote || depositNote || 'Deposit'
    if (customAmt === null) {
      setDepositTouched({ amount: true, note: true })
      const { errors, isValid } = validateDepositForm(amount, note, remaining)
      setDepositErrors(errors)
      if (!isValid) {
        // Validation fail hone par user ka cursor seedha amount box mein bhej dete hain
        depositInputRef.current?.focus()
        return
      }
    }
    depositToGoal(goal.id, Number(amount), note)
    if (customAmt === null) {
      setDepositAmount('')
      setDepositNote('')
      setDepositTouched({})
      setDepositErrors({})
    }
  }, [depositAmount, depositNote, depositToGoal, goal, remaining])

  // Inline confirm hone ke baad goal delete karke wapas /goals list par redirect karte hain
  const handleConfirmDelete = useCallback(() => {
    if (!goal) return
    deleteGoal(goal.id)
    navigate('/goals')
  }, [deleteGoal, goal, navigate])

  if (!goal) {
    return (
      <main className="goals-container" style={{ paddingTop: '60px', textAlign: 'center' }}>
        <div style={{ marginBottom: '16px', color: 'var(--gd-teal)' }} aria-hidden="true">
          <Target size={44} />
        </div>
        <h2 style={{ marginBottom: '8px' }}>Goal Not Found</h2>
        <p style={{ color: 'var(--gd-muted)', marginBottom: '24px' }}>This goal may have been removed or does not exist.</p>
        <Link to="/goals" className="m4-btn m4-btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <span>←</span> Back to Goals
        </Link>
      </main>
    )
  }

  const timeDisplay = goal.timeframeValue ? `In ${goal.timeframeValue} ${goal.timeframeUnit}` : (goal.deadline || 'No timeframe')
  const GoalAlertIcon = goalAlert
    ? (goalAlert.type === 'celebration' ? CheckCircle2 : goalAlert.type === 'overdue' ? AlertCircle : AlertTriangle)
    : null

  return (
    <main className="goals-container">
      <Link to="/goals" className="back-link"><span>←</span> Back to Goals</Link>
      <div className="goal-details-layout">
        <section className="goal-details-main" aria-label="Goal progress and analytics">
          {goalAlert && (
            <div className={`goal-alert ${goalAlert.type}`} style={{ marginBottom: '20px' }} role="status">
              <div className="alert-body">
                <span className="alert-icon" aria-hidden="true">
                  <GoalAlertIcon size={17} />
                </span>
                <div><strong>{goalAlert.title}: </strong><span>{goalAlert.message}</span></div>
              </div>
            </div>
          )}

          <header className="goal-detail-header">
            <span className="goal-icon" style={{ display: 'inline-grid', placeItems: 'center', width: '52px', height: '52px' }} aria-hidden="true">
              <GoalIcon icon={goal.icon} size={26} />
            </span>
            <h1 className="goal-detail-title">{goal.title}</h1>
          </header>

          <div className="goal-stat-group">
            <div className="goal-stat-box"><div className="stat-label">Current Balance</div><div className="stat-value highlight">{formatMoney(goal.current)}</div></div>
            <div className="goal-stat-box"><div className="stat-label">Target Goal</div><div className="stat-value">{formatMoney(goal.target)}</div></div>
            <div className="goal-stat-box"><div className="stat-label">Remaining to Save</div><div className="stat-value" style={{ color: 'var(--gd-coral)' }}>{formatMoney(remaining)}</div></div>
            <div className="goal-stat-box"><div className="stat-label">Time Horizon</div><div className="stat-value" style={{ fontSize: '18px' }}>{timeDisplay}</div></div>
          </div>

          <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--gd-muted)' }}>Progress</span>
            <span style={{ fontWeight: '600' }}>{percent.toFixed(1)}%</span>
          </div>
          <div className="goal-progress-bar-bg" style={{ height: '14px', borderRadius: '999px' }} role="progressbar" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
            <div className="goal-progress-bar-fill" style={{ width: `${percent}%` }}></div>
          </div>

          <div className="milestones-stepper">
            {milestones.map((m, idx) => (
              <div key={m.label} className={`milestone-step ${m.achieved ? 'active' : ''}`}>
                <div className="milestone-badge">{m.achieved ? <Check size={12} aria-hidden="true" /> : idx + 1}</div>
                <div className="milestone-label">{m.label}</div>
                <div className="milestone-amt">{formatMoney(m.amount)}</div>
              </div>
            ))}
          </div>

          {!isCompleted && remaining > 0 && (
            <Suspense fallback={<div className="simulator-card"><div className="api-loader"><div className="spinner"></div> Loading simulator...</div></div>}>
              <PredictiveSimulator4
                goal={goal}
                simRate={simRate}
                onSimRateChange={setSimRate}
                completionDateText={simForecast.completionDateText}
                monthsNeeded={simForecast.monthsNeeded}
                dailyRate={simForecast.dailyRate}
                weeklyRate={simForecast.weeklyRate}
                paceStatus={simForecast.paceStatus}
                paceMessage={simForecast.paceMessage}
                formatMoney={formatMoney}
              />
            </Suspense>
          )}

          {!isCompleted && monthsRemaining > 0 && (
            <Suspense fallback={<div className="investment-section"><div className="api-loader"><div className="spinner"></div> Loading investment module...</div></div>}>
              <InvestmentRecommendations4
                invData={investmentState.invData}
                fxRates={investmentState.fxRates}
                rateDate={investmentState.rateDate}
                selectedCurrency={investmentState.selectedCurrency}
                onSelectCurrency={investmentState.setSelectedCurrency}
                formatInSelectedCurrency={investmentState.formatInSelectedCurrency}
                loadingApi={investmentState.loadingApi}
                errorApi={investmentState.errorApi}
                isEmptyApi={investmentState.isEmptyApi}
                retry={investmentState.retry}
                simulateFailure={investmentState.simulateFailure}
                toggleSimulateFailure={investmentState.toggleSimulateFailure}
                calculateRequiredMonthly={investmentState.calculateRequiredMonthly}
                calculateTotalReturn={investmentState.calculateTotalReturn}
                remaining={remaining}
                monthsRemaining={monthsRemaining}
              />
            </Suspense>
          )}
        </section>

        <aside className="goal-details-sidebar" aria-label="Deposit funds and history">
          <div className="action-card">
            <h3 style={{ marginBottom: '10px' }}>Add Funds</h3>
            <div className="deposit-preset-row">
              {[100, 500, 1000].map((amt) => (
                <Button4
                  key={amt}
                  variant="preset"
                  onClick={() => handleDeposit(null, amt, `Preset +$${amt}`)}
                  disabled={isCompleted}
                >
                  +${amt}
                </Button4>
              ))}
            </div>
            <form className="add-funds-form" onSubmit={(e) => handleDeposit(e)} noValidate>
              <InputField4
                ref={depositInputRef}
                name="depositAmount"
                type="number"
                placeholder="Custom amount ($)"
                prefix="$"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                onBlur={() => setDepositTouched((prev) => ({ ...prev, amount: true }))}
                error={depositErrors.amount}
                touched={depositTouched.amount}
                disabled={isCompleted}
              />
              <InputField4
                name="depositNote"
                placeholder="Note (e.g. Freelance, Gift)"
                value={depositNote}
                onChange={(e) => setDepositNote(e.target.value)}
                onBlur={() => setDepositTouched((prev) => ({ ...prev, note: true }))}
                error={depositErrors.note}
                touched={depositTouched.note}
                disabled={isCompleted}
              />
              <Button4 variant="primary" type="submit" disabled={isCompleted}>Deposit</Button4>
            </form>
          </div>

          <div className="action-card">
            <h3 style={{ marginBottom: '16px' }}>Recent Deposits ({goal.history?.length || 0})</h3>
            {(!goal.history || goal.history.length === 0) ? (
              <div style={{ color: 'var(--gd-muted)', fontSize: '14px' }}>No deposit history yet.</div>
            ) : (
              <div className="history-list">
                {goal.history.slice(0, 6).map((entry, idx) => (
                  <div key={`${entry.date}-${idx}`} className="history-item">
                    <div>
                      <div className="history-note">{entry.note || 'Deposit'}</div>
                      <span className="history-date">{entry.date}</span>
                    </div>
                    <span className="history-amount">+{formatMoney(entry.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ marginTop: 'auto', textAlign: 'right', paddingTop: '16px' }}>
            {isConfirmingDelete ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                <span style={{ fontSize: '12px', color: 'var(--gd-coral)' }}>Permanently delete this goal?</span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <Button4 variant="danger" onClick={handleConfirmDelete}>Yes, Delete</Button4>
                  <Button4 variant="secondary" onClick={() => setIsConfirmingDelete(false)}>Cancel</Button4>
                </div>
              </div>
            ) : (
              <Button4 variant="danger" onClick={() => setIsConfirmingDelete(true)}>Delete Goal</Button4>
            )}
          </div>
        </aside>
      </div>
    </main>
  )
}

const GoalDetailsPage4 = withGoalsProvider(GoalDetailsPage4Base)
export default GoalDetailsPage4
