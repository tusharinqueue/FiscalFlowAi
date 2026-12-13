const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://localhost:3001'
const TRANSACTIONS_ENDPOINT = `${API_BASE_URL}/transactions`
const BUDGETS_ENDPOINT = `${API_BASE_URL}/budgets`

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
 * Fetch all transactions from json-server.
 */
export async function getTransactions() {
  const response = await fetch(TRANSACTIONS_ENDPOINT)
  const data = await handleResponse(response, 'Failed to fetch transactions')
  return Array.isArray(data) ? data : []
}

/**
 * Create a new transaction on json-server (POST).
 */
export async function addTransaction(transaction) {
  const response = await fetch(TRANSACTIONS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(transaction),
  })
  return handleResponse(response, 'Failed to add transaction')
}

/**
 * Update an existing transaction by id on json-server (PATCH).
 */
export async function updateTransaction(id, updatedFields) {
  const response = await fetch(`${TRANSACTIONS_ENDPOINT}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatedFields),
  })
  return handleResponse(response, 'Failed to update transaction')
}

/**
 * Delete a transaction by id from json-server (DELETE).
 */
export async function deleteTransaction(id) {
  const response = await fetch(`${TRANSACTIONS_ENDPOINT}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  await handleResponse(response, 'Failed to delete transaction')
  return id
}

/**
 * Fetch monthly category budgets from json-server.
 */
export async function getCategoryBudgets() {
  const response = await fetch(BUDGETS_ENDPOINT)
  const data = await handleResponse(response, 'Failed to fetch category budgets')
  return data && typeof data === 'object' ? data : {}
}

/**
 * Update monthly category budgets on json-server (PATCH).
 */
export async function updateCategoryBudgets(updatedBudgets) {
  const response = await fetch(BUDGETS_ENDPOINT, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updatedBudgets),
  })
  return handleResponse(response, 'Failed to update category budgets')
}

