import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getLiveIndianMarketData } from './src/member4/services/indianMarketService4.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Load GEMINI_API_KEY from .env without requiring extra packages
function loadEnvKey(keyName) {
  if (process.env[keyName]) return process.env[keyName]
  const candidates = [
    path.resolve(__dirname, '.env'),
    path.resolve(process.cwd(), '.env'),
  ]
  for (const envPath of candidates) {
    try {
      const content = fs.readFileSync(envPath, 'utf8')
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const eqIndex = trimmed.indexOf('=')
        if (eqIndex === -1) continue
        const k = trimmed.slice(0, eqIndex).trim()
        const v = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '')
        if (k === keyName && v) return v
      }
    } catch {
      // .env file not found at this path
    }
  }
  return ''
}

const PORT = 3002
const GEMINI_MODEL = 'gemini-3.5-flash-lite'

function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
      if (raw.length > 1_000_000) reject(new Error('Request body too large'))
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        reject(new Error('Invalid JSON body'))
      }
    })
    req.on('error', reject)
  })
}

async function callGemini(prompt) {
  const apiKey = loadEnvKey('GEMINI_API_KEY') || loadEnvKey('VITE_GEMINI_API_KEY')
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error('GEMINI_API_KEY is not set in .env')
    err.statusCode = 500
    throw err
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 300,
      },
    }),
  })

  if (!response.ok) {
    const text = await response.text()
    const err = new Error(`Gemini API error (${response.status}): ${text}`)
    err.statusCode = 502
    throw err
  }

  const data = await response.json()
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim()
  if (!reply) {
    const err = new Error('Empty response from Gemini API')
    err.statusCode = 502
    throw err
  }
  return reply
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    res.end()
    return
  }

  if (req.method === 'GET' && req.url?.startsWith('/api/market/indian')) {
    try {
      const reqUrl = new URL(req.url, `http://localhost:${PORT}`)
      const forceRefresh = reqUrl.searchParams.get('refresh') === '1'
      const data = await getLiveIndianMarketData({ forceRefresh })
      sendJson(res, 200, data)
    } catch (error) {
      sendJson(res, 502, { error: error.message || 'Unable to fetch live Indian market data.' })
    }
    return
  }

  if (req.method === 'POST' && req.url === '/api/ai/analyse-all') {
    try {
      const { totalIncome, totalExpense, balance, transactionCount, categoryBreakdown, unusualItems, budgetWarnings } = await readBody(req)
      if (!transactionCount) {
        sendJson(res, 400, { error: 'No transactions available to analyse.' })
        return
      }

      const prompt = [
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

      const analysis = await callGemini(prompt)
      sendJson(res, 200, { analysis })
    } catch (error) {
      sendJson(res, error.statusCode || 500, { error: error.message || 'Overall AI analysis failed.' })
    }
    return
  }

  if (req.method === 'POST' && req.url === '/api/ai/analyse-transaction') {
    try {
      const { transaction, totalMonthlyExpense, categoryAverage, unusualMessage } = await readBody(req)
      if (!transaction || !transaction.title) {
        sendJson(res, 400, { error: 'Transaction details are required.' })
        return
      }

      const prompt = [
        'You are a helpful personal finance assistant for an Indian user (currency is INR ₹).',
        'Keep your answer short, simple, and easy to read. Do NOT write long paragraphs.',
        'Respond in exactly 4 short bullet points using these labels:',
        '- Explanation: (1 short sentence explaining what this transaction is)',
        '- Classification: (Necessary or Discretionary, or "Unclear from title" if unsure, plus 3-5 words why)',
        '- Habit Insight: (1 short sentence on how it affects their spending)',
        '- Suggestion: (1 practical financial tip)',
        '',
        `Transaction: "${transaction.title}", Amount: ₹${transaction.amount}, Type: ${transaction.type}, Category: ${transaction.category}, Date: ${transaction.date}, Notes: "${transaction.description || 'None'}"`,
        `Total expenses logged: ₹${totalMonthlyExpense || 0}`,
        categoryAverage ? `User's average in ${transaction.category}: ₹${Math.round(categoryAverage)}` : '',
        unusualMessage ? `Alert: ${unusualMessage}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      const analysis = await callGemini(prompt)
      sendJson(res, 200, { analysis })
    } catch (error) {
      sendJson(res, error.statusCode || 500, { error: error.message || 'AI analysis failed.' })
    }
    return
  }

  if (req.method === 'POST' && req.url === '/api/ai/explain-unusual') {
    try {
      const { transaction, categoryAverage, ratio } = await readBody(req)
      if (!transaction) {
        sendJson(res, 400, { error: 'Transaction details are required.' })
        return
      }

      const prompt = [
        'You are a concise personal finance assistant (currency INR ₹).',
        'In 2 short sentences maximum, explain why this spending spike matters and give 1 quick tip to stay on track.',
        `Transaction: "${transaction.title}" (₹${transaction.amount}) in ${transaction.category}.`,
        `Usual average in ${transaction.category}: ₹${Math.round(categoryAverage)} (${ratio.toFixed(1)}x higher than usual).`,
      ].join('\n')

      const explanation = await callGemini(prompt)
      sendJson(res, 200, { explanation })
    } catch (error) {
      sendJson(res, error.statusCode || 500, { error: error.message || 'Could not generate explanation.' })
    }
    return
  }

  sendJson(res, 404, { error: 'Not found' })
})

server.listen(PORT, () => {
  console.log(`Gemini AI proxy running at http://localhost:${PORT}`)
})

