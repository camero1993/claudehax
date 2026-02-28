'use client'

import { useRef, useState, useCallback } from 'react'
import { UploadedImage } from '@/lib/types'
import { fileToBase64, validateImageFile } from '@/lib/imageUtils'

interface Props {
  images: UploadedImage[]
  onChange: (images: UploadedImage[]) => void
  maxImages?: number
}

export default function ImageDropzone({ images, onChange, maxImages = 3 }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const processFiles = useCallback(async (files: FileList | File[]) => {
    setError(null)
    const remaining = maxImages - images.length
    if (remaining <= 0) {
      setError(`Max ${maxImages} images`)
      return
    }

    const toProcess = Array.from(files).slice(0, remaining)
    const newImages: UploadedImage[] = []

    for (const file of toProcess) {
      const validationError = validateImageFile(file)
      if (validationError) {
        setError(validationError)
        continue
      }
      const img = await fileToBase64(file)
      newImages.push(img)
    }

    if (newImages.length > 0) {
      onChange([...images, ...newImages])
    }
  }, [images, maxImages, onChange])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files)
    }
  }, [processFiles])

  const removeImage = (index: number) => {
    onChange(images.filter((_, i) => i !== index))
  }

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className={`
          border border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200
          ${dragOver
            ? 'border-amber-500/50 bg-amber-500/[0.04] glow-amber'
            : 'border-white/10 hover:border-white/20 hover:bg-white/[0.02]'
          }
          ${images.length >= maxImages ? 'opacity-30 pointer-events-none' : ''}
        `}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && processFiles(e.target.files)}
        />
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="mx-auto mb-2.5 text-white/15">
          <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
        <p className="text-sm text-white/30">
          Drop screenshots of sites, apps, or brands you love
        </p>
        <p className="text-[11px] text-white/15 mt-1.5">
          PNG, JPG, WebP — up to {maxImages} images
        </p>
      </div>

      {/* Error */}
      {error && (
        <p className="text-xs text-red-400/80 flex items-center gap-1.5">
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1"/>
            <path d="M6 3.5V6.5M6 8V8.5" stroke="currentColor" strokeWidth="1" strokeLinecap="round"/>
          </svg>
          {error}
        </p>
      )}

      {/* Thumbnails */}
      {images.length > 0 && (
        <div className="flex gap-3">
          {images.map((img, i) => (
            <div key={i} className="relative group animate-scale-in">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.previewUrl}
                alt={img.name}
                className="h-20 w-32 object-cover rounded-lg border border-white/[0.08] transition-all duration-200 group-hover:border-white/20"
              />
              <button
                onClick={(e) => { e.stopPropagation(); removeImage(i) }}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600/90 backdrop-blur-sm text-white text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 hover:bg-red-500 shadow-lg"
              >
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1 1L7 7M7 1L1 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </button>
              <p className="text-[10px] text-white/20 mt-1.5 truncate w-32">{img.name}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
