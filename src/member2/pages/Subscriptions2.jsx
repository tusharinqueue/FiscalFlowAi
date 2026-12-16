import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Inbox, RefreshCw, Search } from 'lucide-react'
import { useTransactions } from '../../shared/hooks/useTransactions'
import { useLocalStorage2 } from '../hooks/useLocalStorage2'
import {
  createCollectionItem,
  deleteCollectionItem,
  syncCollectionOnMount,
  updateCollectionItem
} from '../../shared/services/jsonServerSync'
import DeleteConfirmModal2 from '../components/DeleteConfirmModal2'
import SubscriptionCard2 from '../components/SubscriptionCard2'
import SubscriptionFilters2 from '../components/SubscriptionFilters2'
import SubscriptionModal2 from '../components/SubscriptionModal2'
import SmartSubscriptionInsights2 from '../components/SmartSubscriptionInsights2'
import SubscriptionCalendar2 from '../components/SubscriptionCalendar2'
import UpcomingRenewals2 from '../components/UpcomingRenewals2'
import {
  calculateNextRenewalDate,
  getDaysUntilRenewal,
  INITIAL_FORM_STATE,
  isValidISODate
} from '../utils/subscriptionUtils2'
import { validateSubscriptionForm } from '../utils/validationUtils2'
import '../../member1/styles/theme1.css'
import '../styles/subscriptions2.css'

const DEFAULT_FILTERS = {
  searchTerm: '',
  category: 'All',
  status: 'All',
  cycle: 'All'
}

const INITIAL_MODAL = {
  isOpen: false,
  editingId: null,
  formData: INITIAL_FORM_STATE,
  errorMessage: '',
  fieldErrors: {},
  isSubmitting: false
}

export default function Subscriptions2() {
  const {
    syncSubscriptionTransaction: syncTxn,
    removeSubscriptionTransaction: removeTxn
  } = useTransactions()
  const [subscriptions, setSubscriptions] = useLocalStorage2('subscriptions', [])
  const initialLocalSubsRef = useRef(subscriptions)
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [modal, setModal] = useState(INITIAL_MODAL)
  const [subscriptionToDelete, setSubscriptionToDelete] = useState(null)
  const isSubmittingRef = useRef(false)

  // Hydrate subscriptions from json-server (http://localhost:3001/subscriptions) when online
  useEffect(() => {
    syncCollectionOnMount(
      'subscriptions',
      initialLocalSubsRef.current,
      setSubscriptions,
      'subscriptions',
      'm2-subscriptions-updated',
    )
    const onExternalUpdate = event => {
      if (Array.isArray(event?.detail)) setSubscriptions(event.detail)
    }
    window.addEventListener('m2-subscriptions-updated', onExternalUpdate)
    return () => window.removeEventListener('m2-subscriptions-updated', onExternalUpdate)
  }, [setSubscriptions])

  const { searchTerm, category, status, cycle } = filters

  // Active subscriptions sorted by renewal urgency
  const activeRenewals = useMemo(() => {
    return subscriptions
      .filter(sub => sub.status === 'Active' && sub.nextRenewalDate)
      .map(sub => ({
        ...sub,
        daysUntil: getDaysUntilRenewal(sub.nextRenewalDate)
      }))
      .sort((a, b) => (a.daysUntil ?? Infinity) - (b.daysUntil ?? Infinity))
  }, [subscriptions])

  // Subscriptions filtered by user search and dropdown selections
  const filteredSubscriptions = useMemo(() => {
    const normalisedSearch = searchTerm.toLowerCase().trim()

    return subscriptions.filter(sub =>
      sub.name.toLowerCase().includes(normalisedSearch) &&
      (category === 'All' || sub.category === category) &&
      (status === 'All' || sub.status === status) &&
      (cycle === 'All' || sub.billingCycle === cycle)
    )
  }, [subscriptions, searchTerm, category, status, cycle])

  const hasActiveFilters = Object.values(filters).some(
    value => value !== 'All' && value !== ''
  )

  const updateFilter = (name, value) => {
    setFilters(current => ({ ...current, [name]: value }))
  }

  const resetFilters = () => setFilters(DEFAULT_FILTERS)
  const closeModal = () => {
    isSubmittingRef.current = false
    setModal(INITIAL_MODAL)
  }

  const openAddModal = () => {
    isSubmittingRef.current = false
    setModal({
      ...INITIAL_MODAL,
      isOpen: true,
      formData: { ...INITIAL_FORM_STATE }
    })
  }

  const openEditModal = useCallback(subscription => {
    isSubmittingRef.current = false
    const billingCycle = subscription.billingCycle || 'Monthly'
    const startDate = subscription.startDate || ''
    const existingRenewalDate = isValidISODate(subscription.nextRenewalDate)
      ? subscription.nextRenewalDate
      : ''

    setModal({
      isOpen: true,
      editingId: subscription.id,
      errorMessage: '',
      fieldErrors: {},
      isSubmitting: false,
      formData: {
        ...INITIAL_FORM_STATE,
        ...subscription,
        amount: String(subscription.amount ?? ''),
        billingCycle,
        startDate,
        nextRenewalDate:
          existingRenewalDate ||
          calculateNextRenewalDate(startDate, billingCycle) ||
          ''
      }
    })
  }, [])

  const updateForm = event => {
    const { name, value } = event.target

    setModal(current => {
      const formData = { ...current.formData, [name]: value }
      const nextFieldErrors = { ...current.fieldErrors }
      delete nextFieldErrors[name]

      if (name === 'startDate' || name === 'billingCycle') {
        formData.nextRenewalDate = calculateNextRenewalDate(
          formData.startDate,
          formData.billingCycle
        )
        if (isValidISODate(formData.nextRenewalDate)) {
          delete nextFieldErrors.nextRenewalDate
        }
      }

      return {
        ...current,
        formData,
        fieldErrors: nextFieldErrors,
        errorMessage: Object.values(nextFieldErrors)[0] || ''
      }
    })
  }

  const saveSubscription = event => {
    event.preventDefault()

    if (isSubmittingRef.current || modal.isSubmitting) return

    const { formData, editingId } = modal
    const { isValid, errors, sanitized } = validateSubscriptionForm(formData)

    if (!isValid) {
      const firstError = Object.values(errors)[0] || 'Please fix the highlighted fields.'
      setModal(current => ({
        ...current,
        errorMessage: firstError,
        fieldErrors: errors
      }))
      return
    }

    isSubmittingRef.current = true
    setModal(current => ({ ...current, isSubmitting: true, errorMessage: '', fieldErrors: {} }))

    try {
      const newId = editingId || Date.now()
      const subscription = {
        ...sanitized,
        id: newId
      }

      // Update subscriptions list state
      setSubscriptions(current =>
        editingId
          ? current.map(item => (String(item.id) === String(editingId) ? subscription : item))
          : [subscription, ...current]
      )

      // Persist change to json-server (with seamless localStorage fallback when offline)
      if (editingId) {
        updateCollectionItem('subscriptions', editingId, sanitized)
      } else {
        createCollectionItem('subscriptions', newId, subscription, (tempId, serverId) => {
          setSubscriptions(current =>
            current.map(item => (String(item.id) === String(tempId) ? { ...item, id: serverId } : item))
          )
        })
      }

      // Sync linked transaction with Member 1 transactions via context
      syncTxn(subscription, Boolean(editingId))

      closeModal()
    } finally {
      isSubmittingRef.current = false
    }
  }

  const confirmDelete = id => {
    setSubscriptions(current =>
      current.filter(subscription => String(subscription.id) !== String(id))
    )
    deleteCollectionItem('subscriptions', id)

    // Remove linked transaction from Member 1 transactions via context
    removeTxn(id)

    setSubscriptionToDelete(null)
  }

  return (
    <div className="m2-subscriptions-page" id="m2-subscriptions-page">
      <header className="m2-header">
        <div className="m2-header__left">
          <h1 className="m2-header__title" id="subscriptions-heading">
            <span className="m2-header__icon" aria-hidden="true">
              <RefreshCw size={22} />
            </span>
            Subscriptions
          </h1>
          <p className="m2-header__subtitle">
            Track, manage, and optimize your recurring subscriptions and renewals in one place.
          </p>
        </div>
        <button
          type="button"
          className="m2-btn-add"
          id="btn-add-subscription"
          onClick={openAddModal}
        >
          <span className="m2-btn-add__icon">+</span>
          Add Subscription
        </button>
      </header>

      {subscriptions.length > 0 && (
        <div className="m2-bento-grid" id="subscriptions-bento-grid">
          <div className="m2-bento-tile m2-bento-tile--insights">
            <SmartSubscriptionInsights2 subscriptions={subscriptions} />
          </div>
          <div className="m2-bento-tile m2-bento-tile--calendar">
            <SubscriptionCalendar2 subscriptions={subscriptions} />
          </div>
        </div>
      )}

      <UpcomingRenewals2
        activeRenewals={activeRenewals}
        totalSubscriptionsCount={subscriptions.length}
      />

      {subscriptions.length > 0 && (
        <SubscriptionFilters2
          searchTerm={searchTerm}
          setSearchTerm={value => updateFilter('searchTerm', value)}
          selectedCategory={category}
          setSelectedCategory={value => updateFilter('category', value)}
          selectedStatus={status}
          setSelectedStatus={value => updateFilter('status', value)}
          selectedCycle={cycle}
          setSelectedCycle={value => updateFilter('cycle', value)}
          hasActiveFilters={hasActiveFilters}
          handleResetFilters={resetFilters}
        />
      )}

      {subscriptions.length === 0 ? (
        <section className="m2-empty-card" id="subscriptions-empty-state">
          <div className="m2-empty-card__icon-wrapper" aria-hidden="true">
            <Inbox size={32} />
          </div>
          <h2 className="m2-empty-card__title">No subscriptions added yet.</h2>
          <p className="m2-empty-card__description">
            Keep track of your active services like Netflix, Spotify, gym memberships,
            and SaaS tools to avoid surprise charges.
          </p>
          <button
            type="button"
            className="m2-btn-add m2-empty-card__btn"
            id="btn-add-first-subscription"
            onClick={openAddModal}
          >
            <span className="m2-btn-add__icon">+</span>
            Add Your First Subscription
          </button>
        </section>
      ) : filteredSubscriptions.length === 0 ? (
        <section className="m2-empty-search" id="subscriptions-no-results">
          <div className="m2-empty-search__icon" aria-hidden="true">
            <Search size={32} />
          </div>
          <h3 className="m2-empty-search__title">No matching subscriptions</h3>
          <p className="m2-empty-search__desc">
            No subscriptions match your current search or filter criteria.
          </p>
          <button
            type="button"
            className="m2-btn-reset-search"
            id="btn-clear-search-empty"
            onClick={resetFilters}
          >
            Clear Search & Filters
          </button>
        </section>
      ) : (
        <section className="m2-subscriptions-list" id="subscriptions-list">
          <div className="m2-subscriptions-grid">
            {filteredSubscriptions.map(subscription => (
              <SubscriptionCard2
                key={subscription.id}
                sub={subscription}
                onEdit={openEditModal}
                onDelete={setSubscriptionToDelete}
              />
            ))}
          </div>
        </section>
      )}

      <SubscriptionModal2
        {...modal}
        onClose={closeModal}
        onChange={updateForm}
        onSubmit={saveSubscription}
      />
      <DeleteConfirmModal2
        subscriptionToDelete={subscriptionToDelete}
        onClose={() => setSubscriptionToDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  )
}
