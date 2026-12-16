// ============================================================================
// ThemeContext.jsx – Global Dark / Light Theme & Wallpaper Context (Member 3)
// ============================================================================
/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'

export const DEFAULT_WALLPAPER =
  'https://cdn.21st.dev/assets/mirror/ea/ea9270b3b7246283219ac52fa77a1213e9d1efb285d76348d3620609ba6cefa7.jpg'

export const WALLPAPER_PRESETS = [
  {
    id: 'studio',
    label: 'Warm Studio',
    value: DEFAULT_WALLPAPER,
  },
  {
    id: 'espresso-silk',
    label: 'Espresso Silk',
    value:
      'gradient:radial-gradient(circle at 20% 25%, #6b4c3b 0%, #3c2a21 48%, #1e1410 100%)',
  },
  {
    id: 'linen-glow',
    label: 'Warm Linen',
    value:
      'gradient:radial-gradient(circle at 75% 20%, #f5e6d3 0%, #d4b89c 52%, #9e7e63 100%)',
  },
  {
    id: 'sage-mist',
    label: 'Sage Mist',
    value:
      'gradient:radial-gradient(circle at 25% 30%, #3a7567 0%, #1c443b 52%, #0e241f 100%)',
  },
  {
    id: 'terracotta-dusk',
    label: 'Terracotta Dusk',
    value:
      'gradient:radial-gradient(circle at 70% 25%, #b5654b 0%, #6d3b2e 52%, #2d1b18 100%)',
  },
]

const WALLPAPER_STORAGE_KEY = 'fiscalflow-wallpaper'

// 1. Create the Context object
export const ThemeContext = createContext()

// 2. ThemeProvider: Wraps the application to provide theme + wallpaper state & controls
export function ThemeProvider({ children }) {
  // Initialize theme from localStorage, defaulting to 'dark'
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme') || localStorage.getItem('m1-theme')
    return saved === 'light' ? 'light' : 'dark'
  })

  // Initialize wallpaper from localStorage, defaulting to studio backdrop
  const [wallpaper, setWallpaperState] = useState(() => {
    try {
      return localStorage.getItem(WALLPAPER_STORAGE_KEY) || DEFAULT_WALLPAPER
    } catch {
      return DEFAULT_WALLPAPER
    }
  })

  // Whenever the theme changes, update localStorage and DOM attributes
  useEffect(() => {
    localStorage.setItem('theme', theme)
    localStorage.setItem('m1-theme', theme)
    document.documentElement.setAttribute('data-theme', theme)
    document.body.setAttribute('data-theme', theme)
    document.documentElement.style.colorScheme = theme
  }, [theme])

  const setWallpaper = useCallback((nextValue) => {
    const clean = typeof nextValue === 'string' && nextValue.trim() ? nextValue.trim() : DEFAULT_WALLPAPER
    setWallpaperState(clean)
    try {
      localStorage.setItem(WALLPAPER_STORAGE_KEY, clean)
      return true
    } catch {
      return false
    }
  }, [])

  const resetWallpaper = useCallback(() => {
    setWallpaperState(DEFAULT_WALLPAPER)
    try {
      localStorage.removeItem(WALLPAPER_STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }, [])

  // Helper function to toggle between 'dark' and 'light'
  const toggleTheme = useCallback(() => {
    setTheme((prevTheme) => (prevTheme === 'dark' ? 'light' : 'dark'))
  }, [])

  const isDark = theme === 'dark'

  const value = useMemo(
    () => ({
      theme,
      isDark,
      toggleTheme,
      setTheme,
      wallpaper,
      setWallpaper,
      resetWallpaper,
    }),
    [theme, isDark, toggleTheme, wallpaper, setWallpaper, resetWallpaper],
  )

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

// 3. Custom Hook: The clean way for any component to consume the theme & wallpaper
export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export default ThemeContext
