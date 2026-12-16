// ============================================================================
// SplitwiseContext.jsx – Context API for Group Expenses & Settlements
// ============================================================================
//
// 🎓 HOW TO EXPLAIN TO PROFESSOR (Member 3):
// 1. WHAT PROBLEM DOES THIS SOLVE?
//    "Previously, Splitwise state had to be passed down through props ('prop drilling')
//     from Splitwise.jsx to GroupDetail.jsx and MeTab.jsx.
//     By implementing SplitwiseContext, we centralize all group and expense data
//     into a single Context Provider. Any component in the Splitwise module can
//     now directly access or mutate groups without passing props!"
//
// 2. THE THREE PARTS OF CONTEXT API USED HERE:
//    a) createContext()      -> Creates the empty SplitwiseContext container.
//    b) SplitwiseProvider    -> Manages groups (backed by useLocalStorage) and provides
//                               action methods (createGroup, deleteGroup, addExpense, etc.)
//    c) useSplitwise()       -> Custom hook using useContext(SplitwiseContext) for easy consumption.
// ============================================================================

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'

// 1. Create the Context object
export const SplitwiseContext = createContext(null)

// 2. SplitwiseProvider: Wraps Splitwise components to provide shared state & actions
export function SplitwiseProvider({ children }) {
  // Central persistent state for all groups
  const [groups, setGroups] = useLocalStorage('m3-groups', [])

  // Currently opened group for detailed view (null = show groups list)
  const [openGroupId, setOpenGroupId] = useState(null)

  // Find the currently opened group object from state
  const openGroup = useMemo(
    () => groups.find(g => g.id === openGroupId) || null,
    [groups, openGroupId],
  )

  // Action: Create a new group
  const createGroup = useCallback((name) => {
    const trimmed = name.trim()
    if (!trimmed) return false

    const newGroup = {
      id: Date.now(),
      name: trimmed,
      members: [],
      expenses: []
    }

    setGroups(prev => [...prev, newGroup])
    return true
  }, [setGroups])

  // Action: Delete a group by ID
  const deleteGroup = useCallback((id) => {
    setGroups(prev => prev.filter(g => g.id !== id))
    setOpenGroupId(prevId => (prevId === id ? null : prevId))
  }, [setGroups])

  // Action: Update a group object
  const updateGroup = useCallback((updatedGroup) => {
    setGroups(prev => prev.map(g => g.id === updatedGroup.id ? updatedGroup : g))
  }, [setGroups])

  // Action: Add a member to a specific group
  const addMember = useCallback((groupId, memberName) => {
    const trimmed = memberName.trim()
    if (!trimmed) return false

    setGroups(prev => prev.map(group => {
      if (group.id !== groupId) return group
      if (group.members.includes(trimmed)) return group
      return {
        ...group,
        members: [...group.members, trimmed]
      }
    }))
    return true
  }, [setGroups])

  // Action: Remove a member and clean up their expenses
  const removeMember = useCallback((groupId, memberName) => {
    setGroups(prev => prev.map(group => {
      if (group.id !== groupId) return group
      return {
        ...group,
        members: group.members.filter(m => m !== memberName),
        expenses: group.expenses.filter(e => e.paidBy !== memberName)
      }
    }))
  }, [setGroups])

  // Action: Add a standard or itemized bill expense to a group
  const addExpense = useCallback((groupId, expenseData) => {
    const newExpense = {
      id: Date.now(),
      title: expenseData.title.trim(),
      amount: parseFloat(expenseData.amount),
      paidBy: expenseData.paidBy,
      splitAmong: expenseData.splitAmong,
      date: new Date().toLocaleDateString('en-IN'),
      ...(expenseData.expenseType ? { expenseType: expenseData.expenseType } : {}),
      ...(Array.isArray(expenseData.items) ? { items: expenseData.items } : {}),
      ...(expenseData.memberShares ? { memberShares: expenseData.memberShares } : {}),
    }

    setGroups(prev => prev.map(group => {
      if (group.id !== groupId) return group
      return {
        ...group,
        expenses: [newExpense, ...group.expenses]
      }
    }))
    return true
  }, [setGroups])

  // Action: Delete an expense from a group
  const deleteExpense = useCallback((groupId, expenseId) => {
    setGroups(prev => prev.map(group => {
      if (group.id !== groupId) return group
      return {
        ...group,
        expenses: group.expenses.filter(e => e.id !== expenseId)
      }
    }))
  }, [setGroups])

  // Context value bundle provided to all consumers
  const value = useMemo(() => ({
    groups,
    openGroup,
    openGroupId,
    setOpenGroupId,
    createGroup,
    deleteGroup,
    updateGroup,
    addMember,
    removeMember,
    addExpense,
    deleteExpense
  }), [
    groups,
    openGroup,
    openGroupId,
    createGroup,
    deleteGroup,
    updateGroup,
    addMember,
    removeMember,
    addExpense,
    deleteExpense
  ])

  return (
    <SplitwiseContext.Provider value={value}>
      {children}
    </SplitwiseContext.Provider>
  )
}

// 3. Custom Hook to easily consume SplitwiseContext in any component
export function useSplitwise() {
  const context = useContext(SplitwiseContext)
  if (!context) {
    throw new Error('useSplitwise must be used within a SplitwiseProvider')
  }
  return context
}

export default SplitwiseContext
