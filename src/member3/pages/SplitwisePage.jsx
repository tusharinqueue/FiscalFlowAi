import React from 'react'
import { SplitwiseProvider } from '../context/SplitwiseContext'
import Splitwise from './Splitwise'

export default function SplitwisePage() {
  return (
    <SplitwiseProvider>
      <Splitwise />
    </SplitwiseProvider>
  )
}

