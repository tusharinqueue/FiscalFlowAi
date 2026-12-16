import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { DEFAULT_USER_PROFILE } from '../constants/user'
import { fetchSingleton, saveSingleton } from '../services/jsonServerSync'
import { AuthContext } from './authContextDef'

export function AuthProvider({ children }) {
  // Backed by existing 'm1-user' key and synced with json-server /profile when online
  const [user, setUser] = useLocalStorage('m1-user', null)
  const userRef = useRef(user)
  userRef.current = user

  useEffect(() => {
    let active = true
    fetchSingleton('profile').then((serverProfile) => {
      if (!active || !serverProfile) return
      const hasServerUser = Object.keys(serverProfile).length > 0 && serverProfile.name
      if (hasServerUser && userRef.current) {
        setUser((prev) => ({ ...DEFAULT_USER_PROFILE, ...(prev || {}), ...serverProfile }))
      } else if (!hasServerUser && userRef.current) {
        saveSingleton('profile', userRef.current)
      }
    })
    return () => {
      active = false
    }
  }, [setUser])

  const login = useCallback((userData) => {
    const nextUser = {
      ...DEFAULT_USER_PROFILE,
      ...(userRef.current || {}),
      ...userData,
    }
    setUser(nextUser)
    saveSingleton('profile', nextUser)
  }, [setUser])

  const logout = useCallback(() => {
    setUser(null)
    try {
      window.localStorage.removeItem('m1-user')
    } catch {
      // ignore
    }
  }, [setUser])

  const updateProfile = useCallback((updatedFields) => {
    const base = userRef.current ? { ...userRef.current } : { ...DEFAULT_USER_PROFILE }
    const nextUser = {
      ...base,
      ...updatedFields,
    }
    setUser(nextUser)
    saveSingleton('profile', nextUser)
  }, [setUser])

  const value = useMemo(
    () => ({ user, login, logout, updateProfile }),
    [user, login, logout, updateProfile],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
