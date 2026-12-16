// Fetches live Indian Mutual Fund NAVs (AMFI via mfapi.in) and NSE/BSE market data (Yahoo Finance) in INR
import { computeCagr, fetchAmfiTier, fetchJsonWithTimeout } from '../utils/amfiMarket4.js'

const CACHE_TTL_MS = 5 * 60 * 1000
const YAHOO_HEADERS = { 'User-Agent': 'Mozilla/5.0 (compatible; FiscalFlowAI/1.0)' }

let cachedSnapshot = null
let cachedAt = 0

async function fetchYahooChart(symbol, range = '5y', interval = '1mo') {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}`
  const payload = await fetchJsonWithTimeout(url, { headers: YAHOO_HEADERS })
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
    fetchAmfiTier(119091, {
      name: 'HDFC Liquid Fund (Direct)',
      type: 'low',
      yearsLookback: 3,
    }),
    fetchAmfiTier(122639, {
      name: 'Parag Parikh Flexi Cap (Direct)',
      type: 'medium',
      yearsLookback: 3,
    }),
    // Fall back to AMFI Nifty Midcap 150 Index Fund if Yahoo Finance rate-limits cloud IPs
    fetchNseEtfTier('MID150BEES.NS', {
      name: 'NIFTY Midcap 150 ETF (NSE)',
      type: 'high',
    }).catch(() =>
      fetchAmfiTier(147622, {
        name: 'Motilal Oswal Nifty Midcap 150 (Direct)',
        type: 'high',
        yearsLookback: 5,
      })
    ),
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
