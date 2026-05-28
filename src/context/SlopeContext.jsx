/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useReducer } from 'react'
import { DEFAULTS } from '../constants/defaults.js'
import { buildBenchesFromParams } from '../utils/geometry.js'
import { slopeReducer } from './slopeReducer.js'

const initialGlobalParams = {
  benchHeight: DEFAULTS.benchHeight,
  benchFaceAngle: DEFAULTS.benchFaceAngle,
  bermWidth: DEFAULTS.bermWidth,
  benchCount: DEFAULTS.benchCount,
}

const initialState = {
  direction: DEFAULTS.direction,
  benches: buildBenchesFromParams(initialGlobalParams),
  globalParams: initialGlobalParams,
}

export const SlopeContext = createContext(null)

export function SlopeProvider({ children }) {
  const [state, dispatch] = useReducer(slopeReducer, initialState)
  return (
    <SlopeContext.Provider value={{ state, dispatch }}>
      {children}
    </SlopeContext.Provider>
  )
}

export function useSlopeContext() {
  const ctx = useContext(SlopeContext)
  if (!ctx) {
    throw new Error('useSlopeContext must be used within a SlopeProvider')
  }
  return ctx
}
