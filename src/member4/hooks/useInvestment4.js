// Async REST API hook fetching live FX rates (Frankfurter API) with AbortController, loading, empty, error & retry states
import { useState, useEffect, useCallback, useRef } from 'react'
import {
  INVESTMENT_TIERS,
  calculateMonthlySip,
  calculateEstimatedReturns,
  formatConvertedMoney
} from '../utils/investmentMath4'

const FX_API_URL = 'https://api.frankfurter.app/latest?from=USD&to=INR,EUR,GBP'

export function useInvestment4(goal, monthsRemaining, isCompleted) {
  const [invData, setInvData] = useState(null)
  const [fxRates, setFxRates] = useState({ USD: 1 })
  const [rateDate, setRateDate] = useState('')
  const [selectedCurrency, setSelectedCurrency] = useState('USD')
  const [loadingApi, setLoadingApi] = useState(false)
  const [errorApi, setErrorApi] = useState(null)
  const [isEmptyApi, setIsEmptyApi] = useState(false)
  const [simulateFailure, setSimulateFailure] = useState(false)
  const abortRef = useRef(null)

  const shouldFetch = Boolean(goal && !isCompleted && monthsRemaining > 0)

  const fetchMarketData = useCallback(async (shouldFail = false) => {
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
      if (shouldFail) {
        await new Promise((resolve) => setTimeout(resolve, 450))
        throw new Error('Market FX API Gateway Timeout (504): Simulated network failure for error-handling demo.')
      }

      const response = await fetch(FX_API_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      })

      if (!response.ok) {
        throw new Error(`REST API returned HTTP ${response.status} (${response.statusText || 'Request failed'}).`)
      }

      const payload = await response.json()
      const rates = payload?.rates

      if (!rates || Object.keys(rates).length === 0) {
        setInvData([])
        setIsEmptyApi(true)
        return
      }

      setFxRates({ USD: 1, ...rates })
      setRateDate(payload.date || '')
      setInvData(INVESTMENT_TIERS)
    } catch (err) {
      if (err.name === 'AbortError') return
      setErrorApi(err.message || 'Unable to reach live financial rates API.')
      setInvData(null)
    } finally {
      if (!controller.signal.aborted) {
        setLoadingApi(false)
      }
    }
  }, [shouldFetch])

  useEffect(() => {
    if (shouldFetch && invData === null && !loadingApi && !errorApi && !isEmptyApi) {
      fetchMarketData(simulateFailure)
    }
  }, [shouldFetch, invData, loadingApi, errorApi, isEmptyApi, simulateFailure, fetchMarketData])

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort()
    }
  }, [])

  const retry = useCallback(() => {
    fetchMarketData(simulateFailure)
  }, [fetchMarketData, simulateFailure])

  const toggleSimulateFailure = useCallback(() => {
    setSimulateFailure((prev) => {
      const next = !prev
      fetchMarketData(next)
      return next
    })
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
    (usdAmount, fractionDigits = 0) => formatConvertedMoney(usdAmount, selectedCurrency, fxRates, fractionDigits),
    [selectedCurrency, fxRates]
  )

  return {
    invData,
    fxRates,
    rateDate,
    selectedCurrency,
    setSelectedCurrency,
    formatInSelectedCurrency,
    loadingApi,
    errorApi,
    isEmptyApi,
    retry,
    simulateFailure,
    toggleSimulateFailure,
    calculateRequiredMonthly,
    calculateTotalReturn
  }
}
