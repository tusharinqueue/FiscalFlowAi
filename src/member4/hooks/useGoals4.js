// Custom hook to consume Member 4 GoalsContext4 safely
import { useContext } from 'react'
import { GoalsContext4 } from '../context/goalsContextValue4'

export function useGoals4() {
  const context = useContext(GoalsContext4)
  if (!context) throw new Error('useGoals4 must be used within a GoalsProvider4')
  return context
}
