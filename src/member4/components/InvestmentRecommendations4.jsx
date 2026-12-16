// Lazy-loaded component showing live Indian Stock Market (NSE/BSE) & AMFI Mutual Fund recommendations in INR
import React, { memo } from 'react'
import { AlertTriangle, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react'
import Button4 from './Button4'

const InvestmentRecommendations4 = memo(function InvestmentRecommendations4({
  invData,
  indices = [],
  fetchedAt,
  formatInSelectedCurrency,
  loadingApi,
  errorApi,
  isEmptyApi,
  refresh,
  calculateRequiredMonthly,
  calculateTotalReturn,
  remaining,
  monthsRemaining
}) {
  const formattedTime = fetchedAt
    ? new Date(fetchedAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : ''

  return (
    <section className="investment-section" aria-labelledby="m4-investment-heading">
      <div className="investment-header">
        <div>
          <h3 id="m4-investment-heading">Indian Market Investment Recommendations (INR)</h3>
          {formattedTime && !errorApi && (
            <p className="fx-rate-caption">
              Live NSE/BSE &amp; AMFI Data · Updated {formattedTime}
            </p>
          )}
        </div>
        <div className="api-header-actions">
          <button
            type="button"
            className="demo-toggle-btn"
            onClick={refresh}
            disabled={loadingApi}
            title="Refresh live Indian market quotes and mutual fund NAVs"
          >
            <RefreshCw size={13} style={{ marginRight: '6px', verticalAlign: '-2px' }} aria-hidden="true" />
            {loadingApi ? 'Refreshing...' : 'Refresh Live Data'}
          </button>
        </div>
      </div>

      {!loadingApi && !errorApi && indices.length > 0 && (
        <div className="indian-indices-strip" aria-label="Live Indian stock market indices">
          {indices.map((idx) => {
            const isUp = idx.changePercent >= 0
            return (
              <div key={idx.symbol} className="index-chip">
                <span className="index-chip-label">{idx.label}</span>
                <span className="index-chip-price">
                  {Number(idx.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </span>
                <span className={`index-chip-chg ${isUp ? 'up' : 'down'}`}>
                  {isUp ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
                  {isUp ? '+' : ''}{Number(idx.changePercent).toFixed(2)}%
                </span>
              </div>
            )
          })}
        </div>
      )}

      {loadingApi && (
        <div className="api-loader" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true"></div>
          <span>Fetching live NSE/BSE quotes &amp; AMFI mutual fund NAVs...</span>
        </div>
      )}

      {!loadingApi && errorApi && (
        <div className="api-error-card" role="alert">
          <div className="api-error-content">
            <span className="api-error-icon" aria-hidden="true">
              <AlertTriangle size={20} />
            </span>
            <div>
              <div className="api-error-title">Failed to Fetch Indian Market Data</div>
              <div className="api-error-msg">{errorApi}</div>
            </div>
          </div>
          <Button4 variant="outline" onClick={refresh} isLoading={loadingApi} icon={<RefreshCw size={14} />}>Retry</Button4>
        </div>
      )}

      {!loadingApi && !errorApi && (isEmptyApi || (invData && invData.length === 0)) && (
        <div className="api-empty-card">
          <p>No live Indian market data is currently available.</p>
          <Button4 variant="outline" onClick={refresh} icon={<RefreshCw size={14} />}>Reload Market Data</Button4>
        </div>
      )}

      {!loadingApi && !errorApi && !isEmptyApi && invData && invData.length > 0 && (
        <>
          <p style={{ color: 'var(--gd-muted)', fontSize: '14px', marginBottom: '20px' }}>
            Based on live Indian market &amp; AMFI CAGRs, invest monthly in <strong>INR (₹)</strong> to reach your remaining{' '}
            <strong>{formatInSelectedCurrency(remaining)}</strong> in {monthsRemaining} months.
          </p>
          <div className="investment-cards">
            {invData.map((inv) => {
              const monthlyPmt = calculateRequiredMonthly(inv.rate)
              const totalReturns = calculateTotalReturn(monthlyPmt)
              return (
                <article key={inv.id || inv.name} className="inv-card">
                  <div className={`inv-badge ${inv.type}`}>
                    {inv.type === 'low' ? 'Low Risk' : inv.type === 'medium' ? 'Moderate Risk' : 'High Risk'}
                  </div>
                  <div className="inv-card-title">{inv.name}</div>
                  <div className="inv-rate">
                    {inv.displayRate} <span style={{ fontSize: '14px', color: 'var(--gd-muted)', fontWeight: '400' }}>p.a.</span>
                  </div>
                  {(inv.sourceLabel || inv.liveMetric) && (
                    <div className="inv-submeta">
                      {inv.sourceLabel && <div>{inv.sourceLabel}</div>}
                      {inv.liveMetric && <div>{inv.liveMetric}</div>}
                    </div>
                  )}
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
