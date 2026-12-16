// Ye memoized GoalCard component hai jo dashboard grid mein ek single goal card aur uska progress bar dikhata hai
import React, { memo } from 'react'
import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { GoalIcon } from '../../components/ui/category-icon'

// Ye memoized component isliye use kiya hai taaki dashboard grid mein ek goal card aur uska progress bar bina unnecessary re-render ke dikhe
const GoalCard4 = memo(function GoalCard4({ goal, formatMoney }) {
  // Target 0 hone par NaN se bachne ke liye target > 0 check aur 100% cap lagaya hai
  const target = Number(goal.target) || 0
  const percent = target > 0 ? Math.min(((Number(goal.current) || 0) / target) * 100, 100) : 0
  // Agar timeframeValue di hai toh wo dikhao, warna deadline date show karo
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
