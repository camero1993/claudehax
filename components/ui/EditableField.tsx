'use client'

import { useRef, useEffect } from 'react'

interface Props {
  value: string
  onChange: (newValue: string) => void
  multiline?: boolean
  className?: string
  style?: React.CSSProperties
  placeholder?: string
  disabled?: boolean
}

export default function EditableField({
  value,
  onChange,
  multiline = false,
  className = '',
  style,
  placeholder,
  disabled = false,
}: Props) {
  const ref = useRef<HTMLInputElement | HTMLTextAreaElement>(null)

  // Auto-resize textarea to fit content
  useEffect(() => {
    if (multiline && ref.current) {
      const el = ref.current as HTMLTextAreaElement
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 'px'
    }
  }, [value, multiline])

  const sharedClasses = [
    'bg-transparent border border-transparent rounded-md px-1.5 py-0.5 -mx-1.5 -my-0.5',
    'hover:border-white/10 hover:bg-white/[0.02]',
    'focus:border-[#D97706]/40 focus:bg-white/[0.03] focus:outline-none focus:shadow-[0_0_0_2px_rgba(217,119,6,0.1)]',
    'transition-all duration-150',
    'w-full',
    disabled ? 'pointer-events-none' : '',
    className,
  ].join(' ')

  if (multiline) {
    return (
      <textarea
        ref={ref as React.RefObject<HTMLTextAreaElement>}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${sharedClasses} resize-none overflow-hidden`}
        style={style}
        placeholder={placeholder}
        rows={1}
        disabled={disabled}
      />
    )
  }

  return (
    <input
      ref={ref as React.RefObject<HTMLInputElement>}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={sharedClasses}
      style={style}
      placeholder={placeholder}
      disabled={disabled}
    />
  )
}
