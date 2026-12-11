// Ye reusable Button component hai jisme alag-alag variants (primary, secondary, danger, outline, preset) aur loading spinner milta hai
// React.memo lagaya hai taaki jab props change na hon toh button faltu re-render na ho
import React, { memo } from 'react'

const Button4 = memo(function Button4({
  type = 'button',
  variant = 'primary',
  onClick,
  disabled = false,
  isLoading = false,
  children,
  icon = null,
  className = '',
  title = ''
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      // Loading ke time bhi button disable rakhte hain taaki user double-submit na kar sake
      disabled={disabled || isLoading}
      title={title}
      className={`m4-btn m4-btn-${variant} ${className} ${isLoading ? 'is-loading' : ''}`}
    >
      {isLoading ? (
        <span className="m4-btn-spinner-wrap"><span className="m4-spinner" aria-hidden="true"></span><span>Loading...</span></span>
      ) : (
        <>{icon && <span className="m4-btn-icon" aria-hidden="true">{icon}</span>}<span>{children}</span></>
      )}
    </button>
  )
})

export default Button4
