'use client'

import { useEffect, useRef } from 'react'

interface Props {
  code: string
  language?: string
}

export default function StreamingCode({ code }: Props) {
  const preRef = useRef<HTMLPreElement>(null)

  // Auto-scroll to bottom as code streams in
  useEffect(() => {
    if (preRef.current) {
      preRef.current.scrollTop = preRef.current.scrollHeight
    }
  }, [code])

  return (
    <div className="h-full bg-[#0C0C0C] overflow-hidden flex flex-col">
      {/* Terminal header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06] bg-[#111111]">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/80" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#28CA41]/80" />
        </div>
        <div className="flex items-center gap-2 ml-3">
          <div className="px-2.5 py-1 rounded-md bg-white/[0.04] border-b-2 border-amber-500/30">
            <span className="text-[11px] text-white/40 font-mono">index.html</span>
          </div>
        </div>
        {code && (
          <span className="ml-auto text-[10px] text-white/15 font-mono tabular-nums">
            {code.split('\n').length} lines
          </span>
        )}
      </div>
      <pre
        ref={preRef}
        className="flex-1 overflow-auto p-4 text-[12px] text-[#8B949E] font-mono leading-[1.7] whitespace-pre-wrap break-words selection:bg-amber-500/20"
      >
        {code ? (
          <>
            {code}
            <span className="inline-block w-[6px] h-[14px] bg-amber-500/50 animate-cursor-blink ml-0.5 align-text-bottom" />
          </>
        ) : (
          <span className="text-white/15 flex items-center gap-2">
            <div className="flex gap-0.5">
              <div className="w-1 h-1 rounded-full bg-white/20 animate-pulse-dot" />
              <div className="w-1 h-1 rounded-full bg-white/20 animate-pulse-dot" style={{ animationDelay: '200ms' }} />
              <div className="w-1 h-1 rounded-full bg-white/20 animate-pulse-dot" style={{ animationDelay: '400ms' }} />
            </div>
            Generating HTML...
          </span>
        )}
      </pre>
    </div>
  )
}
