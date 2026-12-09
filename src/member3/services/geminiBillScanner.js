// geminiBillScanner.js – Scans a bill/receipt image using Google Gemini REST API

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

// Low-usage, fast Flash-Lite models ordered by preference for receipt OCR -> JSON
const BILL_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-flash-lite-latest',
]

const MAX_IMAGE_DIM = 1600
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
const REQUEST_TIMEOUT_MS = 30000

const BILL_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING' },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          quantity: { type: 'NUMBER' },
          unitPrice: { type: 'NUMBER' },
          totalPrice: { type: 'NUMBER' },
        },
        required: ['name', 'quantity', 'unitPrice', 'totalPrice'],
      },
    },
  },
  required: ['title', 'items'],
}

/**
 * Compresses & resizes a File/Blob image (up to 1600px) into JPEG base64
 * to keep Gemini uploads fast and avoid oversized payload failures.
 */
export async function readImageAsBase64(file) {
  if (!file || !file.type?.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).')
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is too large (max 15 MB). Please choose a smaller photo.')
  }

  const bitmapUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode the selected image.'))
      el.src = bitmapUrl
    })

    const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width, img.height))
    const width = Math.max(1, Math.round(img.width * scale))
    const height = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    canvas.getContext('2d').drawImage(img, 0, 0, width, height)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    return {
      base64Data: dataUrl.split(',')[1],
      mimeType: 'image/jpeg',
    }
  } finally {
    URL.revokeObjectURL(bitmapUrl)
  }
}

/**
 * Calls Gemini Vision to extract structured bill line items:
 * returns { title, items: [{ id, name, quantity, unitPrice, totalPrice }] }.
 */
export async function scanBillImage({ base64Data, mimeType }, externalSignal) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY?.trim()
  if (!apiKey) {
    throw new Error(
      'Missing VITE_GEMINI_API_KEY in .env. Add your Gemini API key and restart the dev server.',
    )
  }

  const requestBody = JSON.stringify({
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'image/jpeg',
              data: base64Data,
            },
          },
          {
            text:
              'Extract the store/bill title and every purchased line item from this receipt or shopping list image. ' +
              'For each item return: name, quantity (default 1 if not shown), unitPrice (price of each unit), and totalPrice (quantity * unitPrice). ' +
              'Include tax/delivery as an item if explicitly charged on the bill, and omit subtotal/grand-total summary lines.',
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: BILL_SCHEMA,
      temperature: 0.1,
    },
  })

  let data = null
  let lastError = 'Gemini API request failed.'

  for (const model of BILL_MODELS) {
    const timeoutController = new AbortController()
    const timeoutId = setTimeout(() => timeoutController.abort(), REQUEST_TIMEOUT_MS)
    const onExternalAbort = () => timeoutController.abort()
    externalSignal?.addEventListener('abort', onExternalAbort, { once: true })

    try {
      const response = await fetch(`${GEMINI_BASE}/${model}:generateContent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        signal: timeoutController.signal,
        body: requestBody,
      })

      const json = await response.json().catch(() => null)
      if (response.ok) {
        data = json
        break
      }

      lastError = json?.error?.message || `Gemini API request failed (${response.status}).`
      // Retry next Flash-Lite model only on transient demand/quota/availability errors
      if (![404, 429, 500, 503].includes(response.status)) {
        const fatal = new Error(lastError)
        fatal.nonRetryable = true
        throw fatal
      }
    } catch (err) {
      if (err?.nonRetryable) {
        throw err
      }
      if (err?.name === 'AbortError') {
        if (externalSignal?.aborted) throw new Error('Bill scan cancelled.')
        lastError = 'Gemini API timed out. Please try again.'
      } else {
        lastError = 'Network error while contacting Gemini API.'
      }
    } finally {
      clearTimeout(timeoutId)
      externalSignal?.removeEventListener('abort', onExternalAbort)
    }
  }

  if (!data) {
    throw new Error(lastError)
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text
  if (!rawText) {
    throw new Error('Gemini did not return any bill details. Try a clearer photo.')
  }

  let parsed
  try {
    const json = JSON.parse(rawText)
    parsed = Array.isArray(json) ? json[0] : json
  } catch {
    throw new Error('Could not parse scanned bill response as JSON.')
  }

  const items = (Array.isArray(parsed?.items) ? parsed.items : [])
    .slice(0, 100)
    .map((item, idx) => {
      const rawQty = Number(item.quantity)
      const quantity = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1

      let unitPrice = Number(item.unitPrice)
      let totalPrice = Number(item.totalPrice)

      if (!(Number.isFinite(unitPrice) && unitPrice > 0) && Number.isFinite(totalPrice) && totalPrice > 0) {
        unitPrice = Number((totalPrice / quantity).toFixed(2))
      } else if (!(Number.isFinite(totalPrice) && totalPrice > 0) && Number.isFinite(unitPrice) && unitPrice > 0) {
        totalPrice = Number((unitPrice * quantity).toFixed(2))
      }

      if (!(Number.isFinite(totalPrice) && totalPrice > 0)) return null

      return {
        id: `${Date.now()}-${idx}`,
        name: String(item.name || `Item ${idx + 1}`).trim().slice(0, 80) || `Item ${idx + 1}`,
        quantity: Number(quantity.toFixed(2)),
        unitPrice: Number(unitPrice.toFixed(2)),
        totalPrice: Number(totalPrice.toFixed(2)),
      }
    })
    .filter(Boolean)

  if (items.length === 0) {
    throw new Error('No priced items were detected on this bill. Try another photo.')
  }

  return {
    title: String(parsed?.title || 'Scanned Bill').trim().slice(0, 80) || 'Scanned Bill',
    items,
  }
}
