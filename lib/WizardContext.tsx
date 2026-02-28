'use client'

import { useReducer, createContext, useContext } from 'react'
import {
  Step,
  WizardState,
  WizardAction,
  BrandBrief,
} from './types'

// ── Initial State ─────────────────────────────────────────────────
const defaultBrief: BrandBrief = {
  description: '',
  inspirationImages: [],
  namedBrands: [],
  avoids: '',
}

export const initialState: WizardState = {
  step: Step.Brief,
  brief: defaultBrief,
  aestheticRead: null,
  brandOutput: null,
  partialBrandOutput: {},
  mockupHtml: '',
  logoUrl: null,
  logoStatus: [],
  isLoading: false,
  error: null,
}

// ── Reducer ───────────────────────────────────────────────────────
export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.payload, error: null }
    case 'SET_BRIEF':
      return { ...state, brief: { ...state.brief, ...action.payload } }
    case 'SET_AESTHETIC_READ':
      return { ...state, aestheticRead: action.payload }
    case 'SET_PARTIAL_BRAND':
      return { ...state, partialBrandOutput: { ...state.partialBrandOutput, ...action.payload } }
    case 'SET_BRAND_OUTPUT':
      return { ...state, brandOutput: action.payload, partialBrandOutput: action.payload }
    case 'APPEND_HTML_CHUNK':
      return { ...state, mockupHtml: state.mockupHtml + action.payload }
    case 'RESET_MOCKUP_HTML':
      return { ...state, mockupHtml: '' }
    case 'SET_MOCKUP_HTML':
      return { ...state, mockupHtml: action.payload }
    case 'SET_LOGO_URL':
      return { ...state, logoUrl: action.payload }
    case 'APPEND_LOGO_STATUS':
      return { ...state, logoStatus: [...state.logoStatus, action.payload] }
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload }
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false }
    default:
      return state
  }
}

// ── Context ───────────────────────────────────────────────────────
export const WizardContext = createContext<{
  state: WizardState
  dispatch: React.Dispatch<WizardAction>
} | null>(null)

export function useWizard() {
  const ctx = useContext(WizardContext)
  if (!ctx) throw new Error('useWizard must be used inside WizardContext.Provider')
  return ctx
}

// ── Provider component ────────────────────────────────────────────
export function WizardProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(wizardReducer, initialState)
  return (
    <WizardContext.Provider value={{ state, dispatch }}>
      {children}
    </WizardContext.Provider>
  )
}
