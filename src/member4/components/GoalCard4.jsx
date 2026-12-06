// Ye memoized GoalCard component hai jo dashboard grid mein ek single goal card aur uska progress bar dikhata hai
import React, { memo } from 'react'
import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { GoalIcon } from '../../components/ui/category-icon'

const GoalCard4 = memo(function GoalCard4({ goal, formatMoney }) {
  const percent = Math.min((Number(goal.current) / Number(goal.target)) * 100, 100)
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
          <span className="goal-icon" style={{ display: 'inline-grid', placeItems: 'center' }} aria-hidden="true">
            <GoalIcon icon={goal.icon} size={20} />
          </span>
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
            style={{ width: `${percent}%` }}
          />
        </div>
        <div className="goal-deadline">
          <Calendar size={13} aria-hidden="true" />
          <span>{timeDisplay}</span>
        </div>
      </Link>
    </article>
  )
})

export default GoalCard4
