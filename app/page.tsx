'use client'

import { useState, useEffect, useRef } from 'react'
import { WizardProvider, useWizard } from '@/lib/WizardContext'
import { Step } from '@/lib/types'
import StepBrief from '@/components/wizard/StepBrief'
import StepAesthetic from '@/components/wizard/StepAesthetic'
import StepGenerate from '@/components/wizard/StepGenerate'
import StepStudio from '@/components/wizard/StepStudio'
import StepBrandKit from '@/components/wizard/StepBrandKit'

const STEPS = [StepBrief, StepAesthetic, StepGenerate, StepStudio, StepBrandKit]
const STEP_LABELS = ['Brief', 'Aesthetic', 'Generate', 'Studio', 'Brand Kit']

function WizardShell() {
  const { state, dispatch } = useWizard()
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [displayStep, setDisplayStep] = useState(state.step)
  const prevStep = useRef(state.step)

  // Page transition effect
  useEffect(() => {
    if (state.step !== prevStep.current) {
      setIsTransitioning(true)
      const fadeOut = setTimeout(() => {
        setDisplayStep(state.step)
        prevStep.current = state.step
      }, 200)
      const fadeIn = setTimeout(() => {
        setIsTransitioning(false)
      }, 250)
      return () => { clearTimeout(fadeOut); clearTimeout(fadeIn) }
    }
  }, [state.step])

  const DisplayedStep = STEPS[displayStep]

  return (
    <main className="min-h-screen text-white relative">
      {/* Ambient top glow */}
      <div className="fixed inset-x-0 top-0 h-[500px] bg-ambient-glow pointer-events-none z-0" />

      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center gap-4 px-8 py-4 border-b border-white/[0.06] bg-[#080808]/80 backdrop-blur-xl">
        {/* Logo mark */}
        <div className="flex items-center gap-3">
          <div className="relative w-7 h-7 flex items-center justify-center">
            <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-amber-500/20 to-amber-600/5" />
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="relative">
              <path d="M7 0L9.5 4.5L14 7L9.5 9.5L7 14L4.5 9.5L0 7L4.5 4.5L7 0Z" fill="#D97706"/>
            </svg>
          </div>
          <span className="text-sm font-medium tracking-wide">
            <span className="text-white/50">Claude</span>
            {' '}
            <span className="text-gradient">Brand Builder</span>
          </span>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 ml-auto">
          {STEP_LABELS.map((label, i) => (
            <div key={i} className="flex items-center gap-2">
              {i > 0 && (
                <div className={`w-4 h-px transition-all duration-500 ${
                  i <= state.step ? 'bg-amber-500/30' : 'bg-white/[0.06]'
                }`} />
              )}
              <div className="flex items-center gap-1.5">
                <div className={`relative w-2 h-2 rounded-full transition-all duration-500 ${
                  i === state.step
                    ? 'bg-amber-500 shadow-[0_0_8px_rgba(217,119,6,0.5)]'
                    : i < state.step
                    ? 'bg-white/40'
                    : 'bg-white/10'
                }`}>
                  {i === state.step && (
                    <div className="absolute inset-0 rounded-full bg-amber-500/40 animate-glow-pulse" />
                  )}
                </div>
                <span className={`text-[11px] tracking-wide transition-all duration-300 hidden sm:inline ${
                  i === state.step
                    ? 'text-amber-500/80'
                    : i < state.step
                    ? 'text-white/30'
                    : 'text-white/15'
                }`}>
                  {label}
                </span>
              </div>
            </div>
          ))}
        </div>
      </header>

      {/* Active step with page transition */}
      <div
        className={`relative z-10 transition-all duration-300 ease-out ${
          isTransitioning
            ? 'opacity-0 translate-y-2'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <DisplayedStep />
      </div>

      {/* Error toast */}
      {state.error && (
        <div className="fixed bottom-6 left-1/2 z-50 animate-toast-in">
          <div className="flex items-center gap-3 bg-red-950/80 backdrop-blur-xl border border-red-800/40 text-red-200 text-sm px-5 py-3.5 rounded-xl shadow-2xl shadow-red-950/50">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
              <path d="M8 1L15 14H1L8 1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill="none"/>
              <path d="M8 6V9M8 11V11.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span>{state.error}</span>
            <button
              onClick={() => dispatch({ type: 'SET_ERROR', payload: null })}
              className="ml-2 text-red-400 hover:text-red-200 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 3L11 11M11 3L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

export default function Page() {
  return (
    <WizardProvider>
      <WizardShell />
    </WizardProvider>
  )
}
