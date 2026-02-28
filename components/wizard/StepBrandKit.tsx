'use client'

import { useRef, useCallback } from 'react'
import { useWizard } from '@/lib/WizardContext'
import ColorSwatch from '@/components/ui/ColorSwatch'
import FontPreview from '@/components/ui/FontPreview'

export default function StepBrandKit() {
  const { state } = useWizard()
  const kitRef = useRef<HTMLDivElement>(null)
  const { brandOutput, mockupHtml, logoUrl } = state

  const handleDownload = useCallback(async () => {
    if (!kitRef.current) return
    try {
      const html2canvas = (await import('html2canvas')).default
      const canvas = await html2canvas(kitRef.current, {
        backgroundColor: '#080808',
        scale: 2,
        useCORS: true,
      })
      const link = document.createElement('a')
      link.download = `${brandOutput?.name ?? 'brand'}-kit.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
    } catch {
      alert('Download failed — try a screenshot instead')
    }
  }, [brandOutput?.name])

  if (!brandOutput) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-65px)]">
        <p className="text-white/30 text-sm">No brand data yet</p>
      </div>
    )
  }

  const { name, tagline, voice, palette, typography } = brandOutput
  const primaryColor = palette[0]?.hex ?? '#D97706'
  const secondaryColor = palette[1]?.hex ?? '#F59E0B'

  return (
    <div className="min-h-[calc(100vh-65px)]">
      {/* Download bar */}
      <div className="flex items-center justify-between px-8 py-4 border-b border-white/[0.06] bg-[#080808]/80 backdrop-blur-sm">
        <span className="text-[11px] text-white/25 uppercase tracking-[0.2em] font-medium">Brand Kit</span>
        <button onClick={handleDownload} className="btn-primary !px-5 !py-2 !text-xs !rounded-lg">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="inline mr-2 -mt-px">
            <path d="M7 1V9M7 9L4 6M7 9L10 6M2 12H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Download as PNG
        </button>
      </div>

      {/* Kit content */}
      <div ref={kitRef} className="max-w-5xl mx-auto px-8 py-16 space-y-0">
        {/* Hero — staggered reveal */}
        <div className="text-center pb-16 animate-slide-up">
          <h1
            className="text-8xl font-extrabold mb-5 leading-[1.05]"
            style={{
              fontFamily: `'${typography.heading.family}', sans-serif`,
              background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            {name}
          </h1>
          <p
            className="text-2xl text-white/40"
            style={{ fontFamily: `'${typography.body.family}', sans-serif` }}
          >
            {tagline}
          </p>
        </div>

        {/* Gradient divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        {/* Two columns: Colors + Typography */}
        <div className="grid grid-cols-2 gap-16 py-16 animate-slide-up" style={{ animationDelay: '150ms' }}>
          {/* Colors */}
          <div>
            <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-6 font-medium">Colors</p>
            <div className="grid grid-cols-5 gap-3">
              {palette.map((c, i) => (
                <ColorSwatch
                  key={c.role}
                  hex={c.hex}
                  name={c.name}
                  role={c.role}
                  delay={i * 100}
                />
              ))}
            </div>
          </div>

          {/* Typography */}
          <div>
            <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-6 font-medium">Typography</p>
            <FontPreview
              headingFamily={typography.heading.family}
              headingWeight={typography.heading.weight}
              bodyFamily={typography.body.family}
              bodyWeight={typography.body.weight}
            />
          </div>
        </div>

        {/* Gradient divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        {/* Logo + Website mockup row */}
        <div className="grid grid-cols-2 gap-16 py-16 animate-slide-up" style={{ animationDelay: '300ms' }}>
          {/* Logo */}
          <div>
            <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-6 font-medium">Logo</p>
            {logoUrl ? (
              <div className="glass rounded-xl overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoUrl}
                  alt={`${name} logo`}
                  className="w-full h-auto max-h-64 object-contain p-6"
                />
              </div>
            ) : (
              <div className="glass rounded-xl h-48 flex items-center justify-center">
                <p className="text-white/20 text-sm max-w-[280px] text-center">
                  {state.logoStatus.length > 0
                    ? (state.logoStatus[state.logoStatus.length - 1]?.startsWith('Error')
                      ? 'Logo generation failed'
                      : state.logoStatus[state.logoStatus.length - 1])
                    : 'No logo generated'
                  }
                </p>
              </div>
            )}
          </div>

          {/* Website mockup */}
          <div>
            <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-6 font-medium">Website</p>
            {mockupHtml ? (
              <div className="rounded-xl overflow-hidden border border-white/[0.08] shadow-2xl shadow-black/20">
                {/* Mini browser chrome */}
                <div className="flex items-center gap-1.5 px-3 py-2 bg-[#141414] border-b border-white/[0.06]">
                  <div className="w-2 h-2 rounded-full bg-[#FF5F57]/60" />
                  <div className="w-2 h-2 rounded-full bg-[#FFBD2E]/60" />
                  <div className="w-2 h-2 rounded-full bg-[#28CA41]/60" />
                  <span className="ml-2 text-[9px] text-white/15 font-mono">{name.toLowerCase().replace(/\s+/g, '')}.com</span>
                </div>
                <div className="bg-white h-56 relative overflow-hidden">
                  <iframe
                    srcDoc={mockupHtml}
                    className="w-[200%] h-[200%] border-0 origin-top-left scale-50"
                    sandbox="allow-scripts allow-same-origin"
                    title="Website mockup"
                  />
                </div>
              </div>
            ) : (
              <div className="glass rounded-xl h-48 flex items-center justify-center">
                <p className="text-white/20 text-sm">No mockup generated</p>
              </div>
            )}
          </div>
        </div>

        {/* Gradient divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        {/* Brand voice */}
        <div className="py-16 animate-slide-up" style={{ animationDelay: '450ms' }}>
          <p className="text-[11px] text-white/25 uppercase tracking-[0.2em] mb-5 font-medium">Brand Voice</p>
          <p className="text-lg text-white/50 leading-relaxed max-w-2xl">
            {voice}
          </p>
        </div>

        {/* Footer */}
        <div className="text-center pt-8 pb-4">
          <div className="h-px bg-gradient-to-r from-transparent via-white/[0.06] to-transparent mb-8" />
          <p className="text-[11px] text-white/15 tracking-wide">
            Built with <span className="text-gradient">Claude</span>
          </p>
        </div>
      </div>
    </div>
  )
}
