// ============================================================================
// Splitwise.jsx – Main Group Expense Tracker Dashboard
// ============================================================================
//
// 🎓 HOW TO EXPLAIN TO PROFESSOR (Member 3):
// 1. CONTEXT API INTEGRATION:
//    "We use `useSplitwise()` from our `SplitwiseContext`. This provides centralized
//     access to `groups`, `openGroup`, `createGroup`, `deleteGroup`, and `setOpenGroupId`.
//     No prop drilling is needed!"
//
// 2. FORM HANDLING IN REACT:
//    "We implement controlled form handling with:
//     - `<form onSubmit={handleCreateGroup}>` for semantic accessibility.
//     - `e.preventDefault()` to stop the browser from reloading the page on submit.
//     - Controlled inputs (`value` + `onChange`).
//     - Client-side validation with instant error feedback (`error` state)."
// ============================================================================

import React, { useState } from 'react'
import { useSplitwise } from '../context/SplitwiseContext'
import GroupDetail from './GroupDetail'
import MeTab from './MeTab'
import '../styles/splitwise.css'

export default function Splitwise() {
  // --------------------------------------------------------------------------
  // CONTEXT CONSUMPTION (React Context API)
  // --------------------------------------------------------------------------
  const {
    groups,
    openGroup,
    setOpenGroupId,
    createGroup,
    deleteGroup
  } = useSplitwise()

  // --------------------------------------------------------------------------
  // LOCAL COMPONENT STATE (Controlled Inputs & Tabs)
  // --------------------------------------------------------------------------
  const [groupName, setGroupName] = useState('') // Controlled text input for new group name
  const [tab, setTab] = useState('groups')       // Active dashboard tab ('groups' or 'me')
  const [error, setError] = useState('')         // Validation error feedback

  // --------------------------------------------------------------------------
  // FORM HANDLING: Create Group
  // --------------------------------------------------------------------------
  function handleCreateGroup(e) {
    e.preventDefault() // 1. Prevent default browser page reload

    const trimmedName = groupName.trim()
    // 2. Form validation
    if (!trimmedName) {
      setError('Please enter a group name.')
      return
    }

    // 3. Dispatch to Context API action
    createGroup(trimmedName)

    // 4. Reset form state cleanly
    setGroupName('')
    setError('')
  }

  // --------------------------------------------------------------------------
  // CONDITIONAL VIEW: If a group is opened, show its details screen
  // --------------------------------------------------------------------------
  if (openGroup) {
    return (
      <GroupDetail
        group={openGroup}
        onBack={() => setOpenGroupId(null)}
      />
    )
  }

  return (
    <div className="m3-page">
      <div className="m3-header">
        <div>
          <h1>Split Expenses</h1>
          <p>Create groups and split expenses with friends.</p>
        </div>
      </div>

      <div className="m3-tabs">
        <button className={`m3-tab ${tab === 'groups' ? 'm3-tab--active' : ''}`} onClick={() => setTab('groups')}>
          Groups
        </button>
        <button className={`m3-tab ${tab === 'me' ? 'm3-tab--active' : ''}`} onClick={() => setTab('me')}>
          Me
        </button>
      </div>

      {tab === 'groups' && (
        <>
          <div className="m3-section">
            <h2>Create a Group</h2>
            {error && <p className="m3-error">{error}</p>}

            {/* Standard React Form with onSubmit and controlled input */}
            <form className="member-row" onSubmit={handleCreateGroup}>
              <input
                type="text"
                id="m3-new-group-input"
                placeholder="Group name (e.g. Trip to Goa)"
                value={groupName}
                onChange={e => {
                  setGroupName(e.target.value)
                  if (error) setError('')
                }}
              />
              <button type="submit" className="btn-add-member">Create</button>
            </form>
          </div>

          {groups.length === 0 ? (
            <div className="m3-section m3-onboarding-card">
              <div className="m3-onboard-icon-badge" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3 className="m3-onboard-title">No groups yet — start splitting!</h3>
              <p className="m3-onboard-sub">
                Create a group for trips, roommates, or team dinners. Add members and log expenses to settle up automatically.
              </p>
              <div className="m3-starter-chips">
                <span className="m3-starter-label">Quick templates:</span>
                <button
                  type="button"
                  className="m3-chip-btn"
                  onClick={() => setGroupName('Trip to Goa')}
                >
                  + Trip to Goa
                </button>
                <button
                  type="button"
                  className="m3-chip-btn"
                  onClick={() => setGroupName('Flatmates / Rent')}
                >
                  + Flatmates / Rent
                </button>
                <button
                  type="button"
                  className="m3-chip-btn"
                  onClick={() => setGroupName('Weekend Dinner')}
                >
                  + Weekend Dinner
                </button>
              </div>
            </div>
          ) : (
            <div className="m3-section">
              <div className="m3-section-head">
                <h2>Your Groups</h2>
                <span className="m3-badge-pill">{groups.length} active</span>
              </div>
              <div className="m3-group-list">
                {groups.map((g, idx) => {
                  const total = g.expenses.reduce((s, e) => s + e.amount, 0)
                  const groupInitial = g.name.trim().charAt(0).toUpperCase() || 'G'
                  return (
                    <div
                      key={g.id}
                      className="m3-group-card"
                      onClick={() => setOpenGroupId(g.id)}
                      style={{ animationDelay: `${idx * 0.06}s` }}
                    >
                      <div className="m3-group-card__left">
                        <div className="m3-group-avatar" aria-hidden="true">
                          {groupInitial}
                        </div>
                        <div className="m3-group-info">
                          <span className="m3-group-card__name">{g.name}</span>
                          <span className="m3-group-card__meta">
                            {g.members.length} {g.members.length === 1 ? 'member' : 'members'} · {g.expenses.length} {g.expenses.length === 1 ? 'expense' : 'expenses'}
                          </span>
                        </div>
                      </div>
                      <div className="m3-group-card__right">
                        <span className="m3-group-card__total">₹{total.toLocaleString('en-IN')}</span>
                        <button
                          type="button"
                          className="m3-btn-delete"
                          title="Delete Group"
                          aria-label={`Delete ${g.name}`}
                          onClick={e => {
                            e.stopPropagation()
                            deleteGroup(g.id)
                          }}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </>
      )}

      {tab === 'me' && <MeTab groups={groups} />}
    </div>
  )
}
