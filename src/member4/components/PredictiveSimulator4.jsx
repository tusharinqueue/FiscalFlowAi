// Ye lazy-loaded "What-If" Savings Simulator component hai
// User slider move karke dekh sakta hai ki monthly saving badhane/ghatane se goal kab complete hoga
import React, { memo } from 'react'
import { Lightbulb } from 'lucide-react'

// Ye component What-If slider aur AI forecast stats dikhane ke liye use kiya hai (memoized taaki baaki page changes par re-render na ho)
const PredictiveSimulator4 = memo(function PredictiveSimulator4({
  goal,
  simRate,
  onSimRateChange,
  completionDateText,
  monthsNeeded,
  dailyRate,
  weeklyRate,
  paceStatus,
  paceMessage,
  formatMoney
}) {
  return (
    <section className="simulator-card" aria-labelledby="m4-simulator-heading">
      <div className="simulator-header">
        <div>
          <h3 id="m4-simulator-heading">FiscalFlow AI Predictive Simulator</h3>
          <p style={{ color: 'var(--gd-muted)', fontSize: '13px', marginTop: '4px' }}>
            Adjust monthly savings pace to forecast completion dates and timeline pacing.
          </p>
        </div>
        <span className="ai-tag">AI FORECAST</span>
      </div>
      <div className="simulator-slider-box">
        <div className="slider-label-row">
          <label htmlFor="m4-sim-slider">What if I save each month:</label>
          <span className="slider-amt">{formatMoney(simRate)} / mo</span>
        </div>
        {/* Slider change hote hi parent GoalDetailsPage4 mein simForecast dubara compute hota hai */}
        <input
          id="m4-sim-slider"
          type="range"
          min="50"
          max={Math.max(2500, Number(goal.target) || 0)}
          step="50"
          value={simRate}
          onChange={(e) => onSimRateChange(Number(e.target.value))}
          className="sim-slider"
        />
        <div style={{ fontSize: '13px', color: 'var(--gd-muted)', marginTop: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Lightbulb size={14} aria-hidden="true" />
          <span>Breaks down to approx <strong>{formatMoney(dailyRate)}/day</strong> (or <strong>{formatMoney(weeklyRate)}/week</strong>)</span>
        </div>
      </div>
      <div className="sim-stats-grid">
        <div className="sim-stat">
          <div className="sim-stat-lbl">Projected Completion</div>
          <div className="sim-stat-val highlight">{completionDateText}</div>
        </div>
        <div className="sim-stat">
          <div className="sim-stat-lbl">Time Needed</div>
          <div className="sim-stat-val">{monthsNeeded} {monthsNeeded === 1 ? 'month' : 'months'}</div>
        </div>
        <div className="sim-stat">
          <div className="sim-stat-lbl">Daily Target</div>
          <div className="sim-stat-val">{formatMoney(dailyRate)} / day</div>
        </div>
      </div>
      {/* paceStatus ke hisab se banner color aur message change hota hai: ahead (green), behind (red), ontrack (purple) */}
      <div className={`sim-insight-banner ${paceStatus}`}>{paceMessage}</div>
    </section>
  )
})

export default PredictiveSimulator4
