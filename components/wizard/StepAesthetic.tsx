'use client'

import { useWizard } from '@/lib/WizardContext'
import { Step } from '@/lib/types'

export default function StepAesthetic() {
  const { state, dispatch } = useWizard()
  const { aestheticRead } = state

  if (!aestheticRead) {
    // Should not happen — fallback to generate
    dispatch({ type: 'SET_STEP', payload: Step.Generate })
    return null
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-20">
      <p className="text-[11px] text-amber-500/70 uppercase tracking-[0.2em] font-medium mb-8 animate-fade-up">
        Claude analyzed your references
      </p>

      {/* Aesthetic read card */}
      <div className="glass rounded-2xl p-8 mb-8 border-gradient animate-fade-up" style={{ animationDelay: '100ms' }}>
        <p className="text-lg text-white/85 leading-relaxed mb-8">
          {aestheticRead.aestheticRead}
        </p>

        {/* Signal pills */}
        <div className="flex flex-wrap gap-2">
          {aestheticRead.signals.map((signal, i) => (
            <span
              key={i}
              className="px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.06] text-white/40 text-xs animate-fade-up"
              style={{ animationDelay: `${200 + i * 80}ms` }}
            >
              {signal}
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 animate-fade-up" style={{ animationDelay: '400ms' }}>
        <button
          onClick={() => dispatch({ type: 'SET_STEP', payload: Step.Generate })}
          className="flex-1 btn-primary !py-3.5"
        >
          {"That's right, build it"}
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="inline ml-2 -mt-px">
            <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <button
          onClick={() => dispatch({ type: 'SET_STEP', payload: Step.Brief })}
          className="btn-secondary !py-3.5"
        >
          Let me adjust
        </button>
      </div>
    </div>
  )
}
