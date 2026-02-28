'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useWizard } from '@/lib/WizardContext'
import { Step, BrandOutput } from '@/lib/types'
import { consumeSSEStream, consumeLogoStream } from '@/lib/streaming'
import EditableField from '@/components/ui/EditableField'
import EditableColorSwatch from '@/components/ui/EditableColorSwatch'

export default function StepStudio() {
  const { state, dispatch } = useWizard()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const hasStarted = useRef(false)
  const logoUrlRef = useRef<string | null>(state.logoUrl)

  // Generation state
  const [htmlCode, setHtmlCode] = useState('')
  const [mockupDone, setMockupDone] = useState(false)
  const [logoDone, setLogoDone] = useState(false)

  // Remix state
  const [brandPrompt, setBrandPrompt] = useState('')
  const [mockupPrompt, setMockupPrompt] = useState('')
  const [logoPrompt, setLogoPrompt] = useState('')
  const [isRemixingBrand, setIsRemixingBrand] = useState(false)
  const [isRemixingMockup, setIsRemixingMockup] = useState(false)
  const [isRegeneratingLogo, setIsRegeneratingLogo] = useState(false)

  // Keep logoUrl ref in sync with state so stream callbacks always have the latest value
  useEffect(() => { logoUrlRef.current = state.logoUrl }, [state.logoUrl])

  // On mount: generate mockup + logo (absorbed from StepMockup)
  useEffect(() => {
    if (hasStarted.current || !state.brandOutput) return
    hasStarted.current = true

    // Initialize the editable logo prompt from brand output
    if (state.brandOutput.logoPrompt) {
      setLogoPrompt(state.brandOutput.logoPrompt)
    }

    startMockupStream(state.brandOutput)
    // Stagger logo generation to avoid overwhelming the dev server
    setTimeout(() => startLogoStream(), 500)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const startMockupStream = (brand: BrandOutput, logoUrl?: string | null) => {
    let accumulated = ''

    consumeSSEStream(
      '/api/mockup',
      { brandOutput: brand, ...(logoUrl ? { logoUrl } : {}) },
      (chunk) => {
        accumulated += chunk
        setHtmlCode(accumulated)
        if (iframeRef.current) {
          iframeRef.current.srcdoc = accumulated
        }
      },
      () => {
        setMockupDone(true)
        // If logo is already generated, inject it into the finished mockup
        const currentLogo = logoUrlRef.current
        if (currentLogo && !accumulated.includes(currentLogo)) {
          accumulated = injectLogoIntoMockup(accumulated, currentLogo, brand.name)
          setHtmlCode(accumulated)
          if (iframeRef.current) iframeRef.current.srcdoc = accumulated
        }
        dispatch({ type: 'SET_MOCKUP_HTML', payload: accumulated })
      },
      (msg) => {
        dispatch({ type: 'SET_ERROR', payload: `Mockup: ${msg}` })
        setMockupDone(true)
      }
    )
  }

  // Inject a logo <img> into the mockup HTML's <nav> element
  const injectLogoIntoMockup = useCallback((html: string, logoUrl: string, brandName: string) => {
    // Find the <nav tag and inject the logo as the first child
    const navMatch = html.match(/<nav([^>]*)>([\s\S]*?)(<\/nav>)/i)
    if (!navMatch) return html

    const logoImg = `<img src="${logoUrl}" alt="${brandName} logo" class="h-8 w-auto" />`

    // Check if the logo is already in the nav
    if (html.includes(logoUrl)) return html

    // Insert logo after the opening <nav...> tag
    return html.replace(
      /<nav([^>]*)>/i,
      `<nav$1>${logoImg}`
    )
  }, [])

  const startLogoStream = (promptOverride?: string) => {
    const prompt = promptOverride ?? state.brandOutput?.logoPrompt
    if (!state.brandOutput || !prompt) {
      setLogoDone(true)
      return
    }

    dispatch({ type: 'APPEND_LOGO_STATUS', payload: 'Starting logo generation...' })

    consumeLogoStream(
      {
        logoPrompt: prompt,
        brandName: state.brandOutput.name,
        palette: state.brandOutput.palette,
      },
      (msg) => dispatch({ type: 'APPEND_LOGO_STATUS', payload: msg }),
      (logoUrl) => {
        dispatch({ type: 'SET_LOGO_URL', payload: logoUrl })
        setLogoDone(true)
        setIsRegeneratingLogo(false)

        // Inject logo into existing mockup HTML if mockup is already done
        setHtmlCode(prev => {
          if (!prev || !state.brandOutput) return prev
          const patched = injectLogoIntoMockup(prev, logoUrl, state.brandOutput.name)
          dispatch({ type: 'SET_MOCKUP_HTML', payload: patched })
          if (iframeRef.current) iframeRef.current.srcdoc = patched
          return patched
        })
      },
      (msg) => {
        dispatch({ type: 'APPEND_LOGO_STATUS', payload: `Error: ${msg}` })
        setLogoDone(true)
        setIsRegeneratingLogo(false)
      }
    )
  }

  // Check if logo-affecting brand fields changed between two brand states
  const logoNeedsUpdate = (oldBrand: BrandOutput, newBrand: BrandOutput): boolean => {
    if (oldBrand.name !== newBrand.name) return true
    if (oldBrand.logoPrompt !== newBrand.logoPrompt) return true
    for (let i = 0; i < oldBrand.palette.length; i++) {
      if (oldBrand.palette[i]?.hex !== newBrand.palette[i]?.hex) return true
    }
    return false
  }

  // Trigger logo regeneration from a brand object (uses its logoPrompt + palette + name)
  const triggerLogoRegeneration = (brand: BrandOutput) => {
    if (!brand.logoPrompt || isRegeneratingLogo) return
    setIsRegeneratingLogo(true)
    setLogoDone(false)
    dispatch({ type: 'SET_LOGO_URL', payload: '' })
    setLogoPrompt(brand.logoPrompt)
    startLogoStream(brand.logoPrompt)
  }

  // Regenerate logo with edited prompt (manual button click)
  const handleLogoRegenerate = () => {
    if (!logoPrompt.trim() || !state.brandOutput || isRegeneratingLogo) return
    setIsRegeneratingLogo(true)
    setLogoDone(false)
    dispatch({ type: 'SET_LOGO_URL', payload: '' })

    // Update the brand output with the new logo prompt
    const newBrand = { ...state.brandOutput, logoPrompt: logoPrompt.trim() }
    dispatch({ type: 'SET_BRAND_OUTPUT', payload: newBrand })

    startLogoStream(logoPrompt.trim())
  }

  // Patch existing HTML by replacing brand tokens (colors, fonts, copy) — instant, no API call
  const patchMockupHtml = (oldBrand: BrandOutput, newBrand: BrandOutput, html: string): string | null => {
    // If name changed significantly, need full regeneration
    if (oldBrand.name !== newBrand.name) return null

    let patched = html

    // Replace palette hex values
    for (let i = 0; i < oldBrand.palette.length; i++) {
      const oldHex = oldBrand.palette[i]?.hex
      const newHex = newBrand.palette[i]?.hex
      if (oldHex && newHex && oldHex !== newHex) {
        patched = patched.replaceAll(oldHex, newHex)
      }
    }

    // Replace heading font (in Google Fonts link, Tailwind classes, and raw text)
    if (oldBrand.typography.heading.family !== newBrand.typography.heading.family) {
      const oldF = oldBrand.typography.heading.family
      const newF = newBrand.typography.heading.family
      patched = patched.replaceAll(oldF, newF)
      patched = patched.replaceAll(oldF.replace(/ /g, '+'), newF.replace(/ /g, '+'))
      patched = patched.replaceAll(oldF.replace(/ /g, '_'), newF.replace(/ /g, '_'))
    }

    // Replace body font
    if (oldBrand.typography.body.family !== newBrand.typography.body.family) {
      const oldF = oldBrand.typography.body.family
      const newF = newBrand.typography.body.family
      patched = patched.replaceAll(oldF, newF)
      patched = patched.replaceAll(oldF.replace(/ /g, '+'), newF.replace(/ /g, '+'))
      patched = patched.replaceAll(oldF.replace(/ /g, '_'), newF.replace(/ /g, '_'))
    }

    // Replace website copy
    if (oldBrand.websiteCopy.hero !== newBrand.websiteCopy.hero) {
      patched = patched.replaceAll(oldBrand.websiteCopy.hero, newBrand.websiteCopy.hero)
    }
    if (oldBrand.websiteCopy.sub !== newBrand.websiteCopy.sub) {
      patched = patched.replaceAll(oldBrand.websiteCopy.sub, newBrand.websiteCopy.sub)
    }
    if (oldBrand.websiteCopy.cta !== newBrand.websiteCopy.cta) {
      patched = patched.replaceAll(oldBrand.websiteCopy.cta, newBrand.websiteCopy.cta)
    }
    for (let i = 0; i < oldBrand.websiteCopy.features.length; i++) {
      const oldFeat = oldBrand.websiteCopy.features[i]
      const newFeat = newBrand.websiteCopy.features[i]
      if (oldFeat && newFeat && oldFeat !== newFeat) {
        patched = patched.replaceAll(oldFeat, newFeat)
      }
    }

    // Replace tagline
    if (oldBrand.tagline !== newBrand.tagline) {
      patched = patched.replaceAll(oldBrand.tagline, newBrand.tagline)
    }

    return patched
  }

  // Brand remix: update brand identity, then patch or regenerate mockup
  const handleBrandRemix = () => {
    if (!brandPrompt.trim() || !state.brandOutput || isRemixingBrand) return
    setIsRemixingBrand(true)

    const oldBrand = state.brandOutput
    let accumulated = ''

    consumeSSEStream(
      '/api/remix',
      { brandOutput: state.brandOutput, instruction: brandPrompt.trim() },
      (chunk) => { accumulated += chunk },
      (fullText) => {
        try {
          const cleaned = fullText.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
          const newBrand: BrandOutput = JSON.parse(cleaned)
          dispatch({ type: 'SET_BRAND_OUTPUT', payload: newBrand })
          setBrandPrompt('')
          setIsRemixingBrand(false)

          // Regenerate logo if brand details that affect it changed
          if (logoNeedsUpdate(oldBrand, newBrand)) {
            triggerLogoRegeneration(newBrand)
          } else if (newBrand.logoPrompt && newBrand.logoPrompt !== oldBrand.logoPrompt) {
            setLogoPrompt(newBrand.logoPrompt)
          }

          // Try instant patch first; fall back to full regeneration
          const patched = patchMockupHtml(oldBrand, newBrand, htmlCode)
          if (patched) {
            setHtmlCode(patched)
            if (iframeRef.current) iframeRef.current.srcdoc = patched
            dispatch({ type: 'SET_MOCKUP_HTML', payload: patched })
          } else {
            triggerMockupRegeneration(newBrand)
          }
        } catch {
          dispatch({ type: 'SET_ERROR', payload: 'Failed to parse remixed brand' })
          setIsRemixingBrand(false)
        }
      },
      (msg) => {
        dispatch({ type: 'SET_ERROR', payload: msg })
        setIsRemixingBrand(false)
      }
    )
  }

  // Mockup remix: regenerate with additional instructions
  const handleMockupRemix = () => {
    if (!mockupPrompt.trim() || !state.brandOutput || isRemixingMockup) return
    const brandName = state.brandOutput.name
    setIsRemixingMockup(true)
    dispatch({ type: 'RESET_MOCKUP_HTML' })
    setHtmlCode('')

    let accumulated = ''

    consumeSSEStream(
      '/api/mockup',
      { brandOutput: state.brandOutput, instructions: mockupPrompt.trim(), ...(state.logoUrl ? { logoUrl: state.logoUrl } : {}) },
      (chunk) => {
        accumulated += chunk
        setHtmlCode(accumulated)
        if (iframeRef.current) {
          iframeRef.current.srcdoc = accumulated
        }
      },
      () => {
        const currentLogo = logoUrlRef.current
        if (currentLogo && !accumulated.includes(currentLogo)) {
          accumulated = injectLogoIntoMockup(accumulated, currentLogo, brandName)
          setHtmlCode(accumulated)
          if (iframeRef.current) iframeRef.current.srcdoc = accumulated
        }
        dispatch({ type: 'SET_MOCKUP_HTML', payload: accumulated })
        setMockupPrompt('')
        setIsRemixingMockup(false)
      },
      (msg) => {
        dispatch({ type: 'SET_ERROR', payload: `Mockup remix: ${msg}` })
        setIsRemixingMockup(false)
      }
    )
  }

  // Auto-regenerate mockup after brand remix
  const triggerMockupRegeneration = (newBrand: BrandOutput, overrideLogoUrl?: string | null) => {
    setIsRemixingMockup(true)
    dispatch({ type: 'RESET_MOCKUP_HTML' })
    setHtmlCode('')

    const currentLogoUrl = overrideLogoUrl ?? state.logoUrl
    let accumulated = ''

    consumeSSEStream(
      '/api/mockup',
      { brandOutput: newBrand, ...(currentLogoUrl ? { logoUrl: currentLogoUrl } : {}) },
      (chunk) => {
        accumulated += chunk
        setHtmlCode(accumulated)
        if (iframeRef.current) {
          iframeRef.current.srcdoc = accumulated
        }
      },
      () => {
        const latestLogo = logoUrlRef.current
        if (latestLogo && !accumulated.includes(latestLogo)) {
          accumulated = injectLogoIntoMockup(accumulated, latestLogo, newBrand.name)
          setHtmlCode(accumulated)
          if (iframeRef.current) iframeRef.current.srcdoc = accumulated
        }
        dispatch({ type: 'SET_MOCKUP_HTML', payload: accumulated })
        setIsRemixingMockup(false)
      },
      (msg) => {
        dispatch({ type: 'SET_ERROR', payload: `Mockup regen: ${msg}` })
        setIsRemixingMockup(false)
      }
    )
  }

  // ── Resizable split pane ────────────────────────────────────────
  const [leftWidth, setLeftWidth] = useState(380)
  const isDragging = useRef(false)
  const splitContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isDragging.current || !splitContainerRef.current) return
      const rect = splitContainerRef.current.getBoundingClientRect()
      const newWidth = Math.min(Math.max(e.clientX - rect.left, 260), rect.width - 300)
      setLeftWidth(newWidth)
    }
    const onMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
    }
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    return () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  const startDragging = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    isDragging.current = true
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }, [])

  // ── Inline editing ──────────────────────────────────────────────
  const iframePatchRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const nameDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const logoRegenDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isEditingDisabled = isRemixingBrand || isRemixingMockup || !mockupDone

  // Centralized handler for any inline brand field edit
  const handleBrandEdit = useCallback((updater: (prev: BrandOutput) => BrandOutput) => {
    if (!state.brandOutput) return

    const oldBrand = state.brandOutput
    const newBrand = updater(oldBrand)

    dispatch({ type: 'SET_BRAND_OUTPUT', payload: newBrand })

    const patched = patchMockupHtml(oldBrand, newBrand, htmlCode)
    if (patched) {
      setHtmlCode(patched)
      dispatch({ type: 'SET_MOCKUP_HTML', payload: patched })
      // Debounce iframe srcdoc updates for rapid changes (e.g. color picker drag)
      if (iframePatchRef.current) clearTimeout(iframePatchRef.current)
      iframePatchRef.current = setTimeout(() => {
        if (iframeRef.current) iframeRef.current.srcdoc = patched
      }, 80)
    }

    // Debounce logo regeneration for color changes (long delay since logo gen is ~10s)
    if (logoNeedsUpdate(oldBrand, newBrand)) {
      if (logoRegenDebounceRef.current) clearTimeout(logoRegenDebounceRef.current)
      logoRegenDebounceRef.current = setTimeout(() => {
        triggerLogoRegeneration(newBrand)
      }, 2000)
    }
  }, [state.brandOutput, htmlCode, dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  // Name edits need debounced regen since patchMockupHtml returns null for name changes
  const handleNameEdit = useCallback((newName: string) => {
    if (!state.brandOutput) return

    const newBrand = { ...state.brandOutput, name: newName }
    dispatch({ type: 'SET_BRAND_OUTPUT', payload: newBrand })

    if (nameDebounceRef.current) clearTimeout(nameDebounceRef.current)
    nameDebounceRef.current = setTimeout(() => {
      triggerMockupRegeneration(newBrand)
    }, 1000)

    // Name is the wordmark — regenerate logo too
    if (logoRegenDebounceRef.current) clearTimeout(logoRegenDebounceRef.current)
    logoRegenDebounceRef.current = setTimeout(() => {
      triggerLogoRegeneration(newBrand)
    }, 2000)
  }, [state.brandOutput, dispatch]) // eslint-disable-line react-hooks/exhaustive-deps

  // Dynamic font loading for the left panel
  const brand = state.brandOutput
  useEffect(() => {
    if (!brand?.typography) return
    const { heading, body } = brand.typography
    if (!heading.family || !body.family) return

    const families = [
      `${heading.family.replace(/ /g, '+')}:wght@${heading.weight}`,
      `${body.family.replace(/ /g, '+')}:wght@${body.weight}`,
    ].join('&family=')

    const id = 'studio-fonts'
    let link = document.getElementById(id) as HTMLLinkElement | null
    if (!link) {
      link = document.createElement('link')
      link.id = id
      link.rel = 'stylesheet'
      document.head.appendChild(link)
    }
    link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`
  }, [brand?.typography?.heading?.family, brand?.typography?.heading?.weight,
      brand?.typography?.body?.family, brand?.typography?.body?.weight])

  const bothDone = mockupDone && logoDone
  const isAnyRemixing = isRemixingBrand || isRemixingMockup

  return (
    <div className="flex flex-col h-[calc(100vh-65px)]">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-white/25 uppercase tracking-[0.2em] font-medium">Studio</span>
          {(!mockupDone || isAnyRemixing) && (
            <span className="flex items-center gap-1.5 text-xs text-[#D97706]">
              <span className="animate-pulse-dot">●</span>
              {isRemixingBrand ? 'Remixing brand...' : isRemixingMockup ? 'Updating mockup...' : 'Generating...'}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {(bothDone || (mockupDone && logoDone)) && !isAnyRemixing && (
            <button
              onClick={() => dispatch({ type: 'SET_STEP', payload: Step.BrandKit })}
              className="px-4 py-1.5 text-xs font-semibold bg-[#D97706] text-black rounded-lg hover:bg-[#E5880F] transition-colors"
            >
              Export Brand Kit →
            </button>
          )}
        </div>
      </div>

      {/* Main split pane */}
      <div ref={splitContainerRef} className="flex-1 flex min-h-0">
        {/* Left panel — Brand identity summary */}
        <div className="flex flex-col shrink-0" style={{ width: leftWidth }}>
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            {brand ? (
              <>
                {/* Name */}
                <EditableField
                  value={brand.name}
                  onChange={handleNameEdit}
                  className="text-3xl font-extrabold text-white leading-tight"
                  style={{
                    fontFamily: brand.typography?.heading?.family
                      ? `'${brand.typography.heading.family}', sans-serif`
                      : 'inherit',
                  }}
                  disabled={isEditingDisabled}
                />

                {/* Tagline */}
                <EditableField
                  value={brand.tagline}
                  onChange={(v) => handleBrandEdit((prev) => ({ ...prev, tagline: v }))}
                  className="text-sm text-white/50"
                  disabled={isEditingDisabled}
                />

                {/* Voice */}
                <div>
                  <p className="text-[11px] text-[#D97706]/70 uppercase tracking-[0.15em] mb-2">Voice</p>
                  <EditableField
                    value={brand.voice}
                    onChange={(v) => handleBrandEdit((prev) => ({ ...prev, voice: v }))}
                    multiline
                    className="text-xs text-white/40 leading-relaxed"
                    disabled={isEditingDisabled}
                  />
                </div>

                {/* Colors */}
                <div>
                  <p className="text-[11px] text-white/25 uppercase tracking-[0.15em] mb-3">Colors</p>
                  <div className="flex gap-2">
                    {brand.palette.map((c, i) => (
                      <EditableColorSwatch
                        key={c.role}
                        hex={c.hex}
                        role={c.role}
                        disabled={isEditingDisabled}
                        onColorChange={(newHex) =>
                          handleBrandEdit((prev) => ({
                            ...prev,
                            palette: prev.palette.map((p, j) =>
                              j === i ? { ...p, hex: newHex } : p
                            ),
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>

                {/* Typography */}
                <div>
                  <p className="text-[11px] text-white/25 uppercase tracking-[0.15em] mb-3">Typography</p>
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <EditableField
                        value={brand.typography.heading.family}
                        onChange={(v) =>
                          handleBrandEdit((prev) => ({
                            ...prev,
                            typography: {
                              ...prev.typography,
                              heading: { ...prev.typography.heading, family: v },
                            },
                          }))
                        }
                        className="text-base text-white/70 font-semibold flex-1"
                        style={{ fontFamily: `'${brand.typography.heading.family}', sans-serif` }}
                        placeholder="Heading font..."
                        disabled={isEditingDisabled}
                      />
                      <span className="text-[10px] text-white/20 shrink-0">{brand.typography.heading.weight}</span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <EditableField
                        value={brand.typography.body.family}
                        onChange={(v) =>
                          handleBrandEdit((prev) => ({
                            ...prev,
                            typography: {
                              ...prev.typography,
                              body: { ...prev.typography.body, family: v },
                            },
                          }))
                        }
                        className="text-sm text-white/40 flex-1"
                        style={{ fontFamily: `'${brand.typography.body.family}', sans-serif` }}
                        placeholder="Body font..."
                        disabled={isEditingDisabled}
                      />
                      <span className="text-[10px] text-white/20 shrink-0">{brand.typography.body.weight}</span>
                    </div>
                  </div>
                </div>

                {/* Website copy */}
                <div>
                  <p className="text-[11px] text-white/25 uppercase tracking-[0.15em] mb-3">Copy</p>
                  <EditableField
                    value={brand.websiteCopy.hero}
                    onChange={(v) =>
                      handleBrandEdit((prev) => ({
                        ...prev,
                        websiteCopy: { ...prev.websiteCopy, hero: v },
                      }))
                    }
                    className="text-xs text-white/50 font-medium mb-1"
                    disabled={isEditingDisabled}
                  />
                  <EditableField
                    value={brand.websiteCopy.sub}
                    onChange={(v) =>
                      handleBrandEdit((prev) => ({
                        ...prev,
                        websiteCopy: { ...prev.websiteCopy, sub: v },
                      }))
                    }
                    multiline
                    className="text-[11px] text-white/30"
                    disabled={isEditingDisabled}
                  />
                  <div className="mt-2">
                    <EditableField
                      value={brand.websiteCopy.cta}
                      onChange={(v) =>
                        handleBrandEdit((prev) => ({
                          ...prev,
                          websiteCopy: { ...prev.websiteCopy, cta: v },
                        }))
                      }
                      className="text-[10px] text-[#D97706]/60 font-medium"
                      placeholder="CTA text..."
                      disabled={isEditingDisabled}
                    />
                  </div>
                </div>

                {/* Logo */}
                <div>
                  <p className="text-[11px] text-white/25 uppercase tracking-[0.15em] mb-3">Logo</p>
                  {state.logoUrl && (
                    <div className="w-20 h-20 rounded-lg overflow-hidden border border-white/10 bg-white mb-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={state.logoUrl} alt="Logo" className="w-full h-full object-contain p-1.5" />
                    </div>
                  )}
                  {!state.logoUrl && !logoDone && (
                    <div className="w-20 h-20 rounded-lg border border-white/10 bg-white/[0.03] mb-3 flex items-center justify-center">
                      <span className="animate-pulse-dot text-[#D97706] text-xs">●</span>
                    </div>
                  )}
                  <textarea
                    value={logoPrompt}
                    onChange={(e) => setLogoPrompt(e.target.value)}
                    placeholder="Describe the logo you want..."
                    rows={3}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-lg px-3 py-2 text-[11px] text-white/50 placeholder-white/20 focus:outline-none focus:border-white/20 transition-all resize-none leading-relaxed"
                  />
                  <button
                    onClick={handleLogoRegenerate}
                    disabled={isRegeneratingLogo || !logoPrompt.trim()}
                    className="mt-2 px-3 py-1.5 text-[10px] font-medium bg-white/[0.06] border border-white/10 rounded-lg text-white/50 hover:text-white/70 hover:border-white/20 transition-all disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1.5"
                  >
                    {isRegeneratingLogo ? (
                      <>
                        <span className="animate-pulse-dot text-[#D97706]">●</span>
                        Generating...
                      </>
                    ) : (
                      'Regenerate Logo'
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-white/20 text-sm">No brand data</p>
              </div>
            )}
          </div>

          {/* Brand remix prompt — pinned to bottom */}
          <div className="px-5 py-4 border-t border-white/[0.06]">
            <p className="text-[10px] text-white/20 uppercase tracking-[0.15em] mb-2">Remix Brand</p>
            <div className="relative">
              <input
                type="text"
                value={brandPrompt}
                onChange={(e) => setBrandPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleBrandRemix()}
                placeholder="e.g. make the colors more earthy..."
                disabled={isRemixingBrand}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/20 transition-all pr-10 disabled:opacity-50"
              />
              {isRemixingBrand && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <span className="animate-pulse-dot text-[#D97706] text-xs">●</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Drag handle */}
        <div
          onMouseDown={startDragging}
          className="w-1.5 shrink-0 cursor-col-resize group flex items-center justify-center hover:bg-[#D97706]/10 active:bg-[#D97706]/20 transition-colors relative"
        >
          <div className="w-px h-full bg-white/[0.06] group-hover:bg-[#D97706]/40 group-active:bg-[#D97706]/60 transition-colors" />
        </div>

        {/* Right panel — Mockup + Logo */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0">
          {/* Browser chrome bar */}
          <div className="flex items-center gap-2.5 px-4 py-2.5 bg-[#141414] border-b border-white/[0.06]">
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
              <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
              <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
            </div>
            <div className="flex-1 flex justify-center">
              <div className="bg-white/[0.06] rounded-md px-4 py-1 text-[11px] text-white/30 font-mono">
                {brand?.name ? `${brand.name.toLowerCase().replace(/\s+/g, '')}.com` : '...'}
              </div>
            </div>
          </div>

          {/* iframe — mockup preview */}
          <div className="flex-1 bg-white relative">
            <iframe
              ref={iframeRef}
              className="w-full h-full border-0"
              sandbox="allow-scripts allow-same-origin"
            />

            {/* Logo overlay */}
            {state.logoUrl && (
              <div className="absolute bottom-4 right-4 w-16 h-16 rounded-lg overflow-hidden border border-black/10 shadow-lg bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={state.logoUrl} alt="Logo" className="w-full h-full object-contain p-1" />
              </div>
            )}

            {/* Loading overlay when mockup is empty */}
            {!htmlCode && !mockupDone && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-50">
                <div className="text-center">
                  <span className="animate-pulse-dot text-[#D97706] text-lg">●</span>
                  <p className="text-sm text-gray-400 mt-2">Building your website...</p>
                </div>
              </div>
            )}
          </div>

          {/* Mockup remix prompt — pinned to bottom */}
          <div className="px-5 py-4 border-t border-white/[0.06]">
            <p className="text-[10px] text-white/20 uppercase tracking-[0.15em] mb-2">Edit Mockup</p>
            <div className="relative">
              <input
                type="text"
                value={mockupPrompt}
                onChange={(e) => setMockupPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleMockupRemix()}
                placeholder="e.g. add a testimonials section..."
                disabled={isRemixingMockup}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-white/20 focus:outline-none focus:border-white/20 transition-all pr-10 disabled:opacity-50"
              />
              {isRemixingMockup && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <span className="animate-pulse-dot text-[#D97706] text-xs">●</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Logo status bar */}
      {state.logoStatus.length > 0 && !logoDone && (
        <div className="px-6 py-2 border-t border-white/[0.06] flex items-center gap-3">
          <span className="animate-pulse-dot text-[#D97706] text-xs">●</span>
          <span className="text-xs text-white/40">
            Logo: {state.logoStatus[state.logoStatus.length - 1]}
          </span>
        </div>
      )}
    </div>
  )
}
