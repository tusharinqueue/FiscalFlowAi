import { configureStore } from '@reduxjs/toolkit'
import transactionsReducer from './transactionsSlice.js'

export const store = configureStore({
  reducer: {
    transactions: transactionsReducer,
  },
})

// Expose store globally on window for easy inspection and viva demonstration
if (typeof window !== 'undefined') {
  window.store = store
}

export default store
