// Ye memoized GoalCard component hai jo dashboard grid mein ek single goal card aur uska progress bar dikhata hai
import React, { memo } from 'react'
import { Link } from 'react-router-dom'

// Ye memoized component isliye use kiya hai taaki dashboard grid mein ek goal card aur uska progress bar bina unnecessary re-render ke dikhe
const GoalCard4 = memo(function GoalCard4({ goal, formatMoney }) {
  // Target 0 hone par NaN se bachne ke liye target > 0 check aur 100% cap lagaya hai
  const target = Number(goal.target) || 0
  const percent = target > 0 ? Math.min(((Number(goal.current) || 0) / target) * 100, 100) : 0
  const isCompleted = percent >= 100
  // Agar timeframeValue di hai toh wo dikhao, warna deadline date show karo
  const timeDisplay = goal.timeframeValue
    ? `In ${goal.timeframeValue} ${goal.timeframeUnit}`
    : goal.deadline
      ? `By ${goal.deadline}`
      : 'No timeframe'

  return (
    <article className="goal-card-article">
      {/* Click karne par dynamic route /goals/:id par detail page khulta hai */}
      <Link to={`/goals/${goal.id}`} className="goal-card">
        <div className="goal-card-header">
          <h3 className="goal-title">{goal.title}</h3>
          <span className="goal-icon" aria-hidden="true">{goal.icon}</span>
        </div>
        <div className="goal-progress-text">
          <span>{formatMoney(goal.current)}</span>
          <span>{formatMoney(goal.target)}</span>
        </div>
        <div
          className="goal-progress-bar-bg"
          role="progressbar"
          aria-valuenow={Math.round(percent)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          {/* Goal complete hone par progress bar green se blue ho jata hai */}
          <div
            className="goal-progress-bar-fill"
            style={{ width: `${percent}%`, background: isCompleted ? '#3b82f6' : '#34d399' }}
          />
        </div>
        <div className="goal-deadline">📅 {timeDisplay}</div>
      </Link>
    </article>
  )
})

export default GoalCard4
