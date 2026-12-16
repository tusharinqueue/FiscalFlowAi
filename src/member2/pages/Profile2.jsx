import { useState, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Check, Pencil, User } from 'lucide-react'
import { useAuth } from '../../shared/hooks/useAuth'
import { DEFAULT_USER_PROFILE } from '../../shared/constants/user'
import { useLocalStorage2 } from '../hooks/useLocalStorage2'
import ProfileDetailsCard2 from '../components/ProfileDetailsCard2'
import ProfileSubscriptionSummary2 from '../components/ProfileSubscriptionSummary2'
import { calculateMonthlySpend } from '../utils/subscriptionUtils2'
import { validateProfileForm } from '../utils/validationUtils2'
import '../../member1/styles/theme1.css'
import '../styles/profile2.css'

export default function Profile2() {
  const { user, updateProfile } = useAuth()
  const userProfile = useMemo(() => ({
    ...DEFAULT_USER_PROFILE,
    ...(user || {})
  }), [user])

  const [subscriptions] = useLocalStorage2('subscriptions', [])
  const [groups, setGroups] = useState([])
  const [myName, setMyName] = useState('')

  // Load member 3 group expense data from localStorage if available
  useEffect(() => {
    const savedGroups = localStorage.getItem('m3-groups')
    if (savedGroups) {
      try {
        setGroups(JSON.parse(savedGroups))
      } catch {
        setGroups([])
      }
    }

    const savedName = localStorage.getItem('m3-myname')
    if (savedName) setMyName(savedName)
  }, [])

  const [isEditing, setIsEditing] = useState(false)
  const [formData, setFormData] = useState(userProfile)
  const [fieldErrors, setFieldErrors] = useState({})
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState({ error: '', success: '' })
  const isSavingRef = useRef(false)

  useEffect(() => {
    if (!isEditing) {
      setFormData(userProfile)
    }
  }, [userProfile, isEditing])

  // Compute active subscription metrics using shared util
  const summary = useMemo(() => {
    const activeCount = subscriptions.filter(sub => sub.status === 'Active').length
    const monthlySpend = calculateMonthlySpend(subscriptions)

    return {
      totalCount: subscriptions.length,
      activeCount,
      monthlySpend,
      yearlySpend: monthlySpend * 12
    }
  }, [subscriptions])

  // Get user avatar initials (e.g. "Chatnay Garg" -> "CG")
  const initials = (userProfile.name.match(/\b\w/g) || ['U'])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const clearMessage = () => setMessage({ error: '', success: '' })

  const startEdit = () => {
    setFormData(userProfile)
    setFieldErrors({})
    isSavingRef.current = false
    setIsSaving(false)
    clearMessage()
    setIsEditing(true)
  }

  const cancelEdit = () => {
    setFormData(userProfile)
    setFieldErrors({})
    isSavingRef.current = false
    setIsSaving(false)
    clearMessage()
    setIsEditing(false)
  }

  const updateForm = event => {
    const { name, value } = event.target
    setFormData(current => ({ ...current, [name]: value }))

    if (fieldErrors[name]) {
      const nextFieldErrors = { ...fieldErrors }
      delete nextFieldErrors[name]
      const nextErrorMessage = Object.values(nextFieldErrors)[0] || ''

      setFieldErrors(nextFieldErrors)
      setMessage(prev =>
        prev.error === nextErrorMessage ? prev : { ...prev, error: nextErrorMessage }
      )
    }
  }

  const saveProfile = event => {
    event.preventDefault()
    if (isSavingRef.current || isSaving) return

    const { isValid, errors, sanitized } = validateProfileForm(formData)

    if (!isValid) {
      const firstError = Object.values(errors)[0] || 'Please fix the highlighted fields.'
      setFieldErrors(errors)
      setMessage({ error: firstError, success: '' })
      return
    }

    isSavingRef.current = true
    setIsSaving(true)
    setFieldErrors({})

    try {
      updateProfile({
        ...userProfile,
        ...sanitized
      })
      setIsEditing(false)
      setMessage({ error: '', success: 'Profile information saved successfully!' })
      setTimeout(clearMessage, 4000)
    } finally {
      isSavingRef.current = false
      setIsSaving(false)
    }
  }

  return (
    <div className="m2-profile-page" id="m2-profile-page">
      <header className="m2-profile-header">
        <div className="m2-profile-header__left">
          <h1 className="m2-profile-header__title" id="profile-heading">
            <span className="m2-profile-header__icon" aria-hidden="true">
              <User size={22} />
            </span>
            User Profile
          </h1>
          <p className="m2-profile-header__subtitle">
            Manage your personal details, preferences, and recurring subscription summary.
          </p>
        </div>

        {!isEditing && (
          <button
            type="button"
            className="m2-btn-edit-profile"
            id="btn-edit-profile"
            onClick={startEdit}
          >
            <span className="m2-btn-edit-profile__icon" aria-hidden="true">
              <Pencil size={14} />
            </span>
            Edit Profile
          </button>
        )}
      </header>

      {message.success && (
        <div
          className="m2-profile-alert m2-profile-alert--success"
          role="status"
          id="profile-success-alert"
        >
          <Check size={15} aria-hidden="true" />
          <span>{message.success}</span>
        </div>
      )}

      {message.error && (
        <div
          className="m2-profile-alert m2-profile-alert--error"
          role="alert"
          id="profile-error-alert"
        >
          <AlertTriangle size={15} aria-hidden="true" />
          <span>{message.error}</span>
        </div>
      )}

      <div className="m2-profile-grid">
        <ProfileDetailsCard2
          userProfile={userProfile}
          initials={initials}
          isEditing={isEditing}
          formData={formData}
          fieldErrors={fieldErrors}
          isSaving={isSaving}
          onInputChange={updateForm}
          onSave={saveProfile}
          onCancel={cancelEdit}
        />
        <ProfileSubscriptionSummary2 {...summary} />

        {groups.length > 0 && (() => {
          const totalExpenses = groups.reduce((s, g) => s + g.expenses.length, 0)
          const totalAmount = groups.flatMap(g => g.expenses).reduce((s, e) => s + e.amount, 0)

          let myOwed = 0, myToGet = 0
          if (myName) {
            groups.forEach(g => {
              if (!g.members.includes(myName)) return
              const bal = {}
              g.members.forEach(m => { bal[m] = 0 })
              g.expenses.forEach(exp => {
                const share = exp.amount / exp.splitAmong.length
                exp.splitAmong.forEach(m => {
                  if (m !== exp.paidBy) {
                    bal[m] = (bal[m] || 0) - share
                    bal[exp.paidBy] = (bal[exp.paidBy] || 0) + share
                  }
                })
              })
              const myBal = bal[myName] || 0
              if (myBal > 0) myToGet += myBal
              else myOwed += Math.abs(myBal)
            })
          }

          return (
            <section className="m2-profile-card" id="profile-split-summary">
              <div className="m2-summary-card">
                <h3 className="m2-summary-title">Split Expenses</h3>
                <span className="m2-summary-value">{groups.length} group{groups.length !== 1 ? 's' : ''}</span>
                <Link to="/splitwise" className="m2-summary-link">View Split Expenses →</Link>
              </div>
              <div className="m2-profile-stats-grid">
                <div className="m2-profile-stat-box">
                  <span className="m2-profile-stat-label">Total Groups</span>
                  <span className="m2-profile-stat-num">{groups.length}</span>
                  <span className="m2-profile-stat-sub">Active groups</span>
                </div>
                <div className="m2-profile-stat-box">
                  <span className="m2-profile-stat-label">Total Expenses</span>
                  <span className="m2-profile-stat-num">{totalExpenses}</span>
                  <span className="m2-profile-stat-sub">Split entries</span>
                </div>
                <div className="m2-profile-stat-box">
                  <span className="m2-profile-stat-label">Total Amount</span>
                  <span className="m2-profile-stat-num m2-profile-stat-num--highlight">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </span>
                  <span className="m2-profile-stat-sub">Group spend</span>
                </div>
                {myName && (
                  <div className="m2-profile-stat-box">
                    <span className="m2-profile-stat-label">You owe</span>
                    <span className="m2-profile-stat-num" style={{ color: 'var(--gd-coral)' }}>₹{myOwed.toFixed(2)}</span>
                    <span className="m2-profile-stat-sub">Across all groups</span>
                  </div>
                )}
                {myName && (
                  <div className="m2-profile-stat-box">
                    <span className="m2-profile-stat-label">You get back</span>
                    <span className="m2-profile-stat-num" style={{ color: 'var(--gd-teal)' }}>₹{myToGet.toFixed(2)}</span>
                    <span className="m2-profile-stat-sub">Across all groups</span>
                  </div>
                )}
              </div>
            </section>
          )
        })()}
      </div>
    </div>
  )
}
