import React from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import '../styles/theme.css'

export default function ThemeToggle({ theme: propTheme, onToggle: propOnToggle }) {
  const context = useTheme()
  const currentTheme = propTheme || context.theme
  const handleToggle = propOnToggle || context.toggleTheme
  const isDark = currentTheme === 'dark'

  return (
    <button
      id="m3-theme-toggle"
      className="m1-theme-toggle"
      onClick={handleToggle}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <span className="m1-theme-toggle__track">
        <span className="m1-theme-toggle__icon m1-theme-toggle__icon--sun" aria-hidden="true">
          <Sun size={12} />
        </span>
        <span className="m1-theme-toggle__icon m1-theme-toggle__icon--moon" aria-hidden="true">
          <Moon size={12} />
        </span>
        <span
          className={`m1-theme-toggle__thumb ${
            isDark ? 'm1-theme-toggle__thumb--dark' : 'm1-theme-toggle__thumb--light'
          }`}
        />
      </span>
    </button>
  )
}
