// Ye reusable Select dropdown component hai category icon aur duration unit (Years/Months) select karne ke liye
import React, { memo } from 'react'

const SelectField4 = memo(function SelectField4({
  id, name, label, value, onChange, onBlur, options = [],
  error, touched, required = false, disabled = false, helperText = ''
}) {
  const selectId = id || `select-${name}`
  const showError = Boolean(touched && error)

  return (
    <div className={`m4-form-group ${showError ? 'has-error' : ''}`}>
      {label && <label htmlFor={selectId} className="m4-form-label">{label} {required && <span className="m4-required-star">*</span>}</label>}
      {/* Passed options array [{ value, label }] se dynamically dropdown items render hote hain */}
      <select
        id={selectId}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        disabled={disabled}
        aria-invalid={showError}
        className={`m4-form-select ${showError ? 'input-invalid' : ''}`}
      >
        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
      </select>
      {showError && <div id={`${selectId}-error`} className="m4-field-error" role="alert"><span className="error-dot">●</span> {error}</div>}
      {!showError && helperText && <div className="m4-field-helper">{helperText}</div>}
    </div>
  )
})

export default SelectField4
