// Ye custom hook GoalsContext4 se data read karne ke liye hai — agar Provider missing ho toh clear error throw karega
import { useContext } from 'react'
import { GoalsContext4 } from '../context/goalsContextValue4'

export function useGoals4() {
  const context = useContext(GoalsContext4)
  if (!context) throw new Error('useGoals4 must be used within a GoalsProvider4')
  return context
}
