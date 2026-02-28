'use client'

import { useState } from 'react'

interface Props {
  hex: string
  name: string
  role: string
  delay?: number
}

export default function ColorSwatch({ hex, name, role, delay = 0 }: Props) {
  const [copied, setCopied] = useState(false)

  const copyHex = async () => {
    try {
      await navigator.clipboard.writeText(hex)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard not available
    }
  }

  return (
    <div
      className="animate-swatch-in opacity-0 group cursor-pointer"
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'forwards' }}
      onClick={copyHex}
    >
      <div
        className="h-20 w-full rounded-xl mb-2.5 transition-all duration-200 group-hover:scale-[1.02] group-hover:shadow-lg relative overflow-hidden"
        style={{
          backgroundColor: hex,
          boxShadow: `0 4px 20px ${hex}25`,
        }}
      >
        {/* Copy feedback overlay */}
        {copied && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40 animate-fade-in rounded-xl">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8L6.5 11.5L13 4.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        )}
      </div>
      <p className="text-[10px] text-white/30 uppercase tracking-[0.15em]">{role}</p>
      <p className="text-sm font-medium text-white/80">{name}</p>
      <p className="text-[11px] text-white/30 font-mono">{hex}</p>
    </div>
  )
}
