'use client'

// Named brand suggestion chip — can be in suggestion or selected (pill) state

interface Props {
  label: string
  selected?: boolean
  onToggle: (label: string) => void
}

export default function BrandChip({ label, selected = false, onToggle }: Props) {
  return (
    <button
      onClick={() => onToggle(label)}
      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-150 ${
        selected
          ? 'bg-[#D97706] text-black'
          : 'bg-white/10 text-white/70 hover:bg-white/15 hover:text-white'
      }`}
    >
      {label}
      {selected && <span className="ml-1.5 text-black/60">×</span>}
    </button>
  )
}
