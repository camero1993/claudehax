'use client'

import { useRef } from 'react'

interface Props {
  hex: string
  role: string
  onColorChange: (newHex: string) => void
  disabled?: boolean
}

export default function EditableColorSwatch({ hex, role, onColorChange, disabled = false }: Props) {
  const pickerRef = useRef<HTMLInputElement>(null)

  return (
    <div className="flex-1 group">
      <div
        className={`h-12 rounded-lg transition-all duration-200 group-hover:scale-105 relative ${disabled ? '' : 'cursor-pointer'}`}
        style={{ backgroundColor: hex }}
        onClick={() => !disabled && pickerRef.current?.click()}
      >
        {/* Edit overlay on hover */}
        {!disabled && (
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 rounded-lg">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path
                d="M10.5 1.5L12.5 3.5L4.5 11.5H2.5V9.5L10.5 1.5Z"
                stroke="white"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
      <p className="text-[9px] text-white/25 mt-1.5 font-mono text-center">{hex}</p>
      {/* Hidden native color picker */}
      <input
        ref={pickerRef}
        type="color"
        value={hex.toLowerCase()}
        onChange={(e) => onColorChange(e.target.value.toUpperCase())}
        className="sr-only"
        tabIndex={-1}
        disabled={disabled}
      />
    </div>
  )
}
