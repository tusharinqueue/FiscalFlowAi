import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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
