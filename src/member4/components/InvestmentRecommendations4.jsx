// Ye lazy-loaded component live Frankfurter REST API FX rates ke saath investment tiers (FD, MF, Stocks) dikhata hai
// Isme 4 states cleanly handle hoti hain: loading, error + retry, empty state, aur success cards
import React, { memo } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import Button4 from './Button4'
import { CURRENCY_META } from '../utils/investmentMath4'

const CURRENCY_KEYS = Object.keys(CURRENCY_META)

// Ye component live FX rates ke basis par FD/MF/Stocks investment cards aur API loading/error/empty states dikhane ke liye use kiya hai
const InvestmentRecommendations4 = memo(function InvestmentRecommendations4({
  invData,
  fxRates,
  rateDate,
  selectedCurrency,
  onSelectCurrency,
  formatInSelectedCurrency,
  loadingApi,
  errorApi,
  isEmptyApi,
  retry,
  simulateFailure,
  toggleSimulateFailure,
  calculateRequiredMonthly,
  calculateTotalReturn,
  remaining,
  monthsRemaining
}) {
  const currentRate = fxRates?.[selectedCurrency] ?? 1

  return (
    <section className="investment-section" aria-labelledby="m4-investment-heading">
      <div className="investment-header">
        <div>
          <h3 id="m4-investment-heading">Smart Investment Recommendations</h3>
          {/* Jab API success ho jaye toh live conversion rate aur API ki date header ke neeche dikhate hain */}
          {rateDate && !errorApi && (
            <p className="fx-rate-caption">
              Live Frankfurter FX API ({rateDate}): 1 USD = {currentRate.toFixed(selectedCurrency === 'USD' ? 0 : 2)} {selectedCurrency}
            </p>
          )}
        </div>
        <div className="api-header-actions">
          {/* Currency pills: user live FX rate se USD, INR, EUR, ya GBP mein SIP amounts dekh sakta hai */}
          <div className="currency-switcher" role="group" aria-label="Select display currency">
            {CURRENCY_KEYS.map((code) => (
              <button
                key={code}
                type="button"
                className={`currency-pill ${selectedCurrency === code ? 'active' : ''}`}
                onClick={() => onSelectCurrency(code)}
                disabled={loadingApi}
              >
                {code}
              </button>
            ))}
          </div>
          {/* Presentation/viva mein API error aur Retry workflow dikhane ka toggle button */}
          <button
            type="button"
            className={`demo-toggle-btn ${simulateFailure ? 'active' : ''}`}
            onClick={toggleSimulateFailure}
            title="Toggle simulated API failure for demonstration"
          >
            {simulateFailure ? 'Failure Mode ON' : 'Live API Mode'}
          </button>
        </div>
      </div>

      {/* State 1: API loading spinner */}
      {loadingApi && (
        <div className="api-loader" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true"></div>
          <span>Fetching live FX &amp; market rates from REST API...</span>
        </div>
      )}

      {/* State 2: API error card with Retry button */}
      {!loadingApi && errorApi && (
        <div className="api-error-card" role="alert">
          <div className="api-error-content">
            <span className="api-error-icon" aria-hidden="true">
              <AlertTriangle size={20} />
            </span>
            <div>
              <div className="api-error-title">Failed to Fetch Market Data</div>
              <div className="api-error-msg">{errorApi}</div>
            </div>
          </div>
          <Button4 variant="outline" onClick={retry} isLoading={loadingApi} icon={<RefreshCw size={14} />}>Retry</Button4>
        </div>
      )}

      {/* State 3: Empty state jab API se koi rate ya tier na mile */}
      {!loadingApi && !errorApi && (isEmptyApi || (invData && invData.length === 0)) && (
        <div className="api-empty-card">
          <p>No investment recommendations or exchange rates are currently available.</p>
          <Button4 variant="outline" onClick={retry} icon={<RefreshCw size={14} />}>Reload Rates</Button4>
        </div>
      )}

      {/* State 4: Success state — 3 risk tiers ke SIP aur estimated returns render karna */}
      {!loadingApi && !errorApi && !isEmptyApi && invData && invData.length > 0 && (
        <>
          <p style={{ color: 'var(--gd-muted)', fontSize: '14px', marginBottom: '20px' }}>
            Based on live FX rates, invest monthly in <strong>{selectedCurrency}</strong> to reach your remaining{' '}
            <strong>{formatInSelectedCurrency(remaining)}</strong> in {monthsRemaining} months.
          </p>
          <div className="investment-cards">
            {invData.map((inv) => {
              const monthlyPmt = calculateRequiredMonthly(inv.rate)
              const totalReturns = calculateTotalReturn(monthlyPmt)
              return (
                <article key={inv.name} className="inv-card">
                  <div className={`inv-badge ${inv.type}`}>
                    {inv.type === 'low' ? 'Low Risk' : inv.type === 'medium' ? 'Moderate Risk' : 'High Risk'}
                  </div>
                  <div className="inv-card-title">{inv.name}</div>
                  <div className="inv-rate">
                    {inv.displayRate} <span style={{ fontSize: '14px', color: 'var(--gd-muted)', fontWeight: '400' }}>p.a.</span>
                  </div>
                  <div className="inv-detail">
                    <span>Monthly SIP:</span>
                    <span>{formatInSelectedCurrency(monthlyPmt)}</span>
                  </div>
                  <div className="inv-detail">
                    <span>Est. Returns:</span>
                    <span style={{ color: 'var(--gd-teal)' }}>+{formatInSelectedCurrency(totalReturns)}</span>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
})

export default InvestmentRecommendations4
