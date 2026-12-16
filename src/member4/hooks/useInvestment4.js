// Custom hook fetching live Indian stock market (NSE/BSE) & AMFI mutual fund data in INR
import { useState, useEffect, useCallback, useRef } from 'react'
import {
  calculateMonthlySip,
  calculateEstimatedReturns,
  formatInr
} from '../utils/investmentMath4'

const INDIAN_MARKET_API = '/api/market/indian'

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
      const url = forceRefresh ? `${INDIAN_MARKET_API}?refresh=1` : INDIAN_MARKET_API
      const response = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      })

      if (!response.ok) {
        let message = `Market API returned HTTP ${response.status} (${response.statusText || 'Request failed'}).`
        try {
          const errJson = await response.json()
          if (errJson?.error) message = errJson.error
        } catch {
          // Ignore non-JSON error bodies
        }
        throw new Error(message)
      }

      const payload = await response.json()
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
      setErrorApi(err.message || 'Unable to reach live Indian market data API.')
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
