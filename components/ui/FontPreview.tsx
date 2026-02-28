'use client'

import { useEffect } from 'react'

interface Props {
  headingFamily: string
  headingWeight: string
  bodyFamily: string
  bodyWeight: string
}

export default function FontPreview({ headingFamily, headingWeight, bodyFamily, bodyWeight }: Props) {
  useEffect(() => {
    if (!headingFamily || !bodyFamily) return

    const families = [
      `${headingFamily.replace(/ /g, '+')}:wght@${headingWeight}`,
      `${bodyFamily.replace(/ /g, '+')}:wght@${bodyWeight}`,
    ].join('&family=')

    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${families}&display=swap`
    document.head.appendChild(link)

    return () => {
      document.head.removeChild(link)
    }
  }, [headingFamily, headingWeight, bodyFamily, bodyWeight])

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] text-white/25 uppercase tracking-[0.15em] mb-2 font-mono">
          {headingFamily} &middot; {headingWeight}
        </p>
        <p
          className="text-3xl text-white/90"
          style={{ fontFamily: `'${headingFamily}', sans-serif`, fontWeight: Number(headingWeight) }}
        >
          The quick brown fox
        </p>
      </div>
      <div className="h-px bg-white/[0.04]" />
      <div>
        <p className="text-[10px] text-white/25 uppercase tracking-[0.15em] mb-2 font-mono">
          {bodyFamily} &middot; {bodyWeight}
        </p>
        <p
          className="text-base text-white/60 leading-relaxed"
          style={{ fontFamily: `'${bodyFamily}', sans-serif`, fontWeight: Number(bodyWeight) }}
        >
          The quick brown fox jumps over the lazy dog. Every great brand tells a story worth remembering.
        </p>
      </div>
    </div>
  )
}
