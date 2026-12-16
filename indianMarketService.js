// Fetches live Indian Mutual Fund NAVs (AMFI via mfapi.in) and NSE/BSE market data (Yahoo Finance) in INR
const CACHE_TTL_MS = 5 * 60 * 1000
const REQUEST_TIMEOUT_MS = 10_000

let cachedSnapshot = null
let cachedAt = 0

function parseAmfiDate(dateStr) {
  const [day, month, year] = String(dateStr || '').split('-').map(Number)
  if (!day || !month || !year) return null
  return new Date(year, month - 1, day)
}

function computeCagr(latestValue, pastValue, years) {
  if (!latestValue || !pastValue || pastValue <= 0 || years <= 0) return null
  return Math.pow(latestValue / pastValue, 1 / years) - 1
}

async function fetchJsonWithTimeout(url, headers = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; FiscalFlowAI/1.0)',
        ...headers,
      },
    })
    if (!res.ok) {
      throw new Error(`Upstream market API returned HTTP ${res.status} for ${url}`)
    }
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}

async function fetchMutualFundTier(schemeCode, config) {
  const payload = await fetchJsonWithTimeout(`https://api.mfapi.in/mf/${schemeCode}`)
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

async function fetchYahooChart(symbol, range = '5y', interval = '1mo') {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`
  const payload = await fetchJsonWithTimeout(url)
  const result = payload?.chart?.result?.[0]
  if (!result?.meta?.regularMarketPrice) {
    throw new Error(`No market quote returned for ${symbol}`)
  }
  return result
}

async function fetchNseEtfTier(symbol, config) {
  const result = await fetchYahooChart(symbol, '5y', '1mo')
  const meta = result.meta
  const closes = (result.indicators?.quote?.[0]?.close || []).filter((v) => typeof v === 'number' && v > 0)
  const latestPrice = Number(meta.regularMarketPrice)
  const firstClose = closes[0]

  const timestamps = result.timestamp || []
  const actualYears = timestamps.length >= 2
    ? Math.max((timestamps[timestamps.length - 1] - timestamps[0]) / (365.25 * 24 * 60 * 60), 1)
    : 5

  const annualRate = computeCagr(latestPrice, firstClose, actualYears)
  if (annualRate === null) {
    throw new Error(`Could not compute CAGR for ${symbol}`)
  }

  const chgPct = Number(meta.regularMarketChangePercent || 0)
  const chgSign = chgPct >= 0 ? '+' : ''

  return {
    id: `nse-${symbol}`,
    name: config.name,
    schemeName: meta.longName || meta.shortName || config.name,
    type: config.type,
    rate: annualRate,
    displayRate: `${(annualRate * 100).toFixed(2)}%`,
    sourceLabel: 'NSE Live · 5Y CAGR',
    liveMetric: `₹${latestPrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })} (${chgSign}${chgPct.toFixed(2)}%)`,
  }
}

async function fetchIndexQuote(symbol, label) {
  const result = await fetchYahooChart(symbol, '5d', '1d')
  const meta = result.meta
  const price = Number(meta.regularMarketPrice)
  const changePercent = Number(meta.regularMarketChangePercent || 0)
  return {
    symbol,
    label,
    price,
    changePercent,
    exchange: meta.fullExchangeName || 'NSE',
  }
}

export async function getLiveIndianMarketData({ forceRefresh = false } = {}) {
  const now = Date.now()
  if (!forceRefresh && cachedSnapshot && now - cachedAt < CACHE_TTL_MS) {
    return cachedSnapshot
  }

  const [liquidTier, flexiTier, midcapTier, nifty50, sensex, niftyBank] = await Promise.all([
    fetchMutualFundTier(119091, {
      name: 'HDFC Liquid Fund (Direct)',
      type: 'low',
      yearsLookback: 3,
    }),
    fetchMutualFundTier(122639, {
      name: 'Parag Parikh Flexi Cap (Direct)',
      type: 'medium',
      yearsLookback: 3,
    }),
    fetchNseEtfTier('MID150BEES.NS', {
      name: 'NIFTY Midcap 150 ETF (NSE)',
      type: 'high',
    }),
    fetchIndexQuote('^NSEI', 'NIFTY 50').catch(() => null),
    fetchIndexQuote('^BSESN', 'SENSEX').catch(() => null),
    fetchIndexQuote('^NSEBANK', 'NIFTY BANK').catch(() => null),
  ])

  const snapshot = {
    currency: 'INR',
    fetchedAt: new Date().toISOString(),
    indices: [nifty50, sensex, niftyBank].filter(Boolean),
    tiers: [liquidTier, flexiTier, midcapTier],
  }

  cachedSnapshot = snapshot
  cachedAt = now
  return snapshot
}
