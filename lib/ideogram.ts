/**
 * Ideogram API client — generates logo images directly via the Ideogram REST API.
 * Replaces the previous Playwright-based browser automation approach.
 */

import { ColorSwatch } from './types'

const IDEOGRAM_API_URL = 'https://api.ideogram.ai/generate'

export type StatusCallback = (msg: string) => void

export interface LogoBrandContext {
  logoPrompt: string
  brandName: string
  palette: ColorSwatch[]
}

interface IdeogramImageRequest {
  image_request: {
    prompt: string
    model: 'V_2' | 'V_2_TURBO'
    aspect_ratio: string
    style_type: string
    magic_prompt_option: string
    num_images?: number
  }
}

interface IdeogramResponse {
  created: string
  data: Array<{
    url: string
    prompt: string
    is_image_safe: boolean
    seed: number
  }>
}

/**
 * Builds a deterministic Ideogram prompt by layering hard brand specs
 * on top of Claude's creative logoPrompt. Ensures exact colors, text,
 * and rendering constraints are always present regardless of what
 * Claude included.
 */
function buildEnrichedPrompt(ctx: LogoBrandContext): string {
  const { logoPrompt, brandName, palette } = ctx

  const primary = palette.find(c => c.role === 'primary')
  const accent = palette.find(c => c.role === 'accent')
  const bg = palette.find(c => c.role === 'bg')
  const neutral = palette.find(c => c.role === 'neutral')

  // Build the color specification block
  const colorSpec = [
    primary && `primary color ${primary.hex}`,
    accent && `accent color ${accent.hex}`,
    bg && `background ${bg.hex}`,
    neutral && `neutral ${neutral.hex}`,
  ].filter(Boolean).join(', ')

  // Assemble the enriched prompt: Claude's creative direction + hard specs
  const parts = [
    // Claude's creative prompt (the design direction)
    logoPrompt,
    // Hard overrides that ensure consistency
    `\n\nMANDATORY SPECIFICATIONS:`,
    `Text: The logo must display the exact word "${brandName}" as the primary wordmark.`,
    `Colors: Use exactly these colors — ${colorSpec}. No other colors.`,
    `Background: Clean solid ${bg ? bg.hex : 'white'} background, or transparent.`,
    `Style: Flat vector logo design. No photorealism, no 3D rendering, no drop shadows, no gradients unless explicitly specified above. No stock imagery, no clipart.`,
    `Composition: Centered, balanced, professional logo lockup suitable for a brand identity.`,
    `Rendering: High-resolution, crisp edges, clean anti-aliasing. Print-ready quality.`,
  ]

  return parts.join('\n')
}

/**
 * Generate a logo via the Ideogram API and return the image URL.
 * Sends status updates via the callback so the frontend can show progress.
 */
export async function generateLogo(
  ctx: LogoBrandContext,
  onStatus: StatusCallback
): Promise<string> {
  const apiKey = process.env.IDEOGRAM_API_KEY
  if (!apiKey) {
    throw new Error('IDEOGRAM_API_KEY is not set in environment variables')
  }

  onStatus('Building logo specifications...')

  const enrichedPrompt = buildEnrichedPrompt(ctx)

  onStatus('Preparing logo prompt...')

  const body: IdeogramImageRequest = {
    image_request: {
      prompt: enrichedPrompt,
      model: 'V_2',
      aspect_ratio: 'ASPECT_1_1',
      style_type: 'DESIGN',
      magic_prompt_option: 'OFF',
      num_images: 1,
    },
  }

  onStatus('Sending to Ideogram API...')

  const response = await fetch(IDEOGRAM_API_URL, {
    method: 'POST',
    headers: {
      'Api-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText)
    throw new Error(`Ideogram API error (${response.status}): ${errorText}`)
  }

  onStatus('Generating logo (this takes ~10 seconds)...')

  const result: IdeogramResponse = await response.json()

  if (!result.data?.length || !result.data[0].url) {
    throw new Error('Ideogram returned no images')
  }

  onStatus('Logo generated!')
  return result.data[0].url
}
