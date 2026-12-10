// Context Provider managing global Member 4 financial goals state with memoized actions
import React, { useContext, useCallback, useMemo } from 'react'
import { useLocalStorage4 } from '../hooks/useLocalStorage4'
import { GoalsContext4 } from './goalsContextValue4'

const getFutureDate = (days) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

const INITIAL_GOALS = [
  { id: 1, title: 'Emergency Fund', icon: '🏦', current: 5000, target: 5000, timeframeValue: '2', timeframeUnit: 'years', deadline: getFutureDate(365), history: [] },
  { id: 2, title: 'Summer Vacation', icon: '✈️', current: 800, target: 2000, timeframeValue: '6', timeframeUnit: 'months', deadline: getFutureDate(5), history: [] },
  { id: 3, title: 'New Car Downpayment', icon: '🚗', current: 5000, target: 15000, timeframeValue: '3', timeframeUnit: 'years', deadline: getFutureDate(700), history: [] }
]

export function GoalsProvider4({ children }) {
  const existing = useContext(GoalsContext4)
  return existing ? <>{children}</> : <GoalsProvider4Internal>{children}</GoalsProvider4Internal>
}

function GoalsProvider4Internal({ children }) {
  const [goals, setGoals] = useLocalStorage4('m4-goals', INITIAL_GOALS)

  const totalSaved = useMemo(
    () => goals.reduce((acc, g) => acc + Number(g.current || 0), 0),
    [goals]
  )

  const totalTarget = useMemo(
    () => goals.reduce((acc, g) => acc + Number(g.target || 0), 0),
    [goals]
  )

  const goalsCompleted = useMemo(
    () => goals.filter((g) => Number(g.current) >= Number(g.target)).length,
    [goals]
  )

  const addGoal = useCallback((goalData) => {
    const newGoal = {
      id: Date.now(),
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
    return newGoal
  }, [setGoals])

  const updateGoal = useCallback((id, updatedFields) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...updatedFields } : g)))
  }, [setGoals])

  const deleteGoal = useCallback((id) => {
    setGoals((prev) => prev.filter((g) => g.id !== id))
  }, [setGoals])

  const depositToGoal = useCallback((id, amount, note = 'Deposit') => {
    const numAmount = Number(amount)
    if (!numAmount || numAmount <= 0) return
    setGoals((prev) =>
      prev.map((g) => (g.id === id ? {
        ...g,
        current: Number(g.current) + numAmount,
        history: [{ date: new Date().toLocaleDateString(), amount: numAmount, note }, ...(g.history || [])]
      } : g))
    )
  }, [setGoals])

  const getGoalById = useCallback((id) => goals.find((g) => g.id === Number(id)), [goals])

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
