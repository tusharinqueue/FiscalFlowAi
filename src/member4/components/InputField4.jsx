// Ye reusable InputField component hai jo label, currency prefix ($), validation error aur React 19 ref forwarding handle karta hai
import React, { memo } from 'react'

const InputField4 = memo(function InputField4({
  id, name, label, type = 'text', value, onChange, onBlur, error, touched,
  placeholder = '', helperText = '', required = false, min, max, step,
  disabled = false, autoFocus = false, prefix = null, ref
}) {
  const inputId = id || `field-${name}`
  // Error tabhi dikhate hain jab user ne field ko touch/blur kiya ho ya submit par touched true set hua ho
  const showError = Boolean(touched && error)

  return (
    <div className={`m4-form-group ${showError ? 'has-error' : ''}`}>
      {label && <label htmlFor={inputId} className="m4-form-label">{label} {required && <span className="m4-required-star">*</span>}</label>}
      <div className={`m4-input-wrapper ${prefix ? 'has-prefix' : ''}`}>
        {prefix && <span className="m4-input-prefix">{prefix}</span>}
        {/* Parent components useRef ke through is input ko directly focus kar sakte hain */}
        <input
          ref={ref}
          id={inputId} name={name} type={type} value={value} onChange={onChange} onBlur={onBlur}
          placeholder={placeholder} required={required} min={min} max={max} step={step}
          disabled={disabled} autoFocus={autoFocus} aria-invalid={showError}
          aria-describedby={showError ? `${inputId}-error` : undefined}
          className={`m4-form-input ${showError ? 'input-invalid' : ''}`}
        />
      </div>
      {showError && <div id={`${inputId}-error`} className="m4-field-error" role="alert"><span className="error-dot">●</span> {error}</div>}
      {!showError && helperText && <div className="m4-field-helper">{helperText}</div>}
    </div>
  )
})

export default InputField4
