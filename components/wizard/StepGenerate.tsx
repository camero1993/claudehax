'use client'

import { useEffect, useRef, useState } from 'react'
import { useWizard } from '@/lib/WizardContext'
import { Step, BrandOutput, PartialBrandOutput } from '@/lib/types'
import { consumeSSEStream, extractPartialBrand } from '@/lib/streaming'
import ColorSwatch from '@/components/ui/ColorSwatch'
import FontPreview from '@/components/ui/FontPreview'

export default function StepGenerate() {
  const { state, dispatch } = useWizard()
  const [partial, setPartial] = useState<PartialBrandOutput>({})
  const [isStreaming, setIsStreaming] = useState(false)
  const hasStarted = useRef(false)

  useEffect(() => {
    if (hasStarted.current) return
    hasStarted.current = true
    setIsStreaming(true)

    let accumulated = ''

    consumeSSEStream(
      '/api/generate',
      { brief: state.brief, aestheticRead: state.aestheticRead },
      // onChunk — extract partial fields as they stream in
      (chunk) => {
        accumulated += chunk
        const extracted = extractPartialBrand(accumulated)
        setPartial(extracted as PartialBrandOutput)
        dispatch({ type: 'SET_PARTIAL_BRAND', payload: extracted as PartialBrandOutput })
      },
      // onComplete — parse full JSON and advance
      (fullText) => {
        try {
          const cleaned = fullText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
          const brandOutput: BrandOutput = JSON.parse(cleaned)
          dispatch({ type: 'SET_BRAND_OUTPUT', payload: brandOutput })
          setPartial(brandOutput)
          setIsStreaming(false)
          // Auto-advance to mockup after a short delay so user sees the completed state
          setTimeout(() => {
            dispatch({ type: 'SET_STEP', payload: Step.Studio })
          }, 2000)
        } catch {
          dispatch({ type: 'SET_ERROR', payload: 'Failed to parse brand output' })
          setIsStreaming(false)
        }
      },
      // onError
      (msg) => {
        dispatch({ type: 'SET_ERROR', payload: msg })
        setIsStreaming(false)
      }
    )
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const palette = (partial.palette ?? []) as { role: string; hex: string; name: string }[]
  const typography = partial.typography as { heading?: { family?: string; weight?: string }; body?: { family?: string; weight?: string } } | undefined

  return (
    <div className="flex min-h-[calc(100vh-65px)]">
      {/* Left column — Identity Card */}
      <div className="flex-1 flex flex-col justify-center px-16 py-16 border-r border-white/[0.06]">
        {/* Brand name */}
        {partial.name ? (
          <h1
            className="text-7xl font-extrabold text-white mb-5 animate-fade-up leading-[1.1]"
            style={{
              fontFamily: typography?.heading?.family
                ? `'${typography.heading.family}', sans-serif`
                : 'inherit',
            }}
          >
            {partial.name}
            {isStreaming && !partial.tagline && (
              <span className="inline-block w-[3px] h-[0.8em] bg-amber-500 ml-1 animate-cursor-blink align-baseline" />
            )}
          </h1>
        ) : (
          <div className="mb-5">
            <div className="h-[72px] w-72 skeleton-shimmer rounded-xl" />
          </div>
        )}

        {/* Tagline */}
        {partial.tagline ? (
          <p className="text-xl text-white/50 mb-10 animate-fade-up max-w-md" style={{ animationDelay: '200ms' }}>
            {partial.tagline}
            {isStreaming && !partial.voice && (
              <span className="inline-block w-[2px] h-[0.9em] bg-amber-500/70 ml-1 animate-cursor-blink align-baseline" />
            )}
          </p>
        ) : (
          <div className="mb-10">
            <div className="h-6 w-56 skeleton-shimmer rounded-lg" />
          </div>
        )}

        {/* Voice */}
        {partial.voice ? (
          <div className="animate-fade-up" style={{ animationDelay: '400ms' }}>
            <p className="text-[11px] text-amber-500/70 uppercase tracking-[0.2em] mb-3 font-medium">Brand Voice</p>
            <p className="text-sm text-white/40 leading-relaxed max-w-md">
              {partial.voice}
              {isStreaming && partial.voice && !partial.palette?.length && (
                <span className="inline-block w-[2px] h-[0.9em] bg-amber-500/50 ml-0.5 animate-cursor-blink align-baseline" />
              )}
            </p>
          </div>
        ) : (
          partial.tagline && (
            <div>
              <div className="h-3 w-20 skeleton-shimmer rounded mb-3" />
              <div className="space-y-2">
                <div className="h-4 w-80 skeleton-shimmer rounded" />
                <div className="h-4 w-64 skeleton-shimmer rounded" />
              </div>
            </div>
          )
        )}

        {/* Loading indicator */}
        {isStreaming && (
          <div className="mt-10 flex items-center gap-3 text-xs text-white/25">
            <div className="flex gap-1">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse-dot" />
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse-dot" style={{ animationDelay: '300ms' }} />
              <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse-dot" style={{ animationDelay: '600ms' }} />
            </div>
            Claude is designing your brand
          </div>
        )}

        {/* Continue button (when done) */}
        {!isStreaming && partial.name && (
          <button
            onClick={() => dispatch({ type: 'SET_STEP', payload: Step.Studio })}
            className="mt-10 btn-primary w-fit animate-fade-up"
          >
            Open Studio
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="inline ml-2 -mt-px">
              <path d="M5 3L9 7L5 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )}
      </div>

      {/* Right column — Visual System */}
      <div className="flex-1 flex flex-col justify-center px-16 py-16">
        {/* Color palette */}
        <div className="mb-12">
          <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-5 font-medium">Color Palette</p>
          {palette.length > 0 ? (
            <div className="grid grid-cols-5 gap-3">
              {palette.map((c, i) => (
                <ColorSwatch
                  key={c.role || i}
                  hex={c.hex}
                  name={c.name}
                  role={c.role}
                  delay={i * 120}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i}>
                  <div className="h-20 skeleton-shimmer rounded-xl" />
                  <div className="h-2 w-12 skeleton-shimmer rounded mt-3" />
                  <div className="h-3 w-16 skeleton-shimmer rounded mt-1.5" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Typography */}
        <div className="mb-12">
          <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-5 font-medium">Typography</p>
          {typography?.heading?.family && typography?.body?.family ? (
            <div className="animate-fade-up" style={{ animationDelay: '600ms' }}>
              <FontPreview
                headingFamily={typography.heading.family}
                headingWeight={typography.heading.weight ?? '700'}
                bodyFamily={typography.body.family}
                bodyWeight={typography.body.weight ?? '400'}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-9 w-56 skeleton-shimmer rounded-lg" />
              <div className="h-5 w-72 skeleton-shimmer rounded" />
            </div>
          )}
        </div>

        {/* Mini mock UI card */}
        {palette.length >= 3 && partial.name && (
          <div
            className="rounded-xl overflow-hidden border border-white/[0.08] animate-fade-up shadow-2xl shadow-black/30"
            style={{ animationDelay: '800ms' }}
          >
            <div
              className="px-5 py-3.5 flex items-center justify-between"
              style={{ backgroundColor: palette[0]?.hex }}
            >
              <span
                className="text-sm font-bold"
                style={{
                  color: palette[2]?.hex,
                  fontFamily: typography?.heading?.family
                    ? `'${typography.heading.family}', sans-serif`
                    : 'inherit',
                }}
              >
                {partial.name}
              </span>
              <span
                className="text-xs px-3 py-1.5 rounded-lg font-medium"
                style={{ backgroundColor: palette[2]?.hex, color: palette[0]?.hex }}
              >
                Log in
              </span>
            </div>
            <div
              className="px-5 py-5"
              style={{ backgroundColor: palette[4]?.hex || '#fff' }}
            >
              <div
                className="h-2.5 w-28 rounded-full mb-2.5"
                style={{ backgroundColor: palette[3]?.hex }}
              />
              <div
                className="h-2.5 w-36 rounded-full"
                style={{ backgroundColor: palette[3]?.hex, opacity: 0.4 }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
