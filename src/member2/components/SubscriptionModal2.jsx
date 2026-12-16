import { X } from 'lucide-react'
import {
  CATEGORY_OPTIONS,
  BILLING_CYCLE_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  STATUS_OPTIONS
} from '../utils/subscriptionUtils2'

export default function SubscriptionModal2({
  isOpen,
  editingId,
  formData,
  errorMessage,
  fieldErrors = {},
  isSubmitting = false,
  onClose,
  onChange,
  onSubmit
}) {
  if (!isOpen) return null

  const getFieldClass = (baseClass, fieldName) =>
    fieldErrors[fieldName] ? `${baseClass} ${baseClass}--error` : baseClass

  return (
    <div className="m2-modal-overlay" onClick={onClose}>
      <div
        className="m2-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="m2-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="m2-modal__header">
          <h2 className="m2-modal__title" id="m2-modal-title">
            {editingId ? 'Edit Subscription' : 'Add New Subscription'}
          </h2>
          <button
            type="button"
            className="m2-modal__close"
            aria-label="Close modal"
            onClick={onClose}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Error Message Box */}
        {errorMessage && (
          <div className="m2-form-error" role="alert">
            {errorMessage}
          </div>
        )}

        {/* Modal Form */}
        <form onSubmit={onSubmit} className="m2-form" noValidate>
          <div className="m2-form-group">
            <label htmlFor="m2-sub-name" className="m2-form-label">
              Subscription Name *
            </label>
            <input
              id="m2-sub-name"
              name="name"
              type="text"
              className={getFieldClass('m2-form-input', 'name')}
              placeholder="e.g. Netflix, Spotify, AWS"
              value={formData.name}
              onChange={onChange}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'm2-error-name' : undefined}
              required
            />
            {fieldErrors.name && (
              <span className="m2-field-error" id="m2-error-name" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="m2-form-row">
            <div className="m2-form-group">
              <label htmlFor="m2-sub-category" className="m2-form-label">
                Category *
              </label>
              <select
                id="m2-sub-category"
                name="category"
                className={getFieldClass('m2-form-select', 'category')}
                value={formData.category}
                onChange={onChange}
                aria-invalid={Boolean(fieldErrors.category)}
                aria-describedby={fieldErrors.category ? 'm2-error-category' : undefined}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.category && (
                <span className="m2-field-error" id="m2-error-category" role="alert">
                  {fieldErrors.category}
                </span>
              )}
            </div>

            <div className="m2-form-group">
              <label htmlFor="m2-sub-amount" className="m2-form-label">
                Amount (₹) *
              </label>
              <input
                id="m2-sub-amount"
                name="amount"
                type="number"
                min="1"
                step="any"
                className={getFieldClass('m2-form-input', 'amount')}
                placeholder="e.g. 649"
                value={formData.amount}
                onChange={onChange}
                aria-invalid={Boolean(fieldErrors.amount)}
                aria-describedby={fieldErrors.amount ? 'm2-error-amount' : undefined}
                required
              />
              {fieldErrors.amount && (
                <span className="m2-field-error" id="m2-error-amount" role="alert">
                  {fieldErrors.amount}
                </span>
              )}
            </div>
          </div>

          <div className="m2-form-row">
            <div className="m2-form-group">
              <label htmlFor="m2-sub-cycle" className="m2-form-label">
                Billing Cycle *
              </label>
              <select
                id="m2-sub-cycle"
                name="billingCycle"
                className={getFieldClass('m2-form-select', 'billingCycle')}
                value={formData.billingCycle}
                onChange={onChange}
                aria-invalid={Boolean(fieldErrors.billingCycle)}
                aria-describedby={fieldErrors.billingCycle ? 'm2-error-billingCycle' : undefined}
              >
                {BILLING_CYCLE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.billingCycle && (
                <span className="m2-field-error" id="m2-error-billingCycle" role="alert">
                  {fieldErrors.billingCycle}
                </span>
              )}
            </div>

            <div className="m2-form-group">
              <label htmlFor="m2-sub-payment" className="m2-form-label">
                Payment Method *
              </label>
              <select
                id="m2-sub-payment"
                name="paymentMethod"
                className={getFieldClass('m2-form-select', 'paymentMethod')}
                value={formData.paymentMethod}
                onChange={onChange}
                aria-invalid={Boolean(fieldErrors.paymentMethod)}
                aria-describedby={fieldErrors.paymentMethod ? 'm2-error-paymentMethod' : undefined}
              >
                {PAYMENT_METHOD_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              {fieldErrors.paymentMethod && (
                <span className="m2-field-error" id="m2-error-paymentMethod" role="alert">
                  {fieldErrors.paymentMethod}
                </span>
              )}
            </div>
          </div>

          <div className="m2-form-row">
            <div className="m2-form-group">
              <label htmlFor="m2-sub-start-date" className="m2-form-label">
                Start Date *
              </label>
              <input
                id="m2-sub-start-date"
                name="startDate"
                type="date"
                className={getFieldClass('m2-form-input', 'startDate')}
                value={formData.startDate}
                onChange={onChange}
                aria-invalid={Boolean(fieldErrors.startDate)}
                aria-describedby={fieldErrors.startDate ? 'm2-error-startDate' : undefined}
                required
              />
              {fieldErrors.startDate && (
                <span className="m2-field-error" id="m2-error-startDate" role="alert">
                  {fieldErrors.startDate}
                </span>
              )}
            </div>

            <div className="m2-form-group">
              <label htmlFor="m2-sub-renewal-date" className="m2-form-label">
                Next Renewal Date (Auto) *
              </label>
              <input
                id="m2-sub-renewal-date"
                name="nextRenewalDate"
                type="date"
                className={`${getFieldClass('m2-form-input', 'nextRenewalDate')} m2-form-input--readonly`}
                value={formData.nextRenewalDate}
                aria-invalid={Boolean(fieldErrors.nextRenewalDate)}
                aria-describedby={fieldErrors.nextRenewalDate ? 'm2-error-nextRenewalDate' : undefined}
                readOnly
                required
              />
              {fieldErrors.nextRenewalDate && (
                <span className="m2-field-error" id="m2-error-nextRenewalDate" role="alert">
                  {fieldErrors.nextRenewalDate}
                </span>
              )}
            </div>
          </div>

          <div className="m2-form-group">
            <label htmlFor="m2-sub-status" className="m2-form-label">
              Status *
            </label>
            <select
              id="m2-sub-status"
              name="status"
              className={getFieldClass('m2-form-select', 'status')}
              value={formData.status}
              onChange={onChange}
              aria-invalid={Boolean(fieldErrors.status)}
              aria-describedby={fieldErrors.status ? 'm2-error-status' : undefined}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            {fieldErrors.status && (
              <span className="m2-field-error" id="m2-error-status" role="alert">
                {fieldErrors.status}
              </span>
            )}
          </div>

          <div className="m2-modal__actions">
            <button
              type="button"
              className="m2-btn-modal m2-btn-modal--cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="m2-btn-modal m2-btn-modal--submit"
              id="btn-submit-subscription"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Saving...'
                : editingId
                  ? 'Update Subscription'
                  : 'Save Subscription'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
