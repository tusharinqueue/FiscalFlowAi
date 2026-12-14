import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import {
  getTransactions as apiGetTransactions,
  addTransaction as apiAddTransaction,
  updateTransaction as apiUpdateTransaction,
  deleteTransaction as apiDeleteTransaction,
} from '../member1/services/transactionAPI'

// Fetch all transactions (GET)
export const fetchTransactions = createAsyncThunk(
  'transactions/fetchTransactions',
  async (_, { rejectWithValue }) => {
    try {
      return await apiGetTransactions()
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to fetch transactions.')
    }
  },
  {
    // Avoid duplicate concurrent GET requests
    condition: (_, { getState }) => {
      const { loading } = getState().transactions
      return !loading
    },
  }
)

// Add a new transaction (POST)
export const addTransaction = createAsyncThunk(
  'transactions/addTransaction',
  async (newTransaction, { rejectWithValue }) => {
    try {
      return await apiAddTransaction(newTransaction)
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to add transaction.')
    }
  },
  {
    condition: (_, { getState }) => {
      const { operationStatus } = getState().transactions
      return operationStatus !== 'pending'
    },
  }
)

// Update an existing transaction (PATCH)
export const updateTransaction = createAsyncThunk(
  'transactions/updateTransaction',
  async ({ id, ...updatedFields }, { rejectWithValue }) => {
    try {
      return await apiUpdateTransaction(id, updatedFields)
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to update transaction.')
    }
  },
  {
    condition: (_, { getState }) => {
      const { operationStatus } = getState().transactions
      return operationStatus !== 'pending'
    },
  }
)

// Delete a transaction (DELETE)
export const deleteTransaction = createAsyncThunk(
  'transactions/deleteTransaction',
  async (id, { rejectWithValue }) => {
    try {
      return await apiDeleteTransaction(id)
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to delete transaction.')
    }
  },
  {
    condition: (_, { getState }) => {
      const { operationStatus } = getState().transactions
      return operationStatus !== 'pending'
    },
  }
)

const initialState = {
  items: [],
  loading: false,
  error: null,
  operationStatus: 'idle', // 'idle' | 'pending' | 'succeeded' | 'failed'
  operationError: null,
  lastOperation: null, // 'add' | 'update' | 'delete' | null
}

export const transactionSlice = createSlice({
  name: 'transactions',
  initialState,
  reducers: {
    clearOperationStatus: (state) => {
      state.operationStatus = 'idle'
      state.operationError = null
      state.lastOperation = null
    },
  },
  extraReducers: (builder) => {
    builder
      // ── fetchTransactions (GET) ────────────────────────────────
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false
        state.error = null
        // Deduplicate by id just in case
        const seen = new Set()
        state.items = (Array.isArray(action.payload) ? action.payload : []).filter((txn) => {
          if (!txn || txn.id == null) return false
          const key = String(txn.id)
          if (seen.has(key)) return false
          seen.add(key)
          return true
        })
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error?.message || 'Failed to fetch transactions.'
      })

      // ── addTransaction (POST) ──────────────────────────────────
      .addCase(addTransaction.pending, (state) => {
        state.operationStatus = 'pending'
        state.operationError = null
        state.lastOperation = 'add'
      })
      .addCase(addTransaction.fulfilled, (state, action) => {
        state.operationStatus = 'succeeded'
        state.operationError = null
        state.lastOperation = 'add'
        const created = action.payload
        if (created && !state.items.some((txn) => String(txn.id) === String(created.id))) {
          state.items.unshift(created)
        }
      })
      .addCase(addTransaction.rejected, (state, action) => {
        state.operationStatus = 'failed'
        state.operationError = action.payload || action.error?.message || 'Failed to add transaction.'
        state.lastOperation = 'add'
      })

      // ── updateTransaction (PATCH) ──────────────────────────────
      .addCase(updateTransaction.pending, (state) => {
        state.operationStatus = 'pending'
        state.operationError = null
        state.lastOperation = 'update'
      })
      .addCase(updateTransaction.fulfilled, (state, action) => {
        state.operationStatus = 'succeeded'
        state.operationError = null
        state.lastOperation = 'update'
        const updated = action.payload
        if (!updated) return
        const index = state.items.findIndex((txn) => String(txn.id) === String(updated.id))
        if (index !== -1) {
          state.items[index] = { ...state.items[index], ...updated }
        }
      })
      .addCase(updateTransaction.rejected, (state, action) => {
        state.operationStatus = 'failed'
        state.operationError = action.payload || action.error?.message || 'Failed to update transaction.'
        state.lastOperation = 'update'
      })

      // ── deleteTransaction (DELETE) ─────────────────────────────
      .addCase(deleteTransaction.pending, (state) => {
        state.operationStatus = 'pending'
        state.operationError = null
        state.lastOperation = 'delete'
      })
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.operationStatus = 'succeeded'
        state.operationError = null
        state.lastOperation = 'delete'
        const targetId = action.payload
        state.items = state.items.filter((txn) => String(txn.id) !== String(targetId))
      })
      .addCase(deleteTransaction.rejected, (state, action) => {
        state.operationStatus = 'failed'
        state.operationError = action.payload || action.error?.message || 'Failed to delete transaction.'
        state.lastOperation = 'delete'
      })
  },
})

export const { clearOperationStatus } = transactionSlice.actions

export const selectTransactions = (state) => state.transactions.items
export const selectTransactionsLoading = (state) => state.transactions.loading
export const selectTransactionsError = (state) => state.transactions.error
export const selectOperationStatus = (state) => state.transactions.operationStatus
export const selectOperationError = (state) => state.transactions.operationError

export default transactionSlice.reducer
