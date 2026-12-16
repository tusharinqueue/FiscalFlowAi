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
//    b) SplitwiseProvider    -> Manages groups (backed by json-server + localStorage fallback)
//                               and provides action methods (createGroup, addExpense, etc.)
//    c) useSplitwise()       -> Custom hook using useContext(SplitwiseContext) for easy consumption.
// ============================================================================

import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import {
  createCollectionItem,
  deleteCollectionItem,
  syncCollectionOnMount,
  updateCollectionItem,
} from '../../shared/services/jsonServerSync'

// 1. Create the Context object
export const SplitwiseContext = createContext(null)

// 2. SplitwiseProvider: Wraps Splitwise components to provide shared state & actions
export function SplitwiseProvider({ children }) {
  // Central persistent state for all groups (localStorage fallback + json-server /groups sync)
  const [groups, setGroups] = useLocalStorage('m3-groups', [])
  const initialLocalGroupsRef = useRef(groups)
  const groupsRef = useRef(groups)
  groupsRef.current = groups

  // Currently opened group for detailed view (null = show groups list)
  const [openGroupId, setOpenGroupId] = useState(null)

  // Hydrate groups from json-server (http://localhost:3001/groups) when available
  useEffect(() => {
    syncCollectionOnMount(
      'groups',
      initialLocalGroupsRef.current,
      setGroups,
      'm3-groups',
      'm3-groups-updated',
    )
    const onExternalUpdate = event => {
      if (Array.isArray(event?.detail)) setGroups(event.detail)
    }
    window.addEventListener('m3-groups-updated', onExternalUpdate)
    return () => window.removeEventListener('m3-groups-updated', onExternalUpdate)
  }, [setGroups])

  // Find the currently opened group object from state
  const openGroup = useMemo(
    () => groups.find(g => String(g.id) === String(openGroupId)) || null,
    [groups, openGroupId],
  )

  // Action: Create a new group
  const createGroup = useCallback((name) => {
    const trimmed = name.trim()
    if (!trimmed) return false

    const tempId = Date.now()
    const newGroup = {
      id: tempId,
      name: trimmed,
      members: [],
      expenses: [],
    }

    setGroups(prev => [...prev, newGroup])
    createCollectionItem('groups', tempId, newGroup, (clientId, serverId) => {
      setGroups(prev => prev.map(g => (String(g.id) === String(clientId) ? { ...g, id: serverId } : g)))
      setOpenGroupId(prevId => (String(prevId) === String(clientId) ? serverId : prevId))
    })
    return true
  }, [setGroups])

  // Action: Delete a group by ID
  const deleteGroup = useCallback((id) => {
    setGroups(prev => prev.filter(g => String(g.id) !== String(id)))
    setOpenGroupId(prevId => (String(prevId) === String(id) ? null : prevId))
    deleteCollectionItem('groups', id)
  }, [setGroups])

  // Action: Update a group object
  const updateGroup = useCallback((updatedGroup) => {
    setGroups(prev => prev.map(g => (String(g.id) === String(updatedGroup.id) ? updatedGroup : g)))
    updateCollectionItem('groups', updatedGroup.id, {
      name: updatedGroup.name,
      members: updatedGroup.members,
      expenses: updatedGroup.expenses,
    })
  }, [setGroups])

  // Action: Add a member to a specific group
  const addMember = useCallback((groupId, memberName) => {
    const trimmed = memberName.trim()
    if (!trimmed) return false

    const target = groupsRef.current.find(g => String(g.id) === String(groupId))
    if (target && target.members.includes(trimmed)) return true

    const nextMembers = target ? [...target.members, trimmed] : [trimmed]
    setGroups(prev => prev.map(group => {
      if (String(group.id) !== String(groupId)) return group
      if (group.members.includes(trimmed)) return group
      return {
        ...group,
        members: [...group.members, trimmed],
      }
    }))
    if (target) {
      updateCollectionItem('groups', groupId, { members: nextMembers })
    }
    return true
  }, [setGroups])

  // Action: Remove a member and clean up their expenses
  const removeMember = useCallback((groupId, memberName) => {
    const target = groupsRef.current.find(g => String(g.id) === String(groupId))
    setGroups(prev => prev.map(group => {
      if (String(group.id) !== String(groupId)) return group
      return {
        ...group,
        members: group.members.filter(m => m !== memberName),
        expenses: group.expenses.filter(e => e.paidBy !== memberName),
      }
    }))
    if (target) {
      updateCollectionItem('groups', groupId, {
        members: target.members.filter(m => m !== memberName),
        expenses: target.expenses.filter(e => e.paidBy !== memberName),
      })
    }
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

    const target = groupsRef.current.find(g => String(g.id) === String(groupId))
    setGroups(prev => prev.map(group => {
      if (String(group.id) !== String(groupId)) return group
      return {
        ...group,
        expenses: [newExpense, ...group.expenses],
      }
    }))
    if (target) {
      updateCollectionItem('groups', groupId, {
        expenses: [newExpense, ...target.expenses],
      })
    }
    return true
  }, [setGroups])

  // Action: Delete an expense from a group
  const deleteExpense = useCallback((groupId, expenseId) => {
    const target = groupsRef.current.find(g => String(g.id) === String(groupId))
    setGroups(prev => prev.map(group => {
      if (String(group.id) !== String(groupId)) return group
      return {
        ...group,
        expenses: group.expenses.filter(e => String(e.id) !== String(expenseId)),
      }
    }))
    if (target) {
      updateCollectionItem('groups', groupId, {
        expenses: target.expenses.filter(e => String(e.id) !== String(expenseId)),
      })
    }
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
    deleteExpense,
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
    deleteExpense,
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
