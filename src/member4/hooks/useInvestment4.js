// Custom hook fetching live Indian stock market (NSE/BSE) & AMFI mutual fund data in INR
import { useState, useEffect, useCallback, useRef } from 'react'
import {
  calculateMonthlySip,
  calculateEstimatedReturns,
  formatInr
} from '../utils/investmentMath4'
import { fetchAmfiFallbackMarketData } from '../utils/amfiMarket4'

const INDIAN_MARKET_API = '/api/market/indian'

function extractErrorMessage(errJson, fallback) {
  if (!errJson) return fallback
  if (typeof errJson === 'string') return errJson
  if (typeof errJson.error === 'string') return errJson.error
  if (typeof errJson.error?.message === 'string') return errJson.error.message
  if (typeof errJson.message === 'string') return errJson.message
  return fallback
}

async function fetchBackendMarketData(forceRefresh, signal) {
  const url = forceRefresh ? `${INDIAN_MARKET_API}?refresh=1` : INDIAN_MARKET_API
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' }
  })

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error(`Market API unavailable (received ${contentType || 'non-JSON response'}).`)
  }

  const payload = await response.json()
  if (!response.ok) {
    const fallback = `Market API returned HTTP ${response.status} (${response.statusText || 'Request failed'}).`
    throw new Error(extractErrorMessage(payload, fallback))
  }

  return payload
}

export function useInvestment4(goal, monthsRemaining, isCompleted) {
  const [invData, setInvData] = useState(null)
  const [indices, setIndices] = useState([])
  const [fetchedAt, setFetchedAt] = useState('')
  const [loadingApi, setLoadingApi] = useState(false)
  const [errorApi, setErrorApi] = useState(null)
  const [isEmptyApi, setIsEmptyApi] = useState(false)
  const abortRef = useRef(null)

  const shouldFetch = Boolean(goal && !isCompleted && monthsRemaining > 0)

  const fetchMarketData = useCallback(async (forceRefresh = false) => {
    if (!shouldFetch) return

    if (abortRef.current) {
      abortRef.current.abort()
    }
    const controller = new AbortController()
    abortRef.current = controller

    setLoadingApi(true)
    setErrorApi(null)
    setIsEmptyApi(false)

    try {
      let payload
      try {
        payload = await fetchBackendMarketData(forceRefresh, controller.signal)
      } catch (backendErr) {
        if (backendErr.name === 'AbortError') throw backendErr
        // Deployed static builds lack /api/market/indian middleware; fall back to direct CORS-enabled AMFI API
        payload = await fetchAmfiFallbackMarketData({ signal: controller.signal })
      }

      const tiers = payload?.tiers
      if (!Array.isArray(tiers) || tiers.length === 0) {
        setInvData([])
        setIndices([])
        setIsEmptyApi(true)
        return
      }

      setInvData(tiers)
      setIndices(Array.isArray(payload.indices) ? payload.indices : [])
      setFetchedAt(payload.fetchedAt || '')
    } catch (err) {
      if (err.name === 'AbortError') return
      const msg = typeof err?.message === 'string' && err.message !== '[object Object]'
        ? err.message
        : 'Unable to reach live Indian market data API.'
      setErrorApi(msg)
      setInvData(null)
      setIndices([])
    } finally {
      if (!controller.signal.aborted) {
        setLoadingApi(false)
      }
    }
  }, [shouldFetch])

  useEffect(() => {
    if (shouldFetch && invData === null && !loadingApi && !errorApi && !isEmptyApi) {
      fetchMarketData(false)
    }
  }, [shouldFetch, invData, loadingApi, errorApi, isEmptyApi, fetchMarketData])

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        abortRef.current.abort()
        abortRef.current = null
      }
      setLoadingApi(false)
    }
  }, [])

  const refresh = useCallback(() => {
    fetchMarketData(true)
  }, [fetchMarketData])

  const goalCurrent = goal?.current
  const goalTarget = goal?.target

  const calculateRequiredMonthly = useCallback(
    (annualRate) => calculateMonthlySip(goalCurrent, goalTarget, annualRate, monthsRemaining),
    [goalCurrent, goalTarget, monthsRemaining]
  )

  const calculateTotalReturn = useCallback(
    (monthlyPmt) => calculateEstimatedReturns(goalCurrent, goalTarget, monthlyPmt, monthsRemaining),
    [goalCurrent, goalTarget, monthsRemaining]
  )

  const formatInSelectedCurrency = useCallback(
    (inrAmount, fractionDigits = 0) => formatInr(inrAmount, fractionDigits),
    []
  )

  return {
    invData,
    indices,
    fetchedAt,
    formatInSelectedCurrency,
    loadingApi,
    errorApi,
    isEmptyApi,
    refresh,
    calculateRequiredMonthly,
    calculateTotalReturn
  }
}
