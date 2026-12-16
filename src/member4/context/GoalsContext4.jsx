// Ye main Context Provider hai jo poore Member 4 module ke goals state aur actions handle karta hai
import React, { useContext, useCallback, useMemo, useEffect, useRef } from 'react'
import { useLocalStorage4 } from '../hooks/useLocalStorage4'
import { GoalsContext4 } from './goalsContextValue4'
import {
  createCollectionItem,
  deleteCollectionItem,
  syncCollectionOnMount,
  updateCollectionItem,
} from '../../shared/services/jsonServerSync'

// Aaj ki date se 'days' aage ki YYYY-MM-DD date nikalne ka helper (demo goals ke liye)
const getFutureDate = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

// Jab user pehli baar aaye aur localStorage khali ho, tab ye 3 sample goals dikhenge
const INITIAL_GOALS = [
  { id: 1, title: 'Emergency Fund', icon: '🏦', current: 5000, target: 5000, timeframeValue: '2', timeframeUnit: 'years', deadline: getFutureDate(365), history: [] },
  { id: 2, title: 'Summer Vacation', icon: '✈️', current: 800, target: 2000, timeframeValue: '6', timeframeUnit: 'months', deadline: getFutureDate(5), history: [] },
  { id: 3, title: 'New Car Downpayment', icon: '🚗', current: 5000, target: 15000, timeframeValue: '3', timeframeUnit: 'years', deadline: getFutureDate(700), history: [] }
]

// Agar parent mein pehle se GoalsProvider4 laga hai (jaise App.jsx mein), toh dubara wrap nahi karega
export function GoalsProvider4({ children }) {
  const existing = useContext(GoalsContext4)
  return existing ? <>{children}</> : <GoalsProvider4Internal>{children}</GoalsProvider4Internal>
}

// Ye internal provider isliye alag banaya hai taaki agar parent mein provider pehle se ho toh hooks/localStorage dubara initialize na hon
function GoalsProvider4Internal({ children }) {
  // Goals array ko localStorage ke 'm4-goals' key aur json-server /goals ke saath sync rakhte hain
  const [goals, setGoals] = useLocalStorage4('m4-goals', INITIAL_GOALS)
  const initialLocalGoalsRef = useRef(goals)
  const goalsRef = useRef(goals)
  goalsRef.current = goals

  // Mount par json-server (http://localhost:3001/goals) se latest goals sync karna
  useEffect(() => {
    syncCollectionOnMount(
      'goals',
      initialLocalGoalsRef.current,
      setGoals,
      'm4-goals',
      'm4-goals-updated',
    )
    const onExternalUpdate = (event) => {
      if (Array.isArray(event?.detail)) setGoals(event.detail)
    }
    window.addEventListener('m4-goals-updated', onExternalUpdate)
    return () => window.removeEventListener('m4-goals-updated', onExternalUpdate)
  }, [setGoals])

  // Sabhi goals mein ab tak jitna paisa save hua hai uska total (useMemo taaki har render pe recalculate na ho)
  const totalSaved = useMemo(
    () => goals.reduce((acc, g) => acc + Number(g.current || 0), 0),
    [goals]
  )

  // Sabhi goals ka combined target amount
  const totalTarget = useMemo(
    () => goals.reduce((acc, g) => acc + Number(g.target || 0), 0),
    [goals]
  )

  // Kitne goals 100% ya usse zyada complete ho chuke hain
  const goalsCompleted = useMemo(
    () => goals.filter((g) => Number(g.current) >= Number(g.target)).length,
    [goals]
  )

  // Naya goal banane ka function — timestamp ko temp id banakar server id ke saath sync karte hain
  const addGoal = useCallback((goalData) => {
    const tempId = Date.now()
    const newGoal = {
      id: tempId,
      title: goalData.title.trim(),
      icon: goalData.icon || '🎯',
      current: 0,
      target: Number(goalData.target),
      timeframeValue: goalData.timeframeValue,
      timeframeUnit: goalData.timeframeUnit || 'years',
      deadline: goalData.deadline || '',
      history: []
    }
    setGoals((prev) => [...prev, newGoal])
    createCollectionItem('goals', tempId, newGoal, (clientId, serverId) => {
      setGoals((prev) => prev.map((g) => (String(g.id) === String(clientId) ? { ...g, id: serverId } : g)))
    })
    return newGoal
  }, [setGoals])

  // Kisi existing goal ke specific fields update karne ke liye
  const updateGoal = useCallback((id, updatedFields) => {
    setGoals((prev) => prev.map((g) => (String(g.id) === String(id) ? { ...g, ...updatedFields } : g)))
    updateCollectionItem('goals', id, updatedFields)
  }, [setGoals])

  // Goal ko list se permanently hatane ke liye
  const deleteGoal = useCallback((id) => {
    setGoals((prev) => prev.filter((g) => String(g.id) !== String(id)))
    deleteCollectionItem('goals', id)
  }, [setGoals])

  // Goal mein paise deposit karna aur latest entry ko history ke sabse upar add karna
  const depositToGoal = useCallback((id, amount, note = 'Deposit') => {
    const numAmount = Number(amount)
    if (!numAmount || numAmount <= 0) return

    const targetGoal = goalsRef.current.find((g) => String(g.id) === String(id))
    const nextCurrent = (Number(targetGoal?.current) || 0) + numAmount
    const nextHistory = [{ date: new Date().toLocaleDateString(), amount: numAmount, note }, ...(targetGoal?.history || [])]

    setGoals((prev) =>
      prev.map((g) => (String(g.id) === String(id) ? {
        ...g,
        current: Number(g.current) + numAmount,
        history: [{ date: new Date().toLocaleDateString(), amount: numAmount, note }, ...(g.history || [])]
      } : g))
    )

    if (targetGoal) {
      updateCollectionItem('goals', id, { current: nextCurrent, history: nextHistory })
    }
  }, [setGoals])

  // String/Number dono id format (localStorage ya json-server) ke saath matching goal dhundhna
  const getGoalById = useCallback((id) => goals.find((g) => String(g.id) === String(id)), [goals])

  // Context value ko memoize kiya hai taaki consumer components bina wajah re-render na hon
  const value = useMemo(() => ({
    goals,
    setGoals,
    totalSaved,
    totalTarget,
    goalsCompleted,
    addGoal,
    updateGoal,
    deleteGoal,
    depositToGoal,
    getGoalById
  }), [goals, setGoals, totalSaved, totalTarget, goalsCompleted, addGoal, updateGoal, deleteGoal, depositToGoal, getGoalById])

  return <GoalsContext4.Provider value={value}>{children}</GoalsContext4.Provider>
}
