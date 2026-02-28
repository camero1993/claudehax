import { UploadedImage } from './types'

/**
 * Convert a File (from drag-drop or file input) to an UploadedImage.
 * Runs entirely client-side — no upload required.
 */
export function fileToBase64(file: File): Promise<UploadedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = (e) => {
      const dataUrl = e.target?.result as string
      // dataUrl format: "data:image/png;base64,iVBORw..."
      const commaIdx = dataUrl.indexOf(',')
      const header = dataUrl.slice(0, commaIdx)        // "data:image/png;base64"
      const base64Data = dataUrl.slice(commaIdx + 1)   // raw base64

      const mediaTypeMatch = header.match(/data:([^;]+)/)
      const mediaType = (mediaTypeMatch?.[1] ?? 'image/png') as UploadedImage['mediaType']

      resolve({
        name: file.name,
        mediaType,
        base64Data,
        previewUrl: dataUrl,
      })
    }

    reader.onerror = () => reject(new Error(`Failed to read file: ${file.name}`))
    reader.readAsDataURL(file)
  })
}

/**
 * Validate that a file is an acceptable image type and under size limit.
 */
export function validateImageFile(file: File): string | null {
  const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
  const MAX_MB = 5

  if (!ACCEPTED.includes(file.type)) {
    return `${file.name}: unsupported type. Use PNG, JPG, WebP, or GIF.`
  }
  if (file.size > MAX_MB * 1024 * 1024) {
    return `${file.name}: too large. Max ${MAX_MB}MB.`
  }
  return null
}
