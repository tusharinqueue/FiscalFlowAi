import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { getLiveIndianMarketData } from './src/member4/services/indianMarketService4.js'

function indianMarketDevPlugin() {
  return {
    name: 'indian-market-dev-api',
    configureServer(server) {
      server.middlewares.use('/api/market/indian', async (req, res, next) => {
        if (req.method !== 'GET') return next()
        try {
          const reqUrl = new URL(req.url || '/', 'http://localhost')
          const forceRefresh = reqUrl.searchParams.get('refresh') === '1'
          const data = await getLiveIndianMarketData({ forceRefresh })
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(data))
        } catch (error) {
          res.statusCode = 502
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: error.message || 'Unable to fetch live Indian market data.' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), indianMarketDevPlugin()],
  server: {
    proxy: {
      '/api/ai': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router-dom') || id.includes('react-dom') || id.includes('/react/')) {
              return 'react-vendor'
            }
            if (id.includes('@reduxjs/toolkit') || id.includes('react-redux') || id.includes('zustand')) {
              return 'state-vendor'
            }
            if (id.includes('lucide-react')) {
              return 'icons-vendor'
            }
          }
        },
      },
    },
  },
})
