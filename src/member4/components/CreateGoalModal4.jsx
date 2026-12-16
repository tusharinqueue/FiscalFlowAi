// Ye lazy-loaded modal component naya financial goal create karne ke liye hai
// Isme useRef auto-focus, Escape key se close, backdrop click aur live monthly SIP preview hai
import React, { useEffect, useMemo, useRef } from 'react'
import InputField4 from './InputField4'
import SelectField4 from './SelectField4'
import Button4 from './Button4'
import { INVESTMENT_TIERS, calculateMonthlySip } from '../utils/investmentMath4'

const ICON_OPTIONS = [
  { value: 'target', label: 'Target / Milestone' },
  { value: 'bank', label: 'Emergency / Bank Fund' },
  { value: 'travel', label: 'Vacation / Travel' },
  { value: 'car', label: 'Vehicle / Downpayment' },
  { value: 'home', label: 'Real Estate / Home' },
  { value: 'tech', label: 'Electronics / Tech' }
]

const UNIT_OPTIONS = [
  { value: 'years', label: 'Years' },
  { value: 'months', label: 'Months' }
]

// Ye modal component user se naya goal form input lene aur live monthly investment preview dikhane ke liye use kiya hai
export default function CreateGoalModal4({
  newGoal,
  touched,
  formErrors,
  isSubmitting,
  formatMoney,
  onFieldChange,
  onBlur,
  onSubmit,
  onClose
}) {
  const titleInputRef = useRef(null)

  // Modal khulte hi Goal Title input par focus karte hain aur Escape dabane par modal band hota hai
  useEffect(() => {
    titleInputRef.current?.focus()
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Jab user target aur time horizon type kare, tab live calculate ho jata hai ki FD/MF/Stocks mein kitna monthly invest karna hoga
  const previewCards = useMemo(() => {
    if (!newGoal.target || !newGoal.timeframeValue) return null
    const months = newGoal.timeframeUnit === 'years'
      ? Number(newGoal.timeframeValue) * 12
      : Number(newGoal.timeframeValue)
    if (months <= 0) return null

    const fvTarget = Number(newGoal.target)
    return INVESTMENT_TIERS.map((tier) => ({
      name: tier.name,
      monthly: calculateMonthlySip(0, fvTarget, tier.rate, months)
    }))
  }, [newGoal.target, newGoal.timeframeValue, newGoal.timeframeUnit])

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="m4-create-goal-title"
      onClick={(e) => {
        // Sirf bahar overlay par click karne par band ho, modal card ke andar click karne par nahi
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal-content">
        <h2 id="m4-create-goal-title" style={{ marginBottom: '6px' }}>Create New Goal</h2>
        <p style={{ color: 'var(--gd-muted)', fontSize: '13px', marginBottom: '20px' }}>
          Set your target amount, timeline, and monthly savings plan.
        </p>

        <form onSubmit={onSubmit} noValidate>
          <InputField4
            ref={titleInputRef}
            name="title"
            label="Goal Title"
            placeholder="e.g. Dream House Downpayment"
            value={newGoal.title}
            onChange={(e) => onFieldChange('title', e.target.value)}
            onBlur={() => onBlur('title')}
            error={formErrors.title}
            touched={touched.title}
            required
          />
          <SelectField4
            name="icon"
            label="Goal Icon / Category"
            value={newGoal.icon}
            onChange={(e) => onFieldChange('icon', e.target.value)}
            options={ICON_OPTIONS}
          />
          <InputField4
            name="target"
            type="number"
            label="Target Amount ($)"
            placeholder="e.g. 10000"
            prefix="$"
            min="50"
            value={newGoal.target}
            onChange={(e) => onFieldChange('target', e.target.value)}
            onBlur={() => onBlur('target')}
            error={formErrors.target}
            touched={touched.target}
            required
            helperText="Minimum target savings is $50"
          />
          <div className="timeframe-grid">
            <InputField4
              name="timeframeValue"
              type="number"
              label="Time Horizon"
              placeholder="e.g. 3"
              min="1"
              value={newGoal.timeframeValue}
              onChange={(e) => onFieldChange('timeframeValue', e.target.value)}
              onBlur={() => onBlur('timeframeValue')}
              error={formErrors.timeframeValue}
              touched={touched.timeframeValue}
              required
            />
            <SelectField4
              name="timeframeUnit"
              label="Duration Unit"
              value={newGoal.timeframeUnit}
              onChange={(e) => onFieldChange('timeframeUnit', e.target.value)}
              options={UNIT_OPTIONS}
            />
          </div>
          <InputField4
            name="deadline"
            type="date"
            label="Target Deadline (Optional)"
            value={newGoal.deadline}
            onChange={(e) => onFieldChange('deadline', e.target.value)}
            onBlur={() => onBlur('deadline')}
            error={formErrors.deadline}
            touched={touched.deadline}
            helperText="Future date when this goal should be achieved"
          />

          {previewCards && (
            <div className="preview-investments">
              <h4 style={{ marginBottom: '10px', color: 'var(--gd-muted)', fontSize: '13px', textTransform: 'uppercase' }}>
                To reach {formatMoney(Number(newGoal.target))} in {newGoal.timeframeValue} {newGoal.timeframeUnit}, invest monthly:
              </h4>
              <div className="preview-grid">
                {previewCards.map((card) => (
                  <div key={card.name} className="preview-card">
                    <div className="preview-title">{card.name}</div>
                    <div className="preview-value">{formatMoney(card.monthly.toFixed(0))}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="modal-actions" style={{ marginTop: '20px' }}>
            <Button4 variant="secondary" onClick={onClose}>Cancel</Button4>
            <Button4 variant="primary" type="submit" isLoading={isSubmitting}>Save Goal</Button4>
          </div>
        </form>
      </div>
    </div>
  )
}
