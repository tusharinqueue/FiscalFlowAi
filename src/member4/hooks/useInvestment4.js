// Ye custom hook live Frankfurter FX REST API se currency rates fetch karta hai
// Isme AbortController cleanup, loading spinner, empty state, error handling, aur demo failure toggle sab included hai
import { useState, useEffect, useCallback, useRef } from 'react'
import {
  INVESTMENT_TIERS,
  calculateMonthlySip,
  calculateEstimatedReturns,
  formatConvertedMoney
} from '../utils/investmentMath4'

// Public free REST API jo bina API key ke USD ke comparison mein INR, EUR aur GBP ke live rates deti hai
const FX_API_URL = 'https://api.frankfurter.app/latest?from=USD&to=INR,EUR,GBP'

export function useInvestment4(goal, monthsRemaining, isCompleted) {
  const [invData, setInvData] = useState(null)
  const [fxRates, setFxRates] = useState({ USD: 1 })
  const [rateDate, setRateDate] = useState('')
  const [selectedCurrency, setSelectedCurrency] = useState('USD')
  const [loadingApi, setLoadingApi] = useState(false)
  const [errorApi, setErrorApi] = useState(null)
  const [isEmptyApi, setIsEmptyApi] = useState(false)
  // Viva/demo ke time error aur retry UI dikhane ke liye manual failure mode toggle
  const [simulateFailure, setSimulateFailure] = useState(false)
  const abortRef = useRef(null)

  // Jab goal complete na ho aur kam se kam 1 month bacha ho tabhi API call karni hai
  const shouldFetch = Boolean(goal && !isCompleted && monthsRemaining > 0)

  // Ye async function live FX API call karne (ya demo failure simulate karne) ke liye use kiya hai, saath mein AbortController race condition rokta hai
  const fetchMarketData = useCallback(async (shouldFail = false) => {
    if (!shouldFetch) return

    // Agar koi purani request abhi chal rahi hai toh usko cancel kar do (race condition se bachne ke liye)
    if (abortRef.current) {
      abortRef.current.abort()
    }
    const controller = new AbortController()
    abortRef.current = controller

    setLoadingApi(true)
    setErrorApi(null)
    setIsEmptyApi(false)

    try {
      // Demo failure mode ON ho toh thoda wait karke 504 timeout error simulate karte hain
      if (shouldFail) {
        await new Promise((resolve) => setTimeout(resolve, 450))
        throw new Error('Market FX API Gateway Timeout (504): Simulated network failure for error-handling demo.')
      }

      // Real REST API call using fetch + AbortSignal
      const response = await fetch(FX_API_URL, {
        signal: controller.signal,
        headers: { Accept: 'application/json' }
      })

      if (!response.ok) {
        throw new Error(`REST API returned HTTP ${response.status} (${response.statusText || 'Request failed'}).`)
      }

      const payload = await response.json()
      const rates = payload?.rates

      // Agar API valid response de par rates object khali ho toh empty state dikhao
      if (!rates || Object.keys(rates).length === 0) {
        setInvData([])
        setIsEmptyApi(true)
        return
      }

      setFxRates({ USD: 1, ...rates })
      setRateDate(payload.date || '')
      setInvData(INVESTMENT_TIERS)
    } catch (err) {
      // Component unmount hone par abort error ko ignore karte hain
      if (err.name === 'AbortError') return
      setErrorApi(err.message || 'Unable to reach live financial rates API.')
      setInvData(null)
    } finally {
      if (!controller.signal.aborted) {
        setLoadingApi(false)
      }
    }
  }, [shouldFetch])

  // Initial mount par auto-fetch jab tak data, loading, error ya empty state set na ho
  useEffect(() => {
    if (shouldFetch && invData === null && !loadingApi && !errorApi && !isEmptyApi) {
      fetchMarketData(simulateFailure)
    }
  }, [shouldFetch, invData, loadingApi, errorApi, isEmptyApi, simulateFailure, fetchMarketData])

  // Unmount par ongoing fetch request cleanly abort kar dete hain
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort()
    }
  }, [])

  // Error card ke "Retry" button se dobara fetch chalane ke liye
  const retry = useCallback(() => {
    fetchMarketData(simulateFailure)
  }, [fetchMarketData, simulateFailure])

  // Live mode aur Simulated Failure mode ke beech switch karne ka handler (state update ke bahar fetch call karte hain taaki StrictMode mein double fetch na ho)
  const toggleSimulateFailure = useCallback(() => {
    const next = !simulateFailure
    setSimulateFailure(next)
    fetchMarketData(next)
  }, [simulateFailure, fetchMarketData])

  const goalCurrent = goal?.current
  const goalTarget = goal?.target

  // Diye gaye annual return rate ke hisab se monthly SIP kitni chahiye hogi
  const calculateRequiredMonthly = useCallback(
    (annualRate) => calculateMonthlySip(goalCurrent, goalTarget, annualRate, monthsRemaining),
    [goalCurrent, goalTarget, monthsRemaining]
  )

  // Investment se approximate kitna extra return milega
  const calculateTotalReturn = useCallback(
    (monthlyPmt) => calculateEstimatedReturns(goalCurrent, goalTarget, monthlyPmt, monthsRemaining),
    [goalCurrent, goalTarget, monthsRemaining]
  )

  // Selected currency (USD/INR/EUR/GBP) mein live FX rate ke saath amount format karna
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
