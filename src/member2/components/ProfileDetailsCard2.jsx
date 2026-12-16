
const CURRENCY_OPTIONS = [
  'INR (₹)',
  'USD ($)',
  'EUR (€)',
  'GBP (£)',
  'CAD ($)',
  'AUD ($)'
]

export default function ProfileDetailsCard2({
  userProfile,
  initials,
  isEditing,
  formData,
  fieldErrors = {},
  isSaving = false,
  onInputChange,
  onSave,
  onCancel
}) {
  const getInputClass = (baseClass, fieldName) =>
    fieldErrors[fieldName] ? `${baseClass} ${baseClass}--error` : baseClass

  return (
    <section className="m2-profile-card m2-profile-card--user" id="profile-user-card">
      {/* Avatar & Basic Info */}
      <div className="m2-profile-avatar-row">
        <div className="m2-profile-avatar" id="profile-avatar">
          {initials}
        </div>
        <div className="m2-profile-user-info">
          <h2 className="m2-profile-name" id="profile-display-name">
            {userProfile.name}
          </h2>
          <span className="m2-profile-email" id="profile-display-email">
            {userProfile.email}
          </span>
        </div>
      </div>

      <hr className="m2-profile-divider" />

      {/* Conditional View: Edit Form vs Details View */}
      {isEditing ? (
        <form onSubmit={onSave} className="m2-profile-form" id="profile-edit-form" noValidate>
          <div className="m2-profile-form-group">
            <label htmlFor="profile-input-name" className="m2-profile-label">
              Full Name *
            </label>
            <input
              type="text"
              id="profile-input-name"
              name="name"
              className={getInputClass('m2-profile-input', 'name')}
              value={formData.name}
              onChange={onInputChange}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'profile-error-name' : undefined}
              required
            />
            {fieldErrors.name && (
              <span className="m2-profile-field-error" id="profile-error-name" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="m2-profile-form-group">
            <label htmlFor="profile-input-email" className="m2-profile-label">
              Email Address *
            </label>
            <input
              type="email"
              id="profile-input-email"
              name="email"
              className={getInputClass('m2-profile-input', 'email')}
              value={formData.email}
              onChange={onInputChange}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'profile-error-email' : undefined}
              required
            />
            {fieldErrors.email && (
              <span className="m2-profile-field-error" id="profile-error-email" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="m2-profile-form-row">
            <div className="m2-profile-form-group">
              <label htmlFor="profile-input-phone" className="m2-profile-label">
                Phone Number
              </label>
              <input
                type="tel"
                id="profile-input-phone"
                name="phone"
                className={getInputClass('m2-profile-input', 'phone')}
                placeholder="+91 00000 00000"
                value={formData.phone}
                onChange={onInputChange}
                aria-invalid={Boolean(fieldErrors.phone)}
                aria-describedby={fieldErrors.phone ? 'profile-error-phone' : undefined}
              />
              {fieldErrors.phone && (
                <span className="m2-profile-field-error" id="profile-error-phone" role="alert">
                  {fieldErrors.phone}
                </span>
              )}
            </div>

            <div className="m2-profile-form-group">
              <label htmlFor="profile-input-currency" className="m2-profile-label">
                Preferred Currency
              </label>
              <select
                id="profile-input-currency"
                name="currency"
                className="m2-profile-select"
                value={formData.currency}
                onChange={onInputChange}
              >
                {CURRENCY_OPTIONS.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="m2-profile-form-row">
            <div className="m2-profile-form-group">
              <label htmlFor="profile-input-budget" className="m2-profile-label">
                Monthly Target Budget (₹)
              </label>
              <input
                type="number"
                id="profile-input-budget"
                name="monthlyBudget"
                min="0"
                step="any"
                className={getInputClass('m2-profile-input', 'monthlyBudget')}
                placeholder="e.g. 50000"
                value={formData.monthlyBudget}
                onChange={onInputChange}
                aria-invalid={Boolean(fieldErrors.monthlyBudget)}
                aria-describedby={fieldErrors.monthlyBudget ? 'profile-error-budget' : undefined}
              />
              {fieldErrors.monthlyBudget && (
                <span className="m2-profile-field-error" id="profile-error-budget" role="alert">
                  {fieldErrors.monthlyBudget}
                </span>
              )}
            </div>

            <div className="m2-profile-form-group">
              <label htmlFor="profile-input-occupation" className="m2-profile-label">
                Occupation / Role
              </label>
              <input
                type="text"
                id="profile-input-occupation"
                name="occupation"
                className="m2-profile-input"
                placeholder="e.g. Student, Engineer"
                value={formData.occupation}
                onChange={onInputChange}
              />
            </div>
          </div>

          <div className="m2-profile-form-actions">
            <button
              type="button"
              className="m2-profile-btn m2-profile-btn--cancel"
              id="btn-cancel-profile-edit"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="m2-profile-btn m2-profile-btn--save"
              id="btn-save-profile"
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="m2-profile-details" id="profile-details-view">
          <div className="m2-profile-detail-item">
            <span className="m2-profile-detail-label">Full Name</span>
            <span className="m2-profile-detail-value">{userProfile.name}</span>
          </div>

          <div className="m2-profile-detail-item">
            <span className="m2-profile-detail-label">Email Address</span>
            <span className="m2-profile-detail-value">{userProfile.email}</span>
          </div>

          <div className="m2-profile-detail-item">
            <span className="m2-profile-detail-label">Phone Number</span>
            <span className="m2-profile-detail-value">
              {userProfile.phone || 'Not provided'}
            </span>
          </div>

          <div className="m2-profile-detail-item">
            <span className="m2-profile-detail-label">Preferred Currency</span>
            <span className="m2-profile-detail-value">
              {userProfile.currency || 'INR (₹)'}
            </span>
          </div>

          <div className="m2-profile-detail-item">
            <span className="m2-profile-detail-label">Monthly Target Budget</span>
            <span className="m2-profile-detail-value">
              ₹{Number(userProfile.monthlyBudget || 0).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="m2-profile-detail-item">
            <span className="m2-profile-detail-label">Occupation / Role</span>
            <span className="m2-profile-detail-value">
              {userProfile.occupation || 'Member'}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
