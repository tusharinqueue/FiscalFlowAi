// Transactions1.jsx – Full Transactions page for FiscalFlow AI (Member 1)
// All logic is in this one file: Add, Edit, Delete, localStorage, validation, Export

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import {
  AlertTriangle,
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Inbox,
  Pencil,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { CategoryIcon } from '../../components/ui/category-icon'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  fetchTransactions,
  addTransaction,
  updateTransaction,
  deleteTransaction,
  clearOperationStatus,
  selectTransactions,
  selectTransactionsLoading,
  selectTransactionsError,
  selectOperationStatus,
  selectOperationError,
} from '../../redux/transactionsSlice'
import {
  getCategoryBudgets,
  updateCategoryBudgets,
} from '../services/transactionAPI'
import {
  analyseAllTransactionsWithAI,
  analyseTransactionWithAI,
  explainUnusualSpendingWithAI,
} from '../services/aiAPI'
import {
  detectUnusualSpending,
  calculateBudgetImpact,
  getAvailableExpenseMonths,
  getCategorySpendingBreakdown,
} from '../utils/transactionInsights'
import '../styles/theme1.css'
import '../styles/txnpage1.css'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'highest', label: 'Highest amount' },
  { value: 'lowest', label: 'Lowest amount' },
]

// Constants  
// The key we use to save/load transactions from localStorage is imported from transactionsSlice


// List of categories the user can choose from
const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Bills', 'Salary', 'Other']

// A blank form – used when opening the Add form
const EMPTY_FORM = {
  title: '',
  amount: '',
  type: 'expense',
  category: '',
  date: '',
  description: ''
}

// Harmonized spatial palette for Category-wise Spending pie chart
const CATEGORY_CHART_COLORS = {
  Food: '#f1be58',
  Transport: '#3a9381',
  Shopping: '#e07a5f',
  Entertainment: '#8174a0',
  Bills: '#c9563c',
  Other: '#6f9c88',
}

// ── Export modal defaults ──────────────────────────────────────────
const EXPORT_FORM_DEFAULT = {
  format: 'csv',        // 'csv' | 'pdf'
  typeFilter: 'all',    // 'all' | 'income' | 'expense'
  dateRange: 'all',     // 'all' | 'custom'
  startDate: '',
  endDate: '',
}

export default function Transactions1() {

  //  State   

  // Redux hooks: dispatch for sending actions, useSelector for accessing Redux state
  const dispatch = useDispatch()
  const transactions = useSelector(selectTransactions)
  const loading = useSelector(selectTransactionsLoading)
  const error = useSelector(selectTransactionsError)
  const operationStatus = useSelector(selectOperationStatus)
  const operationError = useSelector(selectOperationError)
  const isMutating = operationStatus === 'pending'

  // showModal: true = the Add/Edit form is visible, false = it is hidden
  const [showModal, setShowModal] = useState(false)

  // editingId: stores the id of the transaction being edited.
  // If null, we are adding a new transaction.
  const [editingId, setEditingId] = useState(null)

  // ── React Form Handling State (Controlled Components) ──────────
  // form: holds the current values of every input in the form (single source of truth)
  const [form, setForm] = useState(EMPTY_FORM)

  // errors: field-specific validation error messages { title, amount, category, date, type }
  const [errors, setErrors] = useState({})

  // touched: tracks fields visited by the user to show onBlur validation feedback
  const [touched, setTouched] = useState({})

  // formError: top-level form error banner summary
  const [formError, setFormError] = useState('')


  // ── Search / Filter / Sort state ─────────────────────────────
  // searchQuery: what the user has typed in the search bar
  const [searchQuery, setSearchQuery] = useState('')

  // typeFilter: which type to show – 'all' | 'income' | 'expense'
  const [typeFilter, setTypeFilter] = useState('all')

  // sortOrder: how to order the visible rows
  const [sortOrder, setSortOrder] = useState('newest')

  // selectedTxn: the transaction object shown in the detail drawer.
  // null = drawer is closed. Set to a transaction object to open it.
  const [selectedTxn, setSelectedTxn] = useState(null)

  // ── Category Budgets & AI Insights state ──────────────────────
  const [categoryBudgets, setCategoryBudgets] = useState({})
  const [showBudgetModal, setShowBudgetModal] = useState(false)
  const [budgetForm, setBudgetForm] = useState({})
  const [budgetSaving, setBudgetSaving] = useState(false)

  const [aiAnalysis, setAiAnalysis] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')

  const [unusualAiText, setUnusualAiText] = useState('')
  const [unusualAiLoading, setUnusualAiLoading] = useState(false)
  const [unusualAiError, setUnusualAiError] = useState('')

  const [overallAiAnalysis, setOverallAiAnalysis] = useState('')
  const [overallAiLoading, setOverallAiLoading] = useState(false)
  const [overallAiError, setOverallAiError] = useState('')

  // Month filter for the Category-wise Spending pie chart ('all' or 'YYYY-MM')
  const [chartMonth, setChartMonth] = useState('all')

  // ── Export modal state ────────────────────────────────────────────
  const [showExportModal, setShowExportModal] = useState(false)
  const [exportForm, setExportForm] = useState(EXPORT_FORM_DEFAULT)
  const [exportError, setExportError] = useState('')
  const [exportLoading, setExportLoading] = useState(false)
  const [exportSuccess, setExportSuccess] = useState('')


  // Fetch transactions and category budgets from json-server REST API on mount
  useEffect(() => {
    dispatch(fetchTransactions())
    getCategoryBudgets()
      .then((data) => setCategoryBudgets(data))
      .catch(() => {
        // Gracefully handle missing budgets endpoint
        setCategoryBudgets({})
      })
  }, [dispatch])

  // Reset AI insight state whenever the user opens a different transaction
  useEffect(() => {
    setAiAnalysis('')
    setAiError('')
    setAiLoading(false)
    setUnusualAiText('')
    setUnusualAiError('')
    setUnusualAiLoading(false)
  }, [selectedTxn?.id])



  //   Close the detail drawer when Escape is pressed  
  // The dependency array [selectedTxn] means this effect re-runs every time
  // selectedTxn changes.  When the drawer opens we attach the listener; the
  // cleanup return removes it when the drawer closes or the component unmounts
  // – this prevents a memory leak from stale event listeners.
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') setSelectedTxn(null)
    }
    if (selectedTxn) document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [selectedTxn])


  // Summary calculations memoized so modal typing doesn't recompute totals
  const { totalIncome, totalExpense, balance } = useMemo(() => {
    let income = 0
    let expense = 0
    for (const t of transactions) {
      if (t.type === 'income') income += t.amount
      else if (t.type === 'expense') expense += t.amount
    }
    return { totalIncome: income, totalExpense: expense, balance: income - expense }
  }, [transactions])

  // Category-wise Spending Breakdown (memoized for Recharts)
  const availableExpenseMonths = useMemo(
    () => getAvailableExpenseMonths(transactions),
    [transactions],
  )
  const {
    totalExpenditure: chartTotalExpenditure,
    items: categoryChartData,
  } = useMemo(
    () => getCategorySpendingBreakdown(transactions, chartMonth),
    [transactions, chartMonth],
  )

  // Filtered + sorted transactions memoized on dependencies
  const displayedTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return transactions
      .filter(txn => typeFilter === 'all' || txn.type === typeFilter)
      .filter(txn => txn.title.toLowerCase().includes(q))
      .slice()
      .sort((a, b) => {
        if (sortOrder === 'newest') return new Date(b.date) - new Date(a.date)
        if (sortOrder === 'oldest') return new Date(a.date) - new Date(b.date)
        if (sortOrder === 'highest') return b.amount - a.amount
        if (sortOrder === 'lowest') return a.amount - b.amount
        return 0
      })
  }, [transactions, typeFilter, searchQuery, sortOrder])

  // True when the user has typed something or selected a filter
  const hasActiveFilters = searchQuery.trim() !== '' || typeFilter !== 'all'

  // Reset all search/filter/sort controls to defaults
  const clearFilters = useCallback(() => {
    setSearchQuery('')
    setTypeFilter('all')
    setSortOrder('newest')
  }, [])


  // ── Form Validation Rules ─────────────────────────────────────
  // Validates form fields and returns an errors object mapping field names to error messages.
  function validate(values) {
    const errs = {}

    // Title validation: required, non-empty after trim, minimum 2 characters
    if (!values.title || !values.title.trim()) {
      errs.title = 'Title is required.'
    } else if (values.title.trim().length < 2) {
      errs.title = 'Title must be at least 2 characters.'
    }

    // Amount validation: required, numeric, positive number
    if (values.amount === '' || values.amount === null || values.amount === undefined) {
      errs.amount = 'Amount is required.'
    } else if (isNaN(Number(values.amount)) || Number(values.amount) <= 0) {
      errs.amount = 'Amount must be greater than 0.'
    }

    // Type validation: must be 'income' or 'expense'
    if (!values.type) {
      errs.type = 'Please select Income or Expense.'
    }

    // Category validation: required
    if (!values.category) {
      errs.category = 'Please select a category.'
    }

    // Date validation: required, valid date format
    if (!values.date) {
      errs.date = 'Please select a date.'
    }

    return errs
  }


  // ── Controlled Form Change Handler ─────────────────────────────
  // Single handler for all text, number, and select inputs using computed property name [e.target.name]
  function handleFormChange(e) {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))

    // Clear field-level error as user starts typing to provide responsive feedback
    if (errors[name]) {
      setErrors(prev => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    }
    if (formError) setFormError('')
  }


  // ── OnBlur Handler (Touch Validation) ──────────────────────────
  // Validates individual field when the user tabs out or leaves the input
  function handleBlur(e) {
    const { name } = e.target
    setTouched(prev => ({ ...prev, [name]: true }))
    const fieldErrors = validate(form)
    if (fieldErrors[name]) {
      setErrors(prev => ({ ...prev, [name]: fieldErrors[name] }))
    }
  }


  // ── Type Toggle Handler ───────────────────────────────────────
  function handleTypeToggle(newType) {
    setForm(prev => ({ ...prev, type: newType }))
    if (errors.type) {
      setErrors(prev => {
        const next = { ...prev }
        delete next.type
        return next
      })
    }
  }


  // ── Open Form for ADDING a new transaction ────────────────────
  function openAddForm() {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setTouched({})
    setFormError('')
    setShowModal(true)
  }


  // ── Open Form for EDITING an existing transaction ─────────────
  function openEditForm(txn) {
    setEditingId(txn.id)
    setForm({
      title: txn.title,
      amount: String(txn.amount),
      type: txn.type,
      category: txn.category,
      date: txn.date,
      description: txn.description || '',
    })
    setErrors({})
    setTouched({})
    setFormError('')
    setShowModal(true)
  }


  // ── Close Modal & Reset Form State ────────────────────────────
  function closeModal() {
    setShowModal(false)
    setEditingId(null)
    setForm(EMPTY_FORM)
    setErrors({})
    setTouched({})
    setFormError('')
  }


  // ── Submit Handler (Controlled Form Submission & Validation) ──
  async function handleSubmit(e) {
    e.preventDefault() // 1. Stop default browser page reload

    // 2. Validate all fields
    const validationErrors = validate(form)

    if (Object.keys(validationErrors).length > 0) {
      // Mark all fields as touched to display field-level validation errors
      setErrors(validationErrors)
      setTouched({
        title: true,
        amount: true,
        type: true,
        category: true,
        date: true,
      })
      setFormError('Please resolve the highlighted errors before submitting.')
      return
    }

    // 3. Clear errors
    setErrors({})
    setFormError('')

    // 4. Dispatch async thunk to REST API via Redux store
    try {
      if (editingId) {
        await dispatch(
          updateTransaction({
            id: editingId,
            title: form.title.trim(),
            amount: parseFloat(form.amount),
            type: form.type,
            category: form.category,
            date: form.date,
            description: form.description.trim(),
          })
        ).unwrap()
      } else {
        const newTransaction = {
          title: form.title.trim(),
          amount: parseFloat(form.amount),
          type: form.type,
          category: form.category,
          date: form.date,
          description: form.description.trim(),
        }
        await dispatch(addTransaction(newTransaction)).unwrap()
      }

      closeModal() // Close modal and reset form only after API succeeds
    } catch (err) {
      setFormError(typeof err === 'string' ? err : err?.message || 'Operation failed. Please try again.')
    }
  }



  //   Delete a transaction  
  // We use a custom state for confirmation because window.confirm() is often
  // blocked by browser preview environments.
  const [itemToDelete, setItemToDelete] = useState(null)

  async function confirmDelete(id) {
    try {
      await dispatch(deleteTransaction(id)).unwrap()
      setItemToDelete(null)
    } catch {
      // Error state is stored in Redux (operationError) and displayed in the UI banner
    }
  }

  // ── Overall AI Analysis handler (for all transactions) ────────
  async function handleAnalyseAllTransactions() {
    if (overallAiLoading || transactions.length === 0) return
    setOverallAiLoading(true)
    setOverallAiError('')
    setOverallAiAnalysis('')

    const categoryBreakdown = {}
    const unusualItems = []
    transactions.forEach((txn) => {
      if (txn.type === 'expense') {
        const cat = txn.category || 'Other'
        categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + Number(txn.amount || 0)
        const unusual = detectUnusualSpending(txn, transactions)
        if (unusual.isUnusual) {
          unusualItems.push(`${txn.title} (₹${txn.amount} in ${cat})`)
        }
      }
    })

    const budgetWarnings = []
    Object.entries(categoryBreakdown).forEach(([cat, spent]) => {
      const budget = Number(categoryBudgets?.[cat])
      if (budget > 0 && spent >= budget * 0.8) {
        const pct = Math.round((spent / budget) * 100)
        budgetWarnings.push(`${cat}: ${pct}% of ₹${budget} budget used`)
      }
    })

    try {
      const result = await analyseAllTransactionsWithAI({
        totalIncome,
        totalExpense,
        balance,
        transactionCount: transactions.length,
        categoryBreakdown,
        unusualItems,
        budgetWarnings,
      })
      setOverallAiAnalysis(result)
    } catch (err) {
      setOverallAiError(err.message || 'Could not analyse transactions.')
    } finally {
      setOverallAiLoading(false)
    }
  }

  // ── AI Analyse handler (for selected transaction in drawer) ───
  async function handleAnalyseTransaction() {
    if (!selectedTxn || aiLoading) return
    setAiLoading(true)
    setAiError('')
    setAiAnalysis('')

    const unusual = detectUnusualSpending(selectedTxn, transactions)
    try {
      const result = await analyseTransactionWithAI({
        transaction: selectedTxn,
        totalMonthlyExpense: totalExpense,
        categoryAverage: unusual.categoryAverage || null,
        unusualMessage: unusual.message || null,
      })
      setAiAnalysis(result)
    } catch (err) {
      setAiError(err.message || 'Could not analyse transaction.')
    } finally {
      setAiLoading(false)
    }
  }

  // ── AI Unusual Pattern Explanation handler ────────────────────
  async function handleExplainUnusual(unusualInfo) {
    if (!selectedTxn || unusualAiLoading) return
    setUnusualAiLoading(true)
    setUnusualAiError('')
    try {
      const explanation = await explainUnusualSpendingWithAI({
        transaction: selectedTxn,
        categoryAverage: unusualInfo.categoryAverage,
        ratio: unusualInfo.ratio,
      })
      setUnusualAiText(explanation)
    } catch (err) {
      setUnusualAiError(err.message || 'Could not generate explanation.')
    } finally {
      setUnusualAiLoading(false)
    }
  }

  // ── Category Budget Modal handlers ────────────────────────────
  function openBudgetModal() {
    const initial = {}
    CATEGORIES.filter((c) => c !== 'Salary').forEach((cat) => {
      initial[cat] = categoryBudgets[cat] ? String(categoryBudgets[cat]) : ''
    })
    setBudgetForm(initial)
    setShowBudgetModal(true)
  }

  async function handleSaveBudgets(e) {
    e.preventDefault()
    setBudgetSaving(true)
    const cleaned = {}
    Object.entries(budgetForm).forEach(([cat, val]) => {
      const num = Number(val)
      cleaned[cat] = val !== '' && !Number.isNaN(num) && num > 0 ? num : 0
    })
    try {
      const saved = await updateCategoryBudgets(cleaned)
      setCategoryBudgets(saved)
      setShowBudgetModal(false)
    } catch {
      // Keep modal open if save fails
    } finally {
      setBudgetSaving(false)
    }
  }



  //    Helper: format a number as Indian Rupees  
  function formatCurrency(amount) {
    return '₹' + Number(amount).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })
  }

  //   Helper: format a date string into "23 Aug 2026"   
  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    })
  }


  // ── Export helpers ─────────────────────────────────────────────────

  /** Sanitise a cell value to prevent formula injection in CSV */
  function sanitiseCsvCell(value) {
    const str = String(value ?? '')
    // Escape internal double-quotes by doubling them, then wrap in quotes
    const escaped = str.replace(/"/g, '""')
    // Prefix potential injection starters
    const safe = /^[=+\-@\t\r]/.test(escaped) ? `'${escaped}` : escaped
    return `"${safe}"`
  }

  /** Format a plain numeric amount for CSV (no ₹ symbol, just number) */
  function formatAmountCsv(amount) {
    return Number(amount).toFixed(2)
  }

  /** Format a date string as DD/MM/YYYY for the report */
  function formatDateReport(dateStr) {
    if (!dateStr) return ''
    const d = new Date(dateStr)
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const yyyy = d.getFullYear()
    return `${dd}/${mm}/${yyyy}`
  }

  /**
   * Returns the subset of transactions that match the export form selections.
   * All filtering is done against the real `transactions` state (not displayedTransactions),
   * so pagination / current UI filters do not limit what gets exported.
   */
  function getExportTransactions() {
    return transactions
      .filter(t => {
        // Type filter
        if (exportForm.typeFilter !== 'all' && t.type !== exportForm.typeFilter) return false
        // Date range filter
        if (exportForm.dateRange === 'custom') {
          const txDate = new Date(t.date)
          if (exportForm.startDate) {
            const start = new Date(exportForm.startDate)
            if (txDate < start) return false
          }
          if (exportForm.endDate) {
            const end = new Date(exportForm.endDate)
            // Include the full end day
            end.setHours(23, 59, 59, 999)
            if (txDate > end) return false
          }
        }
        return true
      })
      // Sort newest first in the export
      .slice()
      .sort((a, b) => new Date(b.date) - new Date(a.date))
  }

  /** Build and trigger download of a CSV file */
  function generateCSV(rows) {
    const header = ['Date', 'Transaction Title', 'Category', 'Transaction Type', 'Amount (INR)']
    const csvRows = [
      header.map(sanitiseCsvCell).join(','),
      ...rows.map(t => [
        sanitiseCsvCell(formatDateReport(t.date)),
        sanitiseCsvCell(t.title),
        sanitiseCsvCell(t.category),
        sanitiseCsvCell(t.type === 'income' ? 'Income' : 'Expense'),
        sanitiseCsvCell(formatAmountCsv(t.amount)),
      ].join(','))
    ]
    const csvContent = csvRows.join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const today = new Date().toISOString().slice(0, 10)
    link.href = url
    link.download = `FiscalFlow_Transactions_${today}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  /** Build and trigger download of a PDF report (lazy-loads jsPDF only on export) */
  async function generatePDF(rows) {
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
      import('jspdf'),
      import('jspdf-autotable'),
    ])
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

    // ── Colour palette matching the app theme ─────────────────────
    const PURPLE    = [124, 58, 237]
    const DARK_BG   = [15, 17, 32]
    const LIGHT_ROW = [22, 24, 44]
    const ALT_ROW   = [18, 20, 38]
    const GREEN     = [16, 185, 129]
    const RED       = [239, 68, 68]
    const WHITE     = [232, 234, 246]
    const MUTED     = [138, 146, 176]

    const PAGE_W = doc.internal.pageSize.getWidth()
    const PAGE_H = doc.internal.pageSize.getHeight()
    const MARGIN = 14

    // ── Background fill ───────────────────────────────────────────
    doc.setFillColor(...DARK_BG)
    doc.rect(0, 0, PAGE_W, PAGE_H, 'F')

    // ── Header banner ─────────────────────────────────────────────
    doc.setFillColor(...PURPLE)
    doc.roundedRect(MARGIN, 12, PAGE_W - MARGIN * 2, 32, 4, 4, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(18)
    doc.setTextColor(...WHITE)
    doc.text('FiscalFlow AI', MARGIN + 8, 24)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(200, 190, 255)
    doc.text('Transaction History Report', MARGIN + 8, 31)

    // Report meta (top-right of banner)
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    doc.setFontSize(8)
    doc.setTextColor(200, 190, 255)
    doc.text(`Generated: ${today}`, PAGE_W - MARGIN - 2, 24, { align: 'right' })

    // Date range label
    let rangeLabel = 'All Time'
    if (exportForm.dateRange === 'custom') {
      const s = exportForm.startDate ? formatDateReport(exportForm.startDate) : 'Start'
      const e = exportForm.endDate   ? formatDateReport(exportForm.endDate)   : 'End'
      rangeLabel = `${s} – ${e}`
    }
    doc.text(`Period: ${rangeLabel}`, PAGE_W - MARGIN - 2, 31, { align: 'right' })

    // Type label
    const typeLabel = exportForm.typeFilter === 'all' ? 'All Transactions'
      : exportForm.typeFilter === 'income' ? 'Income Only' : 'Expenses Only'
    doc.text(`Filter: ${typeLabel}`, PAGE_W - MARGIN - 2, 37, { align: 'right' })

    // ── Summary section ───────────────────────────────────────────
    const exportIncome  = rows.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    const exportExpense = rows.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    const exportBalance = exportIncome - exportExpense

    const summaryY = 52
    const boxW = (PAGE_W - MARGIN * 2 - 9) / 4

    const summaryItems = [
      { label: 'Transactions', value: String(rows.length), color: WHITE },
      { label: 'Total Income',  value: formatCurrency(exportIncome),   color: GREEN },
      { label: 'Total Expenses', value: formatCurrency(exportExpense), color: RED },
      { label: 'Net Balance',   value: formatCurrency(exportBalance),  color: exportBalance >= 0 ? GREEN : RED },
    ]

    summaryItems.forEach((item, i) => {
      const bx = MARGIN + i * (boxW + 3)
      doc.setFillColor(...LIGHT_ROW)
      doc.roundedRect(bx, summaryY, boxW, 20, 3, 3, 'F')
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(7)
      doc.setTextColor(...MUTED)
      doc.text(item.label.toUpperCase(), bx + boxW / 2, summaryY + 6, { align: 'center' })
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...item.color)
      // Trim long currency strings
      const valText = doc.splitTextToSize(item.value, boxW - 4)
      doc.text(valText[0], bx + boxW / 2, summaryY + 14, { align: 'center' })
    })

    // ── Transaction table ─────────────────────────────────────────
    const tableBody = rows.map(t => [
      formatDateReport(t.date),
      t.title,
      t.category,
      t.type === 'income' ? 'Income' : 'Expense',
      (t.type === 'income' ? '+ ' : '- ') + formatCurrency(t.amount),
    ])

    autoTable(doc, {
      startY: summaryY + 26,
      margin: { left: MARGIN, right: MARGIN },
      head: [['Date', 'Title', 'Category', 'Type', 'Amount']],
      body: tableBody,
      theme: 'plain',
      styles: {
        font: 'helvetica',
        fontSize: 9,
        textColor: WHITE,
        cellPadding: { top: 4, bottom: 4, left: 5, right: 5 },
        overflow: 'linebreak',
        lineWidth: 0,
      },
      headStyles: {
        fillColor: PURPLE,
        textColor: WHITE,
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'left',
      },
      columnStyles: {
        0: { cellWidth: 26, halign: 'left' },
        1: { cellWidth: 'auto' },
        2: { cellWidth: 28 },
        3: { cellWidth: 22 },
        4: { cellWidth: 36, halign: 'right' },
      },
      alternateRowStyles: { fillColor: ALT_ROW },
      rowPageBreak: 'auto',
      showHead: 'everyPage',
      didParseCell(data) {
        // Colour the Type column
        if (data.section === 'body' && data.column.index === 3) {
          data.cell.styles.textColor = data.cell.raw === 'Income' ? GREEN : RED
        }
        // Colour the Amount column
        if (data.section === 'body' && data.column.index === 4) {
          data.cell.styles.textColor = data.cell.raw.startsWith('+') ? GREEN : RED
        }
      },
      willDrawPage(data) {
        // Redraw background on new pages
        doc.setFillColor(...DARK_BG)
        doc.rect(0, 0, PAGE_W, PAGE_H, 'F')
      },
      didDrawPage(data) {
        // Page number footer
        const pageCount = doc.internal.getNumberOfPages()
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(7)
        doc.setTextColor(...MUTED)
        doc.text(
          `Page ${data.pageNumber} of ${pageCount}`,
          PAGE_W / 2, PAGE_H - 8, { align: 'center' }
        )
        doc.text('FiscalFlow AI – Confidential', MARGIN, PAGE_H - 8)
      },
    })

    const todayStr = new Date().toISOString().slice(0, 10)
    doc.save(`FiscalFlow_Transactions_${todayStr}.pdf`)
  }

  /** Open the export modal and reset form */
  function openExportModal() {
    setExportForm(EXPORT_FORM_DEFAULT)
    setExportError('')
    setExportSuccess('')
    setShowExportModal(true)
  }

  /** Close the export modal */
  function closeExportModal() {
    setShowExportModal(false)
    setExportError('')
    setExportSuccess('')
    setExportLoading(false)
  }

  /** Handle field changes in the export form */
  function handleExportFormChange(e) {
    const { name, value } = e.target
    setExportForm(prev => ({ ...prev, [name]: value }))
    setExportError('')
    setExportSuccess('')
  }

  /** Validate export form and run the export */
  async function handleExport() {
    // Validate custom date range
    if (exportForm.dateRange === 'custom') {
      if (!exportForm.startDate && !exportForm.endDate) {
        setExportError('Please enter at least a start date or end date for the custom range.')
        return
      }
      if (exportForm.startDate && exportForm.endDate) {
        if (new Date(exportForm.startDate) > new Date(exportForm.endDate)) {
          setExportError('Start date cannot be later than the end date.')
          return
        }
      }
    }

    const rows = getExportTransactions()
    if (rows.length === 0) {
      setExportError('No transactions match your selected filters. Please adjust the options and try again.')
      return
    }

    setExportLoading(true)
    setExportError('')

    try {
      if (exportForm.format === 'csv') {
        generateCSV(rows)
      } else {
        await generatePDF(rows)
      }
      setExportSuccess(`${rows.length} transaction${rows.length !== 1 ? 's' : ''} exported successfully.`)
      // Auto-close after 1.6 s so the user sees the success message
      setTimeout(() => closeExportModal(), 1600)
    } catch (err) {
      console.error('Export failed:', err)
      setExportError('Export failed. Please try again.')
    } finally {
      setExportLoading(false)
    }
  }

  //   Render   
  return (
    <div className="t1-page">

      {/*Page header*/}
      <div className="t1-header">
        <div>
          <h1 className="t1-title">Transactions</h1>
          <p className="t1-subtitle">Track your income and expenses</p>
        </div>
        <div className="t1-header-actions">
          <button
            className="t1-btn-export"
            onClick={handleAnalyseAllTransactions}
            disabled={overallAiLoading || transactions.length === 0}
            aria-label="Analyse all transactions with AI"
          >
            <Sparkles size={15} aria-hidden="true" />
            {overallAiLoading ? 'Analysing…' : 'AI Insights'}
          </button>
          <button
            className="t1-btn-export"
            onClick={openBudgetModal}
            aria-label="Manage category budgets"
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            Budgets
          </button>
          <button
            className="t1-btn-export"
            onClick={openExportModal}
            aria-label="Export transactions"
          >
            <Download size={15} aria-hidden="true" />
            Export
          </button>
          <button className="t1-btn-add" onClick={openAddForm}>
            + Add Transaction
          </button>
        </div>
      </div>

      {/* ── Search, Filter & Sort controls ── */}
      {/* Only show these controls when there is at least one transaction */}
      {transactions.length > 0 && (
        <div className="t1-controls">

          {/* Search bar */}
          <div className="t1-search-wrap">
            <label htmlFor="t1-search" className="t1-visually-hidden">Search transactions</label>
            {/* Search icon (SVG so no extra library needed) */}
            <svg className="t1-search-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M9 3a6 6 0 100 12A6 6 0 009 3zM1 9a8 8 0 1114.32 4.906l3.387 3.387a1 1 0 01-1.414 1.414l-3.387-3.387A8 8 0 011 9z" clipRule="evenodd" />
            </svg>
            {/*
              Controlled input – value comes from state, onChange updates state.
              Every keystroke triggers a re-render, which recomputes displayedTransactions.
            */}
            <input
              id="t1-search"
              type="text"
              className="t1-search-input"
              placeholder="Search by title…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
            {/* Clear button – only visible when something is typed */}
            {searchQuery && (
              <button
                className="t1-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Type filter pills */}
          <div className="t1-filter-group" role="group" aria-label="Filter by type">
            {['all', 'income', 'expense'].map(type => (
              <button
                key={type}
                className={`t1-filter-btn t1-filter-btn--${type} ${typeFilter === type ? 'active' : ''}`}
                onClick={() => setTypeFilter(type)}
              >
                {type === 'all' ? 'All' : type === 'income' ? '↑ Income' : '↓ Expense'}
              </button>
            ))}
          </div>

          {/* Sort dropdown */}
          <div className="t1-sort-wrap">
            <label htmlFor="t1-sort" className="t1-visually-hidden">Sort transactions</label>
            <select
              id="t1-sort"
              className="t1-sort-select"
              value={sortOrder}
              onChange={e => setSortOrder(e.target.value)}
            >
              {SORT_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

        </div>
      )}

      {/*Summary cards */}
      <div className="t1-summary">

        <div className="t1-card" style={{ animationDelay: '0.1s' }}>
          <span className="t1-card__icon"></span>
          <span className="t1-card__label">Total Transactions</span>
          <strong className="t1-card__value">{transactions.length}</strong>
        </div>

        <div className="t1-card t1-card--income" style={{ animationDelay: '0.2s' }}>
          <span className="t1-card__icon"></span>
          <span className="t1-card__label">Total Income</span>
          <strong className="t1-card__value">{formatCurrency(totalIncome)}</strong>
        </div>

        <div className="t1-card t1-card--expense" style={{ animationDelay: '0.3s' }}>
          <span className="t1-card__icon"></span>
          <span className="t1-card__label">Total Expenses</span>
          <strong className="t1-card__value">{formatCurrency(totalExpense)}</strong>
        </div>

        {/* Balance card turns green if positive, red if negative */}
        <div className={`t1-card ${balance >= 0 ? 't1-card--positive' : 't1-card--negative'}`} style={{ animationDelay: '0.4s' }}>
          <span className="t1-card__icon"></span>
          <span className="t1-card__label">Balance</span>
          <strong className="t1-card__value">{formatCurrency(balance)}</strong>
        </div>

      </div>

      {/* ── Operation error notification (e.g. failed delete/update/add) ── */}
      {operationError && !showModal && (
        <div className="t1-form-error" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <span>{operationError}</span>
          <button
            type="button"
            className="t1-btn-edit"
            onClick={() => dispatch(clearOperationStatus())}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── Category-wise Spending Breakdown (Pie Chart) ── */}
      {transactions.length > 0 && (
        <section className="t1-chart-card" aria-label="Category-wise spending breakdown">
          <div className="t1-chart-card__header">
            <div>
              <h2 className="t1-chart-card__title">Category-wise Spending</h2>
              <p className="t1-chart-card__sub">
                Total Expenditure: <strong>{formatCurrency(chartTotalExpenditure)}</strong>
              </p>
            </div>
            <div className="t1-sort-wrap">
              <label htmlFor="t1-chart-month" className="t1-visually-hidden">Filter chart by month</label>
              <select
                id="t1-chart-month"
                className="t1-sort-select"
                value={chartMonth}
                onChange={(e) => setChartMonth(e.target.value)}
              >
                <option value="all">All Months</option>
                {availableExpenseMonths.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>

          {categoryChartData.length === 0 ? (
            <p className="t1-chart-card__empty">No expense transactions for this period.</p>
          ) : (
            <div className="t1-chart-card__body">
              <div className="t1-chart-card__pie">
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={3}
                    >
                      {categoryChartData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={CATEGORY_CHART_COLORS[entry.name] || '#64748b'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(value)}
                      contentStyle={{
                        backgroundColor: 'var(--m1-surface, #1e1b2e)',
                        border: '1px solid var(--m1-border, rgba(255,255,255,0.12))',
                        borderRadius: '8px',
                        color: 'var(--m1-text, #f8fafc)',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="t1-chart-legend">
                {categoryChartData.map((entry) => (
                  <li key={entry.name} className="t1-chart-legend__item">
                    <span className="t1-chart-legend__left">
                      <span
                        className="t1-chart-legend__dot"
                        style={{ backgroundColor: CATEGORY_CHART_COLORS[entry.name] || '#64748b' }}
                      />
                      <span>{entry.name}</span>
                    </span>
                    <span className="t1-chart-legend__right">
                      <strong>{formatCurrency(entry.value)}</strong>
                      <span className="t1-chart-legend__pct">{entry.percent}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* ── Overall AI Spending Analysis Card ── */}
      {(overallAiLoading || overallAiError || overallAiAnalysis) && (
        <div className="t1-ai-result" style={{ marginTop: 0, marginBottom: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <p className="t1-insight-card__title" style={{ margin: 0 }}>Overall AI Spending Insights</p>
            <button
              type="button"
              className="t1-btn-edit"
              onClick={() => { setOverallAiAnalysis(''); setOverallAiError('') }}
            >
              Close
            </button>
          </div>
          {overallAiLoading && (
            <p className="t1-insight-card__text">Analysing your {transactions.length} transactions with Gemini…</p>
          )}
          {overallAiError && (
            <p className="t1-form-error" role="alert" style={{ margin: 0 }}>{overallAiError}</p>
          )}
          {overallAiAnalysis && (
            <div className="t1-ai-result__body">
              {overallAiAnalysis.split('\n').filter(Boolean).map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}
        </div>
      )}

      {/*  Transaction list (loading, error, or empty state)  */}
      {loading ? (

        <div className="t1-empty" role="status" aria-live="polite">
          <div className="t1-export-spinner" style={{ width: '28px', height: '28px', margin: '0 auto 12px' }} />
          <p className="t1-empty__title">Loading transactions…</p>
          <p className="t1-empty__sub">Fetching your records from the server.</p>
        </div>

      ) : error ? (

        <div className="t1-empty" role="alert">
          <p className="t1-empty__title">Could not load transactions</p>
          <p className="t1-empty__sub">{error}</p>
          <button
            type="button"
            className="t1-btn-clear-filters"
            onClick={() => dispatch(fetchTransactions())}
          >
            Retry
          </button>
        </div>

      ) : transactions.length === 0 ? (

        /* ── Case 1: user has no transactions at all ── */
        <div className="t1-empty">
          <div className="t1-empty__icon" aria-hidden="true">
            <Inbox size={40} />
          </div>
          <p className="t1-empty__title">No transactions yet</p>
          <p className="t1-empty__sub">Add your first transaction to start tracking your finances.</p>
        </div>

      ) : displayedTransactions.length === 0 ? (

        /* ── Case 2: transactions exist but none match the current search/filter ── */
        <div className="t1-empty t1-empty--filtered">
          <div className="t1-empty__icon" aria-hidden="true">
            <Search size={36} />
          </div>
          <p className="t1-empty__title">No transactions found</p>
          {searchQuery.trim() ? (
            <p className="t1-empty__sub">
              No transactions match &ldquo;<strong>{searchQuery.trim()}</strong>&rdquo;
              {typeFilter !== 'all' && <> in <strong>{typeFilter}</strong> transactions</>}.
            </p>
          ) : (
            <p className="t1-empty__sub">
              No <strong>{typeFilter}</strong> transactions to show.
            </p>
          )}
          <button className="t1-btn-clear-filters" onClick={clearFilters}>
            Clear search &amp; filters
          </button>
        </div>

      ) : (

        /* ── Case 3: render the filtered + sorted list with map() ── */
        <div className="t1-list">
          {displayedTransactions.map((txn, index) => {
            const unusualInfo = detectUnusualSpending(txn, transactions)
            return (
            <div
              key={txn.id}
              className={`t1-item t1-item--${txn.type}`}
              style={{ animationDelay: `${0.1 + index * 0.06}s`, cursor: 'pointer' }}
              onClick={() => setSelectedTxn(txn)}
            >

              {/* Left side: title + category badge & date + description */}
              <div className="t1-item__left">
                <div className="t1-item__icon">
                  <CategoryIcon category={txn.category} type={txn.type} size={18} />
                </div>
                <div className="t1-item__info">
                  <strong className="t1-item__title">{txn.title}</strong>
                  <span className="t1-item__meta t1-item__meta--row">
                    <span className="t1-category-badge">{txn.category}</span>
                    <span>{formatDate(txn.date)}</span>
                  </span>
                  {/* Only show description if it exists */}
                  {txn.description && (
                    <span className="t1-item__desc">{txn.description}</span>
                  )}
                </div>
              </div>

              {/* Right side: amount, type badge, action buttons */}
              <div className="t1-item__right">
                {unusualInfo.isUnusual && (
                  <span className="t1-unusual-badge" title={unusualInfo.message}>
                    Unusual
                  </span>
                )}
                <span className={`t1-item__amount t1-item__amount--${txn.type}`}>
                  {txn.type === 'income' ? '+' : '−'}{formatCurrency(txn.amount)}
                </span>
                <span className={`t1-item__badge t1-item__badge--${txn.type}`}>
                  {txn.type}
                </span>
                <div className="t1-item__actions">
                  <button
                    className="t1-btn-edit"
                    onClick={e => { e.stopPropagation(); openEditForm(txn) }}
                  >
                    Edit
                  </button>
                  {itemToDelete === txn.id ? (
                    // stopPropagation on the confirm div so "Sure? Yes/No"
                    // clicks don't bubble up to the row and open the drawer
                    <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }} onClick={e => e.stopPropagation()}>
                      <span style={{ fontSize: '12px', color: 'var(--m1-expense)', fontWeight: 'bold', marginRight: '4px' }}>Sure?</span>
                      <button
                        className="t1-btn-delete"
                        disabled={isMutating}
                        onClick={() => confirmDelete(txn.id)}
                      >
                        {isMutating ? '...' : 'Yes'}
                      </button>
                      <button
                        className="t1-btn-edit"
                        onClick={() => setItemToDelete(null)}
                      >
                        No
                      </button>
                    </div>
                  ) : (
                    <button
                      className="t1-btn-delete"
                      onClick={e => { e.stopPropagation(); setItemToDelete(txn.id) }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>

            </div>
            )
          })}
        </div>
      )}


      {/*  Add / Edit Modal Form  */}
      {/* showModal controls whether this entire section renders */}
      {showModal && (
        /* Clicking the dark overlay (outside modal) closes it */
        <div className="t1-overlay" onClick={closeModal}>

          {/* Clicking inside the modal does NOT close it (stopPropagation) */}
          <div className="t1-modal" onClick={e => e.stopPropagation()}>

            {/* Modal header */}
            <div className="t1-modal__header">
              <h2>{editingId ? 'Edit Transaction' : 'Add Transaction'}</h2>
              <button className="t1-modal__close" onClick={closeModal} aria-label="Close">
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Controlled Form with React Form Handling & Validation */}
            <form onSubmit={handleSubmit} noValidate>

              {/* Top-level error summary banner */}
              {formError && <p className="t1-form-error" role="alert"><AlertTriangle size={14} aria-hidden="true" /> {formError}</p>}

              {/* Title field */}
              <div className="t1-field">
                <label htmlFor="t1-title">Title</label>
                <input
                  id="t1-title"
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={handleFormChange}
                  onBlur={handleBlur}
                  className={touched.title && errors.title ? 't1-input--error' : ''}
                  placeholder="e.g. Lunch, Monthly Salary"
                  aria-invalid={touched.title && !!errors.title}
                  aria-describedby={touched.title && errors.title ? 't1-title-error' : undefined}
                />
                {touched.title && errors.title && (
                  <span id="t1-title-error" className="t1-field-error" role="alert">
                    {errors.title}
                  </span>
                )}
              </div>

              {/* Amount and Date side by side */}
              <div className="t1-field-row">
                <div className="t1-field">
                  <label htmlFor="t1-amount">Amount (₹)</label>
                  <input
                    id="t1-amount"
                    type="number"
                    name="amount"
                    value={form.amount}
                    onChange={handleFormChange}
                    onBlur={handleBlur}
                    className={touched.amount && errors.amount ? 't1-input--error' : ''}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                    aria-invalid={touched.amount && !!errors.amount}
                    aria-describedby={touched.amount && errors.amount ? 't1-amount-error' : undefined}
                  />
                  {touched.amount && errors.amount && (
                    <span id="t1-amount-error" className="t1-field-error" role="alert">
                      {errors.amount}
                    </span>
                  )}
                </div>
                <div className="t1-field">
                  <label htmlFor="t1-date">Date</label>
                  <input
                    id="t1-date"
                    type="date"
                    name="date"
                    value={form.date}
                    onChange={handleFormChange}
                    onBlur={handleBlur}
                    className={touched.date && errors.date ? 't1-input--error' : ''}
                    aria-invalid={touched.date && !!errors.date}
                    aria-describedby={touched.date && errors.date ? 't1-date-error' : undefined}
                  />
                  {touched.date && errors.date && (
                    <span id="t1-date-error" className="t1-field-error" role="alert">
                      {errors.date}
                    </span>
                  )}
                </div>
              </div>

              {/* Type: Expense or Income toggle */}
              <div className="t1-field">
                <label>Type</label>
                <div className="t1-type-toggle" role="group" aria-label="Transaction Type">
                  <button
                    type="button"
                    className={`t1-type-btn ${form.type === 'expense' ? 't1-type-btn--expense' : ''}`}
                    onClick={() => handleTypeToggle('expense')}
                    aria-pressed={form.type === 'expense'}
                  >
                    ↓ Expense
                  </button>
                  <button
                    type="button"
                    className={`t1-type-btn ${form.type === 'income' ? 't1-type-btn--income' : ''}`}
                    onClick={() => handleTypeToggle('income')}
                    aria-pressed={form.type === 'income'}
                  >
                    ↑ Income
                  </button>
                </div>
                {touched.type && errors.type && (
                  <span className="t1-field-error" role="alert">
                    {errors.type}
                  </span>
                )}
              </div>

              {/* Category dropdown */}
              <div className="t1-field">
                <label htmlFor="t1-category">Category</label>
                <select
                  id="t1-category"
                  name="category"
                  value={form.category}
                  onChange={handleFormChange}
                  onBlur={handleBlur}
                  className={touched.category && errors.category ? 't1-input--error' : ''}
                  aria-invalid={touched.category && !!errors.category}
                  aria-describedby={touched.category && errors.category ? 't1-category-error' : undefined}
                >
                  <option value="">Select a category</option>
                  {/* map() generates one <option> per category */}
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {touched.category && errors.category && (
                  <span id="t1-category-error" className="t1-field-error" role="alert">
                    {errors.category}
                  </span>
                )}
              </div>

              {/* Description (optional) */}
              <div className="t1-field">
                <label htmlFor="t1-description">
                  Description <span className="t1-optional">(optional)</span>
                </label>
                <input
                  id="t1-description"
                  type="text"
                  name="description"
                  value={form.description}
                  onChange={handleFormChange}
                  placeholder="Add a short note..."
                />
              </div>

              {/* Cancel and Submit buttons */}
              <div className="t1-form-actions">
                <button type="button" className="t1-btn-cancel" onClick={closeModal} disabled={isMutating}>
                  Cancel
                </button>
                <button type="submit" className="t1-btn-submit" disabled={isMutating}>
                  {isMutating
                    ? (editingId ? 'Updating…' : 'Adding…')
                    : (editingId ? 'Update Transaction' : 'Add Transaction')}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}


      {/* ── Transaction Detail Drawer ────────────────────────────────────────────
          Conditional rendering: this entire block only exists in the DOM when
          selectedTxn is truthy.  Clicking a row sets selectedTxn to that
          transaction object, which triggers a re-render and shows the drawer.
      ───────────────────────────────────────────────────────────────────────── */}
      {selectedTxn && (
        /* Semi-transparent backdrop – clicking anywhere outside the panel closes it */
        <div className="t1-drawer-overlay" onClick={() => setSelectedTxn(null)}>

          {/* The side panel. stopPropagation stops clicks inside from reaching
              the overlay and accidentally closing the drawer. */}
          <aside
            className="t1-drawer"
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Transaction details"
          >

            {/* ── Drawer header ── */}
            <div className="t1-drawer__header">
              <h2 className="t1-drawer__title">Transaction Details</h2>
              <button
                className="t1-drawer__close"
                onClick={() => setSelectedTxn(null)}
                aria-label="Close details"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* ── Drawer body ── */}
            <div className="t1-drawer__body">

              {/* Icon bubble + title + income/expense badge */}
              <div className="t1-drawer__icon-row">
                <span className="t1-drawer__big-icon">
                  <CategoryIcon category={selectedTxn.category} type={selectedTxn.type} size={22} />
                </span>
                <div>
                  <p className="t1-drawer__name">{selectedTxn.title}</p>
                  <span className={`t1-item__badge t1-item__badge--${selectedTxn.type}`}>
                    {selectedTxn.type}
                  </span>
                </div>
              </div>

              {/* Large amount display */}
              <span className={`t1-drawer__amount t1-drawer__amount--${selectedTxn.type}`}>
                {selectedTxn.type === 'income' ? '+' : '−'}{formatCurrency(selectedTxn.amount)}
              </span>

              {/* Key-value detail list */}
              <dl className="t1-drawer__details">
                <div className="t1-drawer__detail-row">
                  <dt>Category</dt>
                  <dd>{selectedTxn.category}</dd>
                </div>
                <div className="t1-drawer__detail-row">
                  <dt>Date</dt>
                  <dd>{formatDate(selectedTxn.date)}</dd>
                </div>
                <div className="t1-drawer__detail-row">
                  <dt>Type</dt>
                  <dd style={{ textTransform: 'capitalize' }}>{selectedTxn.type}</dd>
                </div>
                {/* Description row only renders when a note was saved */}
                {selectedTxn.description && (
                  <div className="t1-drawer__detail-row">
                    <dt>Note</dt>
                    <dd>{selectedTxn.description}</dd>
                  </div>
                )}
              </dl>

              {/* Quick-action buttons inside the drawer.
                  Edit: opens the modal and closes the drawer.
                  Delete: sets itemToDelete (shows inline confirm in the list) and closes drawer. */}
              <div className="t1-drawer__actions">
                <button
                  className="t1-btn-edit"
                  onClick={() => { openEditForm(selectedTxn); setSelectedTxn(null) }}
                >
                  <Pencil size={14} aria-hidden="true" /> Edit
                </button>
                <button
                  className="t1-btn-delete"
                  onClick={() => { setItemToDelete(selectedTxn.id); setSelectedTxn(null) }}
                >
                  <Trash2 size={14} aria-hidden="true" /> Delete
                </button>
              </div>

              {/* ── Spending Impact & Unusual Spending (pure JS calculations) ── */}
              {selectedTxn.type === 'expense' && (() => {
                const impact = calculateBudgetImpact(selectedTxn, transactions, categoryBudgets)
                const unusual = detectUnusualSpending(selectedTxn, transactions)

                return (
                  <div className="t1-insights-stack">
                    {impact.message && (
                      <div className={`t1-insight-card ${impact.exceeded ? 't1-insight-card--warn' : ''}`}>
                        <p className="t1-insight-card__title">Budget Impact</p>
                        <p className="t1-insight-card__text">{impact.message}</p>
                      </div>
                    )}

                    {unusual.isUnusual && (
                      <div className="t1-insight-card t1-insight-card--warn">
                        <p className="t1-insight-card__title">Unusual Spending Detected</p>
                        <p className="t1-insight-card__text">{unusual.message}</p>
                        {!unusualAiText && (
                          <button
                            type="button"
                            className="t1-btn-ai-inline"
                            onClick={() => handleExplainUnusual(unusual)}
                            disabled={unusualAiLoading}
                          >
                            {unusualAiLoading ? 'Explaining…' : 'Explain Pattern with AI'}
                          </button>
                        )}
                        {unusualAiError && (
                          <p className="t1-insight-card__error">{unusualAiError}</p>
                        )}
                        {unusualAiText && (
                          <p className="t1-insight-card__ai">{unusualAiText}</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })()}

              {/* ── AI Transaction Analysis (Gemini API) ── */}
              <div className="t1-ai-section">
                <button
                  type="button"
                  className="t1-btn-ai"
                  onClick={handleAnalyseTransaction}
                  disabled={aiLoading}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px' }}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  {aiLoading ? 'Analysing with Gemini…' : 'AI Analyse Transaction'}
                </button>

                {aiError && (
                  <p className="t1-form-error" role="alert" style={{ marginTop: '10px' }}>
                    {aiError}
                  </p>
                )}

                {aiAnalysis && (
                  <div className="t1-ai-result">
                    <p className="t1-insight-card__title">Gemini Transaction Insight</p>
                    <div className="t1-ai-result__body">
                      {aiAnalysis.split('\n').filter(Boolean).map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

            </div>
          </aside>
        </div>
      )}

      {/* ── Category Budgets Modal ─────────────────────────────────────────── */}
      {showBudgetModal && (
        <div className="t1-overlay" onClick={() => setShowBudgetModal(false)} role="dialog" aria-modal="true" aria-label="Monthly Category Budgets">
          <div className="t1-modal" onClick={(e) => e.stopPropagation()}>
            <div className="t1-modal__header">
              <h2>Monthly Category Budgets (₹)</h2>
              <button className="t1-modal__close" onClick={() => setShowBudgetModal(false)} aria-label="Close">
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleSaveBudgets}>
              {CATEGORIES.filter((c) => c !== 'Salary').map((cat) => (
                <div className="t1-field" key={cat}>
                  <label htmlFor={`budget-${cat}`}>{cat}</label>
                  <input
                    id={`budget-${cat}`}
                    type="number"
                    min="0"
                    placeholder="No budget set"
                    value={budgetForm[cat] || ''}
                    onChange={(e) => setBudgetForm((prev) => ({ ...prev, [cat]: e.target.value }))}
                  />
                </div>
              ))}
              <div className="t1-form-actions">
                <button type="button" className="t1-btn-cancel" onClick={() => setShowBudgetModal(false)}>Cancel</button>
                <button type="submit" className="t1-btn-submit" disabled={budgetSaving}>
                  {budgetSaving ? 'Saving…' : 'Save Budgets'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* ── Export Transaction History Modal ──────────────────────────────────
          showExportModal controls whether this block is in the DOM.
      ─────────────────────────────────────────────────────────────────────── */}
      {showExportModal && (
        <div className="t1-overlay" onClick={closeExportModal} role="dialog" aria-modal="true" aria-label="Export Transaction History">
          <div className="t1-modal t1-export-modal" onClick={e => e.stopPropagation()}>

            {/* Modal header */}
            <div className="t1-modal__header">
              <h2 style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                <Download size={18} aria-hidden="true" />
                Export Transaction History
              </h2>
              <button className="t1-modal__close" onClick={closeExportModal} aria-label="Close export modal">
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Error message */}
            {exportError && (
              <p className="t1-form-error" role="alert"><AlertTriangle size={14} aria-hidden="true" /> {exportError}</p>
            )}

            {/* Success message */}
            {exportSuccess && (
              <p className="t1-export-success" role="status" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Check size={14} aria-hidden="true" /> {exportSuccess}
              </p>
            )}

            {/* ── A: File Format ── */}
            <fieldset className="t1-export-fieldset">
              <legend className="t1-export-legend">File Format</legend>
              <div className="t1-export-radio-group">
                <label className={`t1-export-radio-label ${exportForm.format === 'csv' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="format"
                    value="csv"
                    checked={exportForm.format === 'csv'}
                    onChange={handleExportFormChange}
                    aria-label="CSV format"
                  />
                  <span className="t1-export-radio-icon" aria-hidden="true">
                    <FileSpreadsheet size={20} />
                  </span>
                  <span>
                    <strong>CSV</strong>
                    <small>.csv – Spreadsheet</small>
                  </span>
                </label>
                <label className={`t1-export-radio-label ${exportForm.format === 'pdf' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="format"
                    value="pdf"
                    checked={exportForm.format === 'pdf'}
                    onChange={handleExportFormChange}
                    aria-label="PDF format"
                  />
                  <span className="t1-export-radio-icon" aria-hidden="true">
                    <FileText size={20} />
                  </span>
                  <span>
                    <strong>PDF</strong>
                    <small>.pdf – Print & Share</small>
                  </span>
                </label>
              </div>
            </fieldset>

            {/* ── B: Transactions to Export ── */}
            <fieldset className="t1-export-fieldset">
              <legend className="t1-export-legend">Transactions to Export</legend>
              <div className="t1-export-radio-group">
                {[['all', '↕ All Transactions'], ['income', '↑ Income Only'], ['expense', '↓ Expenses Only']].map(([val, lbl]) => (
                  <label key={val} className={`t1-export-radio-label t1-export-radio-label--type ${exportForm.typeFilter === val ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="typeFilter"
                      value={val}
                      checked={exportForm.typeFilter === val}
                      onChange={handleExportFormChange}
                      aria-label={lbl}
                    />
                    <strong>{lbl}</strong>
                  </label>
                ))}
              </div>
            </fieldset>

            {/* ── C: Date Range ── */}
            <fieldset className="t1-export-fieldset">
              <legend className="t1-export-legend">Date Range</legend>
              <div className="t1-export-radio-group">
                <label className={`t1-export-radio-label t1-export-radio-label--type ${exportForm.dateRange === 'all' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="dateRange"
                    value="all"
                    checked={exportForm.dateRange === 'all'}
                    onChange={handleExportFormChange}
                    aria-label="All time"
                  />
                  <strong>All Time</strong>
                </label>
                <label className={`t1-export-radio-label t1-export-radio-label--type ${exportForm.dateRange === 'custom' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="dateRange"
                    value="custom"
                    checked={exportForm.dateRange === 'custom'}
                    onChange={handleExportFormChange}
                    aria-label="Custom date range"
                  />
                  <strong>Custom Range</strong>
                </label>
              </div>

              {/* Custom date pickers – only shown when 'custom' is selected */}
              {exportForm.dateRange === 'custom' && (
                <div className="t1-field-row t1-export-date-row">
                  <div className="t1-field">
                    <label htmlFor="export-start-date">Start Date</label>
                    <input
                      id="export-start-date"
                      type="date"
                      name="startDate"
                      value={exportForm.startDate}
                      onChange={handleExportFormChange}
                      max={exportForm.endDate || undefined}
                    />
                  </div>
                  <div className="t1-field">
                    <label htmlFor="export-end-date">End Date</label>
                    <input
                      id="export-end-date"
                      type="date"
                      name="endDate"
                      value={exportForm.endDate}
                      onChange={handleExportFormChange}
                      min={exportForm.startDate || undefined}
                    />
                  </div>
                </div>
              )}
            </fieldset>

            {/* ── Action buttons ── */}
            <div className="t1-form-actions">
              <button
                type="button"
                className="t1-btn-cancel"
                onClick={closeExportModal}
                disabled={exportLoading}
              >
                Cancel
              </button>
              <button
                type="button"
                className="t1-btn-submit t1-btn-download"
                onClick={handleExport}
                disabled={exportLoading}
                aria-busy={exportLoading}
              >
                {exportLoading ? (
                  <span className="t1-export-spinner" aria-hidden="true" />
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                )}
                {exportLoading ? 'Generating…' : 'Download Report'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
