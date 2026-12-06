import { useId } from 'react'

/**
 * Reusable FiscalFlow AI "F" monogram badge matching public/favicon.svg.
 */
export default function FiscalFlowLogo({ size = 36, className = '' }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const bgId = `ff-logo-bg-${uid}`
  const glowId = `ff-logo-glow-${uid}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2e8b76" />
          <stop offset="52%" stopColor="#14594a" />
          <stop offset="100%" stopColor="#083c32" />
        </linearGradient>
        <radialGradient id={glowId} cx="22%" cy="15%" r="65%">
          <stop offset="0%" stopColor="#75dac0" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#75dac0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${bgId})`} />
      <rect x="2" y="2" width="60" height="60" rx="18" fill={`url(#${glowId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="17.25"
        stroke="#fffaf5"
        strokeOpacity="0.38"
        strokeWidth="1.5"
      />
      <path d="M21 16.5H46L42.5 24.5H30V30.5H41L37.8 38H30V48H21V16.5Z" fill="#fffaf5" />
      <circle cx="42" cy="44" r="3.8" fill="#75dac0" />
    </svg>
  )
}

