const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://localhost:3001'
const TRANSACTIONS_ENDPOINT = `${API_BASE_URL}/transactions`
const BUDGETS_ENDPOINT = `${API_BASE_URL}/budgets`

const LOCAL_TXNS_KEY = 'm1-transactions'
const LOCAL_BUDGETS_KEY = 'm1-category-budgets'

function readLocalJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function writeLocalTransactions(items) {
  try {
    localStorage.setItem(LOCAL_TXNS_KEY, JSON.stringify(items))
    window.dispatchEvent(new CustomEvent('m1-transactions-updated', { detail: items }))
  } catch {
    // Ignore storage quota errors
  }
}

function writeLocalBudgets(budgets) {
  try {
    localStorage.setItem(LOCAL_BUDGETS_KEY, JSON.stringify(budgets))
  } catch {
    // Ignore storage quota errors
  }
}

function isNetworkFailure(error) {
  return error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(error?.message || '')
}

/**
 * Parses error response or returns a fallback HTTP error message.
 */
async function handleResponse(response, defaultMessage) {
  if (!response.ok) {
    let detail = ''
    try {
      const text = await response.text()
      detail = text ? ` - ${text}` : ''
    } catch {
      // Ignore body parse errors
    }
    throw new Error(`${defaultMessage} (HTTP ${response.status})${detail}`)
  }

  // Some DELETE/204 responses may have an empty body
  const text = await response.text()
  return text ? JSON.parse(text) : null
}

/**
 * Fetch all transactions from json-server, falling back to localStorage when offline.
 */
export async function getTransactions() {
  try {
    const response = await fetch(TRANSACTIONS_ENDPOINT)
    const data = await handleResponse(response, 'Failed to fetch transactions')
    const list = Array.isArray(data) ? data : []
    writeLocalTransactions(list)
    return list
  } catch (error) {
    if (isNetworkFailure(error)) {
      const local = readLocalJson(LOCAL_TXNS_KEY, [])
      return Array.isArray(local) ? local : []
    }
    throw error
  }
}

/**
 * Create a new transaction on json-server (POST) or localStorage offline fallback.
 */
export async function addTransaction(transaction) {
  try {
    const response = await fetch(TRANSACTIONS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(transaction),
    })
    const created = await handleResponse(response, 'Failed to add transaction')
    const local = readLocalJson(LOCAL_TXNS_KEY, [])
    const next = [created, ...(Array.isArray(local) ? local.filter((t) => String(t.id) !== String(created.id)) : [])]
    writeLocalTransactions(next)
    return created
  } catch (error) {
    if (isNetworkFailure(error)) {
      const local = readLocalJson(LOCAL_TXNS_KEY, [])
      const list = Array.isArray(local) ? local : []
      const created = { ...transaction, id: transaction.id ?? String(Date.now()) }
      writeLocalTransactions([created, ...list])
      return created
    }
    throw error
  }
}

/**
 * Update an existing transaction by id on json-server (PATCH) or localStorage offline fallback.
 */
export async function updateTransaction(id, updatedFields) {
  try {
    const response = await fetch(`${TRANSACTIONS_ENDPOINT}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedFields),
    })
    const updated = await handleResponse(response, 'Failed to update transaction')
    const local = readLocalJson(LOCAL_TXNS_KEY, [])
    if (Array.isArray(local)) {
      writeLocalTransactions(local.map((t) => (String(t.id) === String(id) ? { ...t, ...updated } : t)))
    }
    return updated
  } catch (error) {
    if (isNetworkFailure(error)) {
      const local = readLocalJson(LOCAL_TXNS_KEY, [])
      const list = Array.isArray(local) ? local : []
      let updatedItem = { id, ...updatedFields }
      const next = list.map((t) => {
        if (String(t.id) === String(id)) {
          updatedItem = { ...t, ...updatedFields, id: t.id }
          return updatedItem
        }
        return t
      })
      writeLocalTransactions(next)
      return updatedItem
    }
    throw error
  }
}

/**
 * Delete a transaction by id from json-server (DELETE) or localStorage offline fallback.
 */
export async function deleteTransaction(id) {
  try {
    const response = await fetch(`${TRANSACTIONS_ENDPOINT}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
    await handleResponse(response, 'Failed to delete transaction')
    const local = readLocalJson(LOCAL_TXNS_KEY, [])
    if (Array.isArray(local)) {
      writeLocalTransactions(local.filter((t) => String(t.id) !== String(id)))
    }
    return id
  } catch (error) {
    if (isNetworkFailure(error)) {
      const local = readLocalJson(LOCAL_TXNS_KEY, [])
      if (Array.isArray(local)) {
        writeLocalTransactions(local.filter((t) => String(t.id) !== String(id)))
      }
      return id
    }
    throw error
  }
}

/**
 * Fetch monthly category budgets from json-server or localStorage offline fallback.
 */
export async function getCategoryBudgets() {
  try {
    const response = await fetch(BUDGETS_ENDPOINT)
    const data = await handleResponse(response, 'Failed to fetch category budgets')
    const budgets = data && typeof data === 'object' ? data : {}
    writeLocalBudgets(budgets)
    return budgets
  } catch (error) {
    if (isNetworkFailure(error)) {
      const local = readLocalJson(LOCAL_BUDGETS_KEY, {})
      return local && typeof local === 'object' ? local : {}
    }
    throw error
  }
}

/**
 * Update monthly category budgets on json-server (PATCH) or localStorage offline fallback.
 */
export async function updateCategoryBudgets(updatedBudgets) {
  try {
    const response = await fetch(BUDGETS_ENDPOINT, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updatedBudgets),
    })
    const saved = await handleResponse(response, 'Failed to update category budgets')
    writeLocalBudgets(saved || updatedBudgets)
    return saved
  } catch (error) {
    if (isNetworkFailure(error)) {
      const merged = { ...(readLocalJson(LOCAL_BUDGETS_KEY, {}) || {}), ...updatedBudgets }
      writeLocalBudgets(merged)
      return merged
    }
    throw error
  }
}
