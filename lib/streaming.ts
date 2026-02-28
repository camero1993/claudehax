/**
 * Shared SSE stream consumer. Used by generate, mockup, and logo API calls.
 *
 * Server sends newline-delimited events in format:
 *   data: {"chunk":"..."}\n\n       — incremental text chunk
 *   data: {"done":true,"full":"..."}\n\n  — terminal event with complete text
 *   data: {"error":"..."}\n\n       — error event
 */
export async function consumeSSEStream(
  url: string,
  body: object,
  onChunk: (text: string) => void,
  onComplete: (fullText: string) => void,
  onError: (msg: string) => void
): Promise<void> {
  let response: Response

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch (e) {
    onError(`Network error: ${e instanceof Error ? e.message : String(e)}`)
    return
  }

  if (!response.ok || !response.body) {
    onError(`HTTP ${response.status}: ${response.statusText}`)
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })

    // SSE events are separated by double newlines
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''

    for (const part of parts) {
      const line = part.trim()
      if (!line.startsWith('data: ')) continue

      try {
        const event = JSON.parse(line.slice(6))
        if (event.error) {
          onError(event.error)
          return
        }
        if (event.chunk !== undefined) {
          onChunk(event.chunk)
        }
        if (event.done) {
          onComplete(event.full ?? '')
          return
        }
      } catch {
        // Malformed SSE line — skip silently
      }
    }
  }
}

/**
 * Variant for logo SSE which emits typed LogoStatusEvent objects.
 * Calls specific handlers for each event type.
 */
export async function consumeLogoStream(
  body: object,
  onStatus: (msg: string) => void,
  onComplete: (logoUrl: string) => void,
  onError: (msg: string) => void
): Promise<void> {
  let response: Response

  try {
    response = await fetch('/api/logo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch (e) {
    onError(`Network error: ${e instanceof Error ? e.message : String(e)}`)
    return
  }

  if (!response.ok || !response.body) {
    onError(`HTTP ${response.status}: ${response.statusText}`)
    return
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split('\n\n')
    buffer = parts.pop() ?? ''

    for (const part of parts) {
      const line = part.trim()
      if (!line.startsWith('data: ')) continue

      try {
        const event = JSON.parse(line.slice(6))
        switch (event.type) {
          case 'status':   onStatus(event.message); break
          case 'complete': onComplete(event.logoUrl); return
          case 'error':    onError(event.message); return
        }
      } catch {
        // skip
      }
    }
  }
}

/**
 * Extract partial brand fields from an accumulated JSON string using regex.
 * More reliable than streaming JSON parsers for a hackathon — fast and simple.
 */
export function extractPartialBrand(accumulated: string) {
  const partial: Record<string, unknown> = {}

  const nameMatch = accumulated.match(/"name"\s*:\s*"([^"]+)"/)
  if (nameMatch) partial.name = nameMatch[1]

  const taglineMatch = accumulated.match(/"tagline"\s*:\s*"([^"]+)"/)
  if (taglineMatch) partial.tagline = taglineMatch[1]

  const voiceMatch = accumulated.match(/"voice"\s*:\s*"((?:[^"\\]|\\.)+)"/)
  if (voiceMatch) partial.voice = voiceMatch[1].replace(/\\"/g, '"')

  // Extract palette when the array is complete (has closing bracket)
  const paletteMatch = accumulated.match(/"palette"\s*:\s*(\[[\s\S]*?\])/)
  if (paletteMatch) {
    try { partial.palette = JSON.parse(paletteMatch[1]) } catch { /* not yet complete */ }
  }

  // Extract typography when complete
  const typographyMatch = accumulated.match(/"typography"\s*:\s*(\{[\s\S]*?\})/)
  if (typographyMatch) {
    try { partial.typography = JSON.parse(typographyMatch[1]) } catch { /* not yet complete */ }
  }

  // Extract websiteCopy when complete
  const copyMatch = accumulated.match(/"websiteCopy"\s*:\s*(\{[\s\S]*?\})/)
  if (copyMatch) {
    try { partial.websiteCopy = JSON.parse(copyMatch[1]) } catch { /* not yet complete */ }
  }

  const logoPromptMatch = accumulated.match(/"logoPrompt"\s*:\s*"((?:[^"\\]|\\.)+)"/)
  if (logoPromptMatch) partial.logoPrompt = logoPromptMatch[1].replace(/\\"/g, '"')

  return partial
}
