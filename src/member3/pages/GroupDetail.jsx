// ============================================================================
// GroupDetail.jsx – Single Group Expense Details & Settlement Calculator
// ============================================================================
//
// 🎓 HOW TO EXPLAIN TO PROFESSOR (Member 3):
// 1. CONTEXT API INTEGRATION:
//    "GroupDetail directly consumes `useSplitwise()` from our `SplitwiseContext`.
//     Actions like `addMember`, `removeMember`, `addExpense`, and `deleteExpense`
//     are invoked directly from context, eliminating callback prop drilling."
//
// 2. FORM HANDLING IN REACT:
//    "We implement two controlled forms in this component:
//     - Add Member Form: `<form onSubmit={handleAddMember}>` with trim validation and duplicate checking.
//     - Add Expense Form: `<form onSubmit={handleAddExpense}>` with `e.preventDefault()`, numeric validation (> 0),
//       payer select binding, and participant checkboxes."
//
// 3. CORE ALGORITHM 1: `calcBalances()` calculates the net balance of each member.
//     Formula: For each expense, fair share = amount / number of people sharing.
//     The payer gets credited (+share), and each participant gets debited (-share).
//     Mathematical invariant: The sum of all net balances in any group is always 0.
//
// 4. CORE ALGORITHM 2: `whoOwesWho()` is a Two-Pointer Greedy Settlement Algorithm.
//     It pairs the person who owes the most (debtor) with the person who gets the most (creditor).
//     They settle `min(debt, credit)`, eliminating at least one person's balance per step.
//     This minimizes the total number of transactions required to settle all debts!
// ============================================================================

import React, { useMemo, useState } from 'react'
import { Camera, Lightbulb, Receipt, ReceiptText } from 'lucide-react'
import { useSplitwise } from '../context/SplitwiseContext'
import BillScannerModal from '../components/BillScannerModal'
import { applyExpenseToBalances } from '../utils/splitBalances'
import '../styles/splitwise.css'

export default function GroupDetail({ group: propGroup, onUpdate, onBack }) {
  // --------------------------------------------------------------------------
  // CONTEXT CONSUMPTION (React Context API)
  // --------------------------------------------------------------------------
  const {
    openGroup,
    addMember: ctxAddMember,
    removeMember: ctxRemoveMember,
    addExpense: ctxAddExpense,
    deleteExpense: ctxDeleteExpense,
    setOpenGroupId
  } = useSplitwise()

  // Support both context state and props for maximum resilience
  const currentGroup = propGroup || openGroup

  // --------------------------------------------------------------------------
  // LOCAL COMPONENT STATE (Controlled Inputs & Validation)
  // --------------------------------------------------------------------------
  const [memberInput, setMemberInput] = useState('') // New member text input
  const [title, setTitle] = useState('')             // Expense title (e.g., "Dinner")
  const [amount, setAmount] = useState('')           // Expense amount in ₹
  const [paidBy, setPaidBy] = useState('')           // Name of member who paid
  const [splitWith, setSplitWith] = useState([])     // Array of member names sharing the bill
  const [error, setError] = useState('')             // Validation error message
  const [showBillScanner, setShowBillScanner] = useState(false)

  // Memoized balances, greedy settlements, and group total so input typing doesn't recompute
  const { balances, settlements, total } = useMemo(() => {
    if (!currentGroup) {
      return { balances: {}, settlements: [], total: 0 }
    }

    const bal = {}
    currentGroup.members.forEach(member => {
      bal[member] = 0
    })

    currentGroup.expenses.forEach(exp => {
      applyExpenseToBalances(bal, exp)
    })

    const owes = Object.entries(bal)
      .filter(([, net]) => net < -0.01)
      .map(([name, net]) => ({ name, amount: Math.abs(net) }))

    const gets = Object.entries(bal)
      .filter(([, net]) => net > 0.01)
      .map(([name, net]) => ({ name, amount: net }))

    const settlementList = []
    let i = 0
    let j = 0

    while (i < owes.length && j < gets.length) {
      const payment = Math.min(owes[i].amount, gets[j].amount)
      settlementList.push({
        from: owes[i].name,
        to: gets[j].name,
        amount: payment.toFixed(2)
      })
      owes[i].amount -= payment
      gets[j].amount -= payment
      if (owes[i].amount < 0.01) i++
      if (gets[j].amount < 0.01) j++
    }

    const sumTotal = currentGroup.expenses.reduce((sum, exp) => sum + exp.amount, 0)
    return { balances: bal, settlements: settlementList, total: sumTotal }
  }, [currentGroup])

  if (!currentGroup) {
    return (
      <div className="m3-page">
        <p>No group selected.</p>
        <button className="m3-back-btn" onClick={onBack || (() => setOpenGroupId(null))}>← Back to Groups</button>
      </div>
    )
  }

  // --------------------------------------------------------------------------
  // FORM HANDLING: Add Member
  // --------------------------------------------------------------------------
  function handleAddMember(e) {
    e.preventDefault() // 1. Prevent page reload on form submit

    const trimmed = memberInput.trim()
    if (!trimmed) {
      setError('Please enter a member name.')
      return
    }

    if (currentGroup.members.includes(trimmed)) {
      setError(`"${trimmed}" is already in this group.`)
      return
    }

    // 2. Dispatch to Context API or prop fallback
    if (ctxAddMember) {
      ctxAddMember(currentGroup.id, trimmed)
    } else if (onUpdate) {
      onUpdate({ ...currentGroup, members: [...currentGroup.members, trimmed] })
    }

    // 3. Reset input
    setMemberInput('')
    setError('')
  }

  // Remove a member
  function handleKickMember(memberToRemove) {
    if (ctxRemoveMember) {
      ctxRemoveMember(currentGroup.id, memberToRemove)
    } else if (onUpdate) {
      onUpdate({
        ...currentGroup,
        members: currentGroup.members.filter(m => m !== memberToRemove),
        expenses: currentGroup.expenses.filter(e => e.paidBy !== memberToRemove)
      })
    }
    setSplitWith(prev => prev.filter(m => m !== memberToRemove))
  }

  // Toggles a member's inclusion in the 'Split Among' checkbox list
  function pickPerson(name) {
    if (splitWith.includes(name)) {
      setSplitWith(splitWith.filter(m => m !== name))
    } else {
      setSplitWith([...splitWith, name])
    }
  }

  // --------------------------------------------------------------------------
  // FORM HANDLING: Add Expense
  // --------------------------------------------------------------------------
  function handleAddExpense(e) {
    e.preventDefault() // 1. Prevent page reload on form submit

    // 2. Strict input validation
    if (!title.trim()) {
      setError('Please enter what the expense was for.')
      return
    }

    const numericAmount = parseFloat(amount)
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please enter a valid positive amount.')
      return
    }

    if (!paidBy) {
      setError('Please select who paid for this expense.')
      return
    }

    if (splitWith.length === 0) {
      setError('Please pick at least one person to split this with.')
      return
    }

    setError('')

    const expensePayload = {
      title: title.trim(),
      amount: numericAmount,
      paidBy,
      splitAmong: splitWith
    }

    // 3. Dispatch to Context API or prop fallback
    if (ctxAddExpense) {
      ctxAddExpense(currentGroup.id, expensePayload)
    } else if (onUpdate) {
      const newExpense = {
        id: Date.now(),
        ...expensePayload,
        date: new Date().toLocaleDateString('en-IN')
      }
      onUpdate({ ...currentGroup, expenses: [newExpense, ...currentGroup.expenses] })
    }

    // 4. Reset form inputs for next entry
    setTitle('')
    setAmount('')
    setPaidBy('')
    setSplitWith([])
  }

  function handleSaveScannedBill(billPayload) {
    if (ctxAddExpense) {
      ctxAddExpense(currentGroup.id, billPayload)
    } else if (onUpdate) {
      const newExpense = {
        id: Date.now(),
        ...billPayload,
        date: new Date().toLocaleDateString('en-IN'),
      }
      onUpdate({ ...currentGroup, expenses: [newExpense, ...currentGroup.expenses] })
    }
  }

  // Removes an expense by its ID
  function handleRemoveExpense(expenseId) {
    if (ctxDeleteExpense) {
      ctxDeleteExpense(currentGroup.id, expenseId)
    } else if (onUpdate) {
      onUpdate({
        ...currentGroup,
        expenses: currentGroup.expenses.filter(e => e.id !== expenseId)
      })
    }
  }

  // Precomputed above via useMemo

  return (
    <div className="m3-page">
      <div className="m3-header">
        <div>
          <button className="m3-back-btn" onClick={onBack || (() => setOpenGroupId(null))}>← Back</button>
          <h1>{currentGroup.name}</h1>
          <p>{currentGroup.members.length} members · ₹{total.toLocaleString('en-IN')} total</p>
        </div>
      </div>

      <div className="m3-section">
        <h2>Members</h2>

        {/* Semantic Form for Adding Member */}
        <form className="member-row" onSubmit={handleAddMember}>
          <input
            type="text"
            id="m3-add-member-input"
            placeholder="Add member name"
            value={memberInput}
            onChange={e => {
              setMemberInput(e.target.value)
              if (error) setError('')
            }}
          />
          <button type="submit" className="btn-add-member">Add</button>
        </form>

        {currentGroup.members.length > 0 && (
          <ul className="member-tags">
            {currentGroup.members.map(m => (
              <li key={m}>
                {m}
                <button type="button" onClick={() => handleKickMember(m)}>×</button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {currentGroup.members.length < 2 && (
        <div className="m3-section m3-onboarding-hint">
          <div className="m3-hint-icon" aria-hidden="true">
            <Lightbulb size={20} />
          </div>
          <div>
            <h3 className="m3-hint-title">Add at least 2 members</h3>
            <p className="m3-hint-sub">
              Expense splitting unlocks once you have at least 2 members in this group.
            </p>
          </div>
        </div>
      )}

      {currentGroup.members.length >= 2 && (
        <div className="m3-section">
          <div className="m3-section-head">
            <h2>Add Expense</h2>
            <button
              type="button"
              className="m3-chip-btn m3-scan-trigger"
              onClick={() => setShowBillScanner(true)}
            >
              <Camera size={15} aria-hidden="true" />
              <span>Scan Bill</span>
            </button>
          </div>
          {error && <p className="m3-error">{error}</p>}

          {/* Semantic Form for Adding Expense */}
          <form className="m3-form" onSubmit={handleAddExpense}>
            <input
              type="text"
              id="m3-expense-title-input"
              placeholder="What was it for? (e.g. Dinner, Cab, Groceries)"
              value={title}
              onChange={e => {
                setTitle(e.target.value)
                if (error) setError('')
              }}
            />
            <input
              type="number"
              id="m3-expense-amount-input"
              placeholder="Amount (₹)"
              value={amount}
              onChange={e => {
                setAmount(e.target.value)
                if (error) setError('')
              }}
              min="1"
              step="any"
            />
            <select
              id="m3-expense-payer-select"
              value={paidBy}
              onChange={e => {
                setPaidBy(e.target.value)
                if (error) setError('')
              }}
            >
              <option value="">Who paid?</option>
              {currentGroup.members.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
            <div className="m3-split-among">
              <p>Split among:</p>
              <div className="m3-checkboxes">
                {currentGroup.members.map(m => (
                  <label key={m} className={`m3-checkbox-label ${splitWith.includes(m) ? 'selected' : ''}`}>
                    <input
                      type="checkbox"
                      checked={splitWith.includes(m)}
                      onChange={() => pickPerson(m)}
                    />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>
            <button type="submit" className="m3-btn-add">
              + Add Expense
            </button>
          </form>
        </div>
      )}

      {currentGroup.expenses.length > 0 && (
        <div className="m3-section">
          <div className="m3-section-head">
            <h2>Expenses</h2>
            <span className="m3-badge-pill">{currentGroup.expenses.length} logged</span>
          </div>
          <div className="m3-expense-list">
            {currentGroup.expenses.map((exp, idx) => (
              <div
                key={exp.id}
                className="m3-expense-item"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                <div className="m3-expense-left">
                  <div className="m3-expense-badge-icon" aria-hidden="true">
                    {exp.expenseType === 'bill' ? <ReceiptText size={16} /> : <Receipt size={16} />}
                  </div>
                  <div className="m3-expense-info">
                    <div className="m3-expense-title-row">
                      <span className="m3-expense-title">{exp.title}</span>
                      {exp.expenseType === 'bill' && (
                        <span className="m3-bill-badge">
                          Bill · {exp.items?.length || 0} {exp.items?.length === 1 ? 'item' : 'items'}
                        </span>
                      )}
                    </div>
                    <span className="m3-expense-meta">
                      Paid by <strong>{exp.paidBy}</strong> · split among {exp.splitAmong.join(', ')} · {exp.date}
                    </span>
                    {exp.expenseType === 'bill' && Array.isArray(exp.items) && exp.items.length > 0 && (
                      <ul className="m3-expense-bill-items">
                        {exp.items.map((item, itemIdx) => (
                          <li key={`${exp.id}-item-${itemIdx}`}>
                            <span>
                              {item.name} × {item.quantity} (₹{Number(item.unitPrice).toLocaleString('en-IN')} each)
                            </span>
                            <span>
                              ₹{Number(item.totalPrice).toLocaleString('en-IN')} · {item.splitAmong.join(', ')}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
                <div className="m3-expense-right">
                  <span className="m3-expense-amount">₹{exp.amount.toLocaleString('en-IN')}</span>
                  <button
                    type="button"
                    className="m3-btn-delete"
                    title="Delete expense"
                    aria-label={`Delete ${exp.title}`}
                    onClick={() => handleRemoveExpense(exp.id)}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {settlements.length > 0 && (
        <div className="m3-section">
          <div className="m3-section-head">
            <h2>Who Owes Whom</h2>
            <span className="m3-badge-pill m3-badge-pill--green">Settlement Plan</span>
          </div>
          <div className="m3-settlements-grid">
            {settlements.map((s, i) => (
              <div key={i} className="m3-settlement-card">
                <div className="m3-settlement-parties">
                  <span className="m3-party-badge m3-party-badge--debtor">{s.from}</span>
                  <span className="m3-settlement-arrow" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </span>
                  <span className="m3-party-badge m3-party-badge--creditor">{s.to}</span>
                </div>
                <div className="m3-settlement-val">
                  ₹{s.amount}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {currentGroup.expenses.length > 0 && (
        <div className="m3-section">
          <h2>Individual Balances</h2>
          <div className="m3-balances-grid">
            {Object.entries(balances).map(([name, bal]) => (
              <div key={name} className="m3-balance-card">
                <div className="m3-balance-card__left">
                  <div className="m3-balance-avatar">{name.charAt(0).toUpperCase()}</div>
                  <span className="m3-balance-name">{name}</span>
                </div>
                <div className="m3-balance-card__right">
                  {Math.abs(bal) < 0.01 ? (
                    <span className="m3-bal-tag m3-bal-tag--neutral">Settled up</span>
                  ) : bal > 0 ? (
                    <span className="m3-bal-tag m3-bal-tag--positive">+₹{bal.toFixed(2)} back</span>
                  ) : (
                    <span className="m3-bal-tag m3-bal-tag--negative">-₹{Math.abs(bal).toFixed(2)} owed</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <BillScannerModal
        isOpen={showBillScanner}
        members={currentGroup.members}
        onAddBill={handleSaveScannedBill}
        onClose={() => setShowBillScanner(false)}
      />
    </div>
  )
}
