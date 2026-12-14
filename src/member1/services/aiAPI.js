/**
 * Calls our local backend proxy (/api/ai/...) so the Gemini API key
 * stays on the server and is never exposed in frontend code.
 */
async function postAI(endpoint, payload) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(data.error || `AI request failed (HTTP ${response.status})`)
  }
  return data
}

/**
 * Request a short overall AI analysis across all transactions.
 */
export async function analyseAllTransactionsWithAI(payload) {
  const data = await postAI('/api/ai/analyse-all', payload)
  return data.analysis
}

/**
 * Request a short AI analysis for a single transaction.
 */
export async function analyseTransactionWithAI(payload) {
  const data = await postAI('/api/ai/analyse-transaction', payload)
  return data.analysis
}

/**
 * Request a short AI explanation for an unusual spending spike.
 */
export async function explainUnusualSpendingWithAI(payload) {
  const data = await postAI('/api/ai/explain-unusual', payload)
  return data.explanation
}

