/**
 * Calls Member 1's local AI proxy (/api/ai/...) when aiServer.js is running,
 * or falls back seamlessly to calling Gemini REST directly from the browser via
 * VITE_GEMINI_API_KEY (same pattern as Member 3's Splitwise scanner) so only
 * `npm run dev` is required.
 */

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'
const FLASH_LITE_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
]

function buildPrompt(endpoint, payload) {
  if (endpoint === '/api/ai/analyse-all') {
    const {
      totalIncome,
      totalExpense,
      balance,
      transactionCount,
      categoryBreakdown,
      unusualItems,
      budgetWarnings,
    } = payload || {}
    return [
      'You are a concise personal finance assistant for an Indian user (currency INR ₹).',
      'Keep the response short, clear, and easy to read. Do NOT write long paragraphs.',
      'Respond in exactly 4 short bullet points:',
      '- Overall Summary: (1 short sentence on income vs spending)',
      '- Top Spending Area: (mention the highest expense category and what stands out)',
      '- Habit / Risk Alert: (mention any unusual spending or budget pressure, or say spending looks steady)',
      '- Actionable Tip: (1 practical suggestion to save more)',
      '',
      `Transactions count: ${transactionCount}`,
      `Total Income: ₹${totalIncome || 0}, Total Expenses: ₹${totalExpense || 0}, Balance: ₹${balance || 0}`,
      `Category spending: ${JSON.stringify(categoryBreakdown || {})}`,
      unusualItems?.length ? `Unusual expenses detected: ${unusualItems.join('; ')}` : 'Unusual expenses: None detected',
      budgetWarnings?.length ? `Budget alerts: ${budgetWarnings.join('; ')}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  if (endpoint === '/api/ai/analyse-transaction') {
    const { transaction, totalMonthlyExpense, categoryAverage, unusualMessage } = payload || {}
    return [
      'You are a helpful personal finance assistant for an Indian user (currency is INR ₹).',
      'Keep your answer short, simple, and easy to read. Do NOT write long paragraphs.',
      'Respond in exactly 4 short bullet points using these labels:',
      '- Explanation: (1 short sentence explaining what this transaction is)',
      '- Classification: (Necessary or Discretionary, or "Unclear from title" if unsure, plus 3-5 words why)',
      '- Habit Insight: (1 short sentence on how it affects their spending)',
      '- Suggestion: (1 practical financial tip)',
      '',
      `Transaction: "${transaction?.title}", Amount: ₹${transaction?.amount}, Type: ${transaction?.type}, Category: ${transaction?.category}, Date: ${transaction?.date}, Notes: "${transaction?.description || 'None'}"`,
      `Total expenses logged: ₹${totalMonthlyExpense || 0}`,
      categoryAverage ? `User's average in ${transaction?.category}: ₹${Math.round(categoryAverage)}` : '',
      unusualMessage ? `Alert: ${unusualMessage}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }

  const { transaction, categoryAverage, ratio } = payload || {}
  return [
    'You are a concise personal finance assistant (currency INR ₹).',
    'In 2 short sentences maximum, explain why this spending spike matters and give 1 quick tip to stay on track.',
    `Transaction: "${transaction?.title}" (₹${transaction?.amount}) in ${transaction?.category}.`,
    `Usual average in ${transaction?.category}: ₹${Math.round(categoryAverage || 0)} (${Number(ratio || 1).toFixed(1)}x higher than usual).`,
  ].join('\n')
}

async function callGeminiDirect(endpoint, payload) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim()
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('Missing VITE_GEMINI_API_KEY in .env (and local aiServer.js is not running).')
  }

  const prompt = buildPrompt(endpoint, payload)
  const body = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 300,
    },
  })

  let lastError = 'Gemini API request failed.'
  for (const model of FLASH_LITE_MODELS) {
    const response = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body,
    })

    const data = await response.json().catch(() => null)
    if (response.ok) {
      const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
      if (!reply) throw new Error('Empty response from Gemini API.')
      return endpoint === '/api/ai/explain-unusual'
        ? { explanation: reply }
        : { analysis: reply }
    }

    lastError = data?.error?.message || `Gemini API request failed (${response.status}).`
    if (![404, 429, 500, 503].includes(response.status)) {
      throw new Error(lastError)
    }
  }

  throw new Error(lastError)
}

async function postAI(endpoint, payload) {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const data = await response.json().catch(() => ({}))
    if (response.ok) {
      return data
    }

    // If proxy is unavailable (e.g. npm run ai not started), try browser Gemini directly
    if (response.status >= 500 || response.status === 404) {
      const hasDirectKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim())
      if (hasDirectKey) {
        return await callGeminiDirect(endpoint, payload)
      }
    }

    throw new Error(data.error || `AI request failed (HTTP ${response.status})`)
  } catch (err) {
    const hasDirectKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY?.trim())
    if (hasDirectKey && (err instanceof TypeError || /failed to fetch|network/i.test(err?.message || ''))) {
      return await callGeminiDirect(endpoint, payload)
    }
    throw err
  }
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
