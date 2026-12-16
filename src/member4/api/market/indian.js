// Serverless API handler (e.g. Vercel) serving live Indian NSE/BSE & AMFI market data at /api/market/indian
import { getLiveIndianMarketData } from '../../services/indianMarketService4.js'

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204
    res.end()
    return
  }

  if (req.method !== 'GET') {
    res.statusCode = 405
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'Method not allowed' }))
    return
  }

  try {
    const reqUrl = new URL(req.url || '/', 'http://localhost')
    const forceRefresh = reqUrl.searchParams.get('refresh') === '1'
    const data = await getLiveIndianMarketData({ forceRefresh })
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')
    res.end(JSON.stringify(data))
  } catch (error) {
    res.statusCode = 502
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: error?.message || 'Unable to fetch live Indian market data.' }))
  }
}
