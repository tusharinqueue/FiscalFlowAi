// Ye custom hook React state ko browser ke localStorage ke saath sync rakhta hai taaki refresh par data na ude
import { useState, useEffect, useCallback } from 'react'

export function useLocalStorage4(key, initial) {
  // Pehli baar mount hone par hi localStorage se JSON parse karke initial state set karte hain
  const [value, setValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key)
      return item !== null ? JSON.parse(item) : initial
    } catch {
      return initial
    }
  })

  // Functional update (prev => next) aur direct value dono support karta hai, aur turant localStorage mein save karta hai
  const setStoredValue = useCallback((action) => {
    setValue((prev) => {
      const next = typeof action === 'function' ? action(prev) : action
      try { window.localStorage.setItem(key, JSON.stringify(next)) } catch {}
      return next
    })
  }, [key])

  // Safety sync: agar key ya value change ho toh localStorage updated rahe
  useEffect(() => {
    try { window.localStorage.setItem(key, JSON.stringify(value)) } catch {}
  }, [key, value])

  return [value, setStoredValue]
}
