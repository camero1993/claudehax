'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useWizard } from '@/lib/WizardContext'
import { Step, UploadedImage, AestheticRead } from '@/lib/types'
import ImageDropzone from '@/components/ui/ImageDropzone'

// Sub-step within the brief flow
type BriefPhase = 'describe' | 'vibes' | 'brands' | 'extras'

interface SuggestedBrand {
  name: string
  reason: string
}

export default function StepBrief() {
  const { dispatch } = useWizard()

  // Sub-step state
  const [phase, setPhase] = useState<BriefPhase>('describe')
  const [isTransitioning, setIsTransitioning] = useState(false)

  // Collected data
  const [description, setDescription] = useState('')
  const [selectedVibes, setSelectedVibes] = useState<string[]>([])
  const [selectedBrands, setSelectedBrands] = useState<string[]>([])
  const [images, setImages] = useState<UploadedImage[]>([])
  const [avoids, setAvoids] = useState('')

  // AI suggestions
  const [suggestedVibes, setSuggestedVibes] = useState<string[]>([])
  const [suggestedBrands, setSuggestedBrands] = useState<SuggestedBrand[]>([])
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-focus textarea on mount
  useEffect(() => {
    if (phase === 'describe') {
      textareaRef.current?.focus()
    }
  }, [phase])

  // Smooth transition between phases
  const goToPhase = useCallback((next: BriefPhase) => {
    setIsTransitioning(true)
    setTimeout(() => {
      setPhase(next)
      setIsTransitioning(false)
    }, 300)
  }, [])

  // Phase 1 → 2: Submit description, fetch AI suggestions
  const handleDescriptionSubmit = async () => {
    if (description.trim().length < 10 || isLoadingSuggestions) return
    setIsLoadingSuggestions(true)

    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: description.trim() }),
      })

      if (res.ok) {
        const data = await res.json()
        if (data.vibes) setSuggestedVibes(data.vibes)
        if (data.brands) setSuggestedBrands(data.brands)
      }
    } catch {
      // Fallback to generic vibes if API fails
      setSuggestedVibes(['Bold', 'Minimal', 'Warm', 'Playful', 'Technical'])
      setSuggestedBrands([])
    }

    setIsLoadingSuggestions(false)
    goToPhase('vibes')
  }

  // Handle Enter key in textarea (Shift+Enter for newline)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleDescriptionSubmit()
    }
  }

  // Final submit — assemble brief and advance
  const handleFinalSubmit = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)

    const fullDescription = selectedVibes.length > 0
      ? `${description.trim()} [Vibes: ${selectedVibes.join(', ')}]`
      : description.trim()

    const updatedBrief = {
      description: fullDescription,
      inspirationImages: images,
      namedBrands: selectedBrands,
      avoids,
    }

    dispatch({ type: 'SET_BRIEF', payload: updatedBrief })

    const hasInspiration = images.length > 0 || selectedBrands.length > 0

    if (hasInspiration) {
      try {
        const res = await fetch('/api/synthesize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ brief: updatedBrief }),
        })

        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data: AestheticRead = await res.json()

        if (data.aestheticRead) {
          dispatch({ type: 'SET_AESTHETIC_READ', payload: data })
          dispatch({ type: 'SET_STEP', payload: Step.Aesthetic })
        } else {
          dispatch({ type: 'SET_STEP', payload: Step.Generate })
        }
      } catch (err) {
        dispatch({ type: 'SET_ERROR', payload: err instanceof Error ? err.message : 'Synthesis failed' })
        setIsSubmitting(false)
        return
      }
    } else {
      dispatch({ type: 'SET_STEP', payload: Step.Generate })
    }

    setIsSubmitting(false)
  }

  const toggleVibe = (v: string) => {
    setSelectedVibes(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v])
  }

  const toggleBrand = (name: string) => {
    setSelectedBrands(prev => prev.includes(name) ? prev.filter(x => x !== name) : [...prev, name])
  }

  return (
    <div className={`
      flex flex-col items-center justify-center min-h-[calc(100vh-65px)] px-6
      transition-all duration-300 ease-out
      ${isTransitioning ? 'opacity-0 scale-[0.98]' : 'opacity-100 scale-100'}
    `}>

      {/* ── Phase 1: Describe ────────────────────────────────── */}
      {phase === 'describe' && (
        <div className="w-full max-w-xl bg-dot-grid">
          <h1 className="text-3xl font-semibold text-gradient-subtle text-center mb-2">
            Tell me about your brand.
          </h1>
          <p className="text-sm text-white/30 text-center mb-10">
            Describe what you&apos;re building and who it&apos;s for
          </p>

          <div className="relative border-gradient rounded-2xl">
            <textarea
              ref={textareaRef}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="A yoga studio for busy professionals who want to feel grounded without the wellness-bro energy..."
              rows={3}
              className="input-glass pr-14 leading-relaxed"
            />
            {/* Submit arrow */}
            <button
              onClick={handleDescriptionSubmit}
              disabled={description.trim().length < 10 || isLoadingSuggestions}
              className={`
                absolute right-3 bottom-3 w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200
                ${description.trim().length >= 10
                  ? 'btn-primary !px-0 !py-0 w-10 h-10'
                  : 'bg-white/[0.04] text-white/15 border border-white/[0.06]'
                }
              `}
            >
              {isLoadingSuggestions ? (
                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="rotate-[-90deg]">
                  <path d="M8 3L14 9L12.6 10.4L9 6.8V13H7V6.8L3.4 10.4L2 9L8 3Z" fill="currentColor"/>
                </svg>
              )}
            </button>
          </div>

          <p className="text-[11px] text-white/15 text-center mt-5 tracking-wide">
            Press <kbd className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-white/30 font-mono text-[10px]">Enter</kbd> to continue
          </p>
        </div>
      )}

      {/* ── Phase 2: Vibes ───────────────────────────────────── */}
      {phase === 'vibes' && (
        <div className="w-full max-w-lg text-center">
          <p className="text-xs text-amber-500/80 uppercase tracking-[0.2em] mb-3 font-medium">Based on your idea</p>
          <h2 className="text-3xl font-semibold text-gradient-subtle mb-2">
            How should it feel?
          </h2>
          <p className="text-sm text-white/30 mb-10">Select all that resonate</p>

          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {suggestedVibes.map((v, i) => (
              <button
                key={v}
                onClick={() => toggleVibe(v)}
                className={`
                  px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200
                  animate-fade-up
                  ${selectedVibes.includes(v)
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-[0_0_12px_rgba(217,119,6,0.15)]'
                    : 'bg-white/[0.04] text-white/50 border border-white/[0.06] hover:bg-white/[0.08] hover:text-white/80 hover:border-white/10'
                  }
                `}
                style={{ animationDelay: `${i * 80}ms` }}
              >
                {selectedVibes.includes(v) && (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="inline mr-1.5 -mt-0.5">
                    <path d="M2.5 6L5 8.5L9.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {v}
              </button>
            ))}
          </div>

          <button onClick={() => goToPhase('brands')} className="btn-primary">
            Continue
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="inline ml-2 -mt-px">
              <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button
            onClick={() => goToPhase('brands')}
            className="block mx-auto mt-4 text-xs text-white/20 hover:text-white/40 transition-colors"
          >
            Skip this step
          </button>
        </div>
      )}

      {/* ── Phase 3: Brands ──────────────────────────────────── */}
      {phase === 'brands' && (
        <div className="w-full max-w-lg text-center">
          <p className="text-xs text-amber-500/80 uppercase tracking-[0.2em] mb-3 font-medium">Inspiration</p>
          <h2 className="text-3xl font-semibold text-gradient-subtle mb-2">
            Which brands do you admire?
          </h2>
          <p className="text-sm text-white/30 mb-10">These guide the aesthetic direction</p>

          {suggestedBrands.length > 0 ? (
            <div className="space-y-2.5 mb-12 text-left max-w-md mx-auto">
              {suggestedBrands.map((b, i) => (
                <button
                  key={b.name}
                  onClick={() => toggleBrand(b.name)}
                  className={`
                    w-full flex items-center gap-4 px-5 py-4 rounded-xl text-left transition-all duration-200
                    animate-fade-up
                    ${selectedBrands.includes(b.name)
                      ? 'glass border-amber-500/30 shadow-[0_0_20px_rgba(217,119,6,0.08)]'
                      : 'bg-white/[0.02] border border-white/[0.06] hover:bg-white/[0.04] hover:border-white/10'
                    }
                  `}
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className={`
                    w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all duration-200
                    ${selectedBrands.includes(b.name)
                      ? 'border-amber-500 bg-amber-500'
                      : 'border-white/15'
                    }
                  `}>
                    {selectedBrands.includes(b.name) && (
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                        <path d="M2 5L4 7L8 3" stroke="black" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </div>
                  <div>
                    <p className={`text-sm font-medium transition-colors ${selectedBrands.includes(b.name) ? 'text-white' : 'text-white/60'}`}>
                      {b.name}
                    </p>
                    <p className="text-xs text-white/25 mt-0.5">{b.reason}</p>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-white/20 mb-12">No specific brands suggested — continue to build.</p>
          )}

          <button onClick={() => goToPhase('extras')} className="btn-primary">
            Continue
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="inline ml-2 -mt-px">
              <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <button
            onClick={() => goToPhase('extras')}
            className="block mx-auto mt-4 text-xs text-white/20 hover:text-white/40 transition-colors"
          >
            Skip this step
          </button>
        </div>
      )}

      {/* ── Phase 4: Extras (uploads + avoids) ───────────────── */}
      {phase === 'extras' && (
        <div className="w-full max-w-lg text-center">
          <p className="text-xs text-amber-500/80 uppercase tracking-[0.2em] mb-3 font-medium">Almost there</p>
          <h2 className="text-3xl font-semibold text-gradient-subtle mb-2">
            Anything else?
          </h2>
          <p className="text-sm text-white/30 mb-10">Optional — skip to start building</p>

          <div className="text-left space-y-6 mb-10">
            {/* Screenshot upload */}
            <div>
              <p className="text-xs text-white/40 mb-2 tracking-wide">Visual inspiration</p>
              <ImageDropzone images={images} onChange={setImages} />
            </div>

            {/* Avoids */}
            <div>
              <p className="text-xs text-white/40 mb-2 tracking-wide">{"I don't want it to feel like..."}</p>
              <input
                type="text"
                value={avoids}
                onChange={(e) => setAvoids(e.target.value)}
                placeholder='e.g. "corporate banking", "generic SaaS"'
                className="input-glass !rounded-xl !py-3.5 !px-4 text-sm"
              />
            </div>
          </div>

          <button
            onClick={handleFinalSubmit}
            disabled={isSubmitting}
            className="btn-primary"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                Building your brand...
              </span>
            ) : (
              <>
                Build My Brand
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="inline ml-2 -mt-px">
                  <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </>
            )}
          </button>
          <button
            onClick={handleFinalSubmit}
            disabled={isSubmitting}
            className="block mx-auto mt-4 text-xs text-white/20 hover:text-white/40 transition-colors"
          >
            Skip and build
          </button>
        </div>
      )}
    </div>
  )
}
