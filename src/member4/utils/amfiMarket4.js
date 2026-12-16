// Shared live AMFI mutual fund fetcher (api.mfapi.in) usable in both Node servers and browser deployments
const DEFAULT_TIMEOUT_MS = 10_000

export function parseAmfiDate(dateStr) {
  const [day, month, year] = String(dateStr || '').split('-').map(Number)
  if (!day || !month || !year) return null
  return new Date(year, month - 1, day)
}

export function computeCagr(latestValue, pastValue, years) {
  if (!latestValue || !pastValue || pastValue <= 0 || years <= 0) return null
  return Math.pow(latestValue / pastValue, 1 / years) - 1
}

export async function fetchJsonWithTimeout(url, { timeoutMs = DEFAULT_TIMEOUT_MS, headers = {}, signal } = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const onParentAbort = () => controller.abort()
  if (signal) {
    if (signal.aborted) controller.abort()
    else signal.addEventListener('abort', onParentAbort, { once: true })
  }

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    })
    if (!res.ok) {
      throw new Error(`Upstream market API returned HTTP ${res.status} for ${url}`)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', onParentAbort)
  }
}

export async function fetchAmfiTier(schemeCode, config, options = {}) {
  const payload = await fetchJsonWithTimeout(`https://api.mfapi.in/mf/${schemeCode}`, options)
  const entries = payload?.data
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error(`No NAV data returned for AMFI scheme ${schemeCode}`)
  }

  const latest = entries[0]
  const latestNav = Number(latest.nav)
  const latestDate = parseAmfiDate(latest.date)
  if (!latestNav || !latestDate) {
    throw new Error(`Invalid latest NAV for AMFI scheme ${schemeCode}`)
  }

  const yearsLookback = config.yearsLookback || 3
  const targetDate = new Date(latestDate)
  targetDate.setFullYear(targetDate.getFullYear() - yearsLookback)

  const pastEntry = entries.find((entry) => {
    const d = parseAmfiDate(entry.date)
    return d && d <= targetDate
  }) || entries[entries.length - 1]

  const pastDate = parseAmfiDate(pastEntry.date)
  const actualYears = pastDate
    ? Math.max((latestDate - pastDate) / (365.25 * 24 * 60 * 60 * 1000), 0.25)
    : yearsLookback

  const annualRate = computeCagr(latestNav, Number(pastEntry.nav), actualYears)
  if (annualRate === null) {
    throw new Error(`Could not compute CAGR for AMFI scheme ${schemeCode}`)
  }

  return {
    id: `amfi-${schemeCode}`,
    name: config.name,
    schemeName: payload?.meta?.scheme_name || config.name,
    type: config.type,
    rate: annualRate,
    displayRate: `${(annualRate * 100).toFixed(2)}%`,
    sourceLabel: `AMFI Live · ${yearsLookback}Y CAGR`,
    liveMetric: `NAV ₹${latestNav.toLocaleString('en-IN', { maximumFractionDigits: 2 })} (${latest.date})`,
  }
}

async function fetchAmfiBenchmarkChip(schemeCode, label, options = {}) {
  const payload = await fetchJsonWithTimeout(`https://api.mfapi.in/mf/${schemeCode}`, options)
  const entries = payload?.data
  if (!Array.isArray(entries) || entries.length < 2) return null

  const latestNav = Number(entries[0]?.nav)
  const prevNav = Number(entries[1]?.nav)
  if (!latestNav || !prevNav) return null

  return {
    symbol: `AMFI-${schemeCode}`,
    label,
    price: latestNav,
    changePercent: ((latestNav - prevNav) / prevNav) * 100,
    exchange: 'AMFI',
  }
}

export async function fetchAmfiFallbackMarketData(options = {}) {
  const [liquidTier, flexiTier, midcapTier, niftyIndex, sensexIndex] = await Promise.all([
    fetchAmfiTier(119091, {
      name: 'HDFC Liquid Fund (Direct)',
      type: 'low',
      yearsLookback: 3,
    }, options),
    fetchAmfiTier(122639, {
      name: 'Parag Parikh Flexi Cap (Direct)',
      type: 'medium',
      yearsLookback: 3,
    }, options),
    fetchAmfiTier(147622, {
      name: 'Motilal Oswal Nifty Midcap 150 (Direct)',
      type: 'high',
      yearsLookback: 5,
    }, options),
    fetchAmfiBenchmarkChip(120716, 'NIFTY 50 Index NAV', options).catch(() => null),
    fetchAmfiBenchmarkChip(119065, 'BSE SENSEX Index NAV', options).catch(() => null),
  ])

  return {
    currency: 'INR',
    fetchedAt: new Date().toISOString(),
    indices: [niftyIndex, sensexIndex].filter(Boolean),
    tiers: [liquidTier, flexiTier, midcapTier],
  }
}
