// Memoized semantic GoalCard component rendered inside the Goals grid
import React, { memo } from 'react'
import { Link } from 'react-router-dom'

const GoalCard4 = memo(function GoalCard4({ goal, formatMoney }) {
  const percent = Math.min((Number(goal.current) / Number(goal.target)) * 100, 100)
  const isCompleted = percent >= 100
  const timeDisplay = goal.timeframeValue
    ? `In ${goal.timeframeValue} ${goal.timeframeUnit}`
    : goal.deadline
      ? `By ${goal.deadline}`
      : 'No timeframe'

  return (
    <article className="goal-card-article">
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
