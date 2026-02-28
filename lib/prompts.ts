import Anthropic from '@anthropic-ai/sdk'
import { BrandBrief, AestheticRead, BrandOutput } from './types'

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'

// ── Call 0: Inspiration Synthesis ────────────────────────────────
export function buildSynthesisPrompt(brief: BrandBrief) {
  const system = `You are a brand strategist and creative director with deep knowledge of visual identity.
Your job is to analyze visual references and named brands to extract aesthetic signals.
You do NOT copy these brands — you decode what the user is drawn to and synthesize a creative direction.

Return ONLY a valid JSON object in this exact shape (no markdown, no explanation):
{
  "aestheticRead": "2-3 sentence description of the aesthetic direction",
  "signals": ["signal 1", "signal 2", "signal 3", "signal 4", "signal 5"]
}

Signals should be concrete descriptors like: "dark backgrounds", "geometric type", "single accent color",
"editorial whitespace", "warm neutrals", "confident copy", "minimal chrome", etc.`

  const namedBrandsText = brief.namedBrands.length > 0
    ? `Named brands they admire: ${brief.namedBrands.join(', ')}.`
    : ''

  const avoidsText = brief.avoids
    ? `They want to avoid: ${brief.avoids}.`
    : ''

  const content: Anthropic.MessageParam['content'] = [
    {
      type: 'text',
      text: `The user is building: ${brief.description}.
${namedBrandsText}
${avoidsText}
${brief.inspirationImages.length > 0 ? `They have uploaded ${brief.inspirationImages.length} screenshot(s) of sites/brands they love. Analyze the visual aesthetic of each.` : 'No screenshots uploaded.'}

Based on all references provided, synthesize an aesthetic direction statement and list of design signals.`,
    },
  ]

  // Append uploaded images as vision blocks
  for (const img of brief.inspirationImages) {
    content.push({
      type: 'image',
      source: {
        type: 'base64',
        media_type: img.mediaType as ImageMediaType,
        data: img.base64Data,
      },
    })
  }

  return { system, userContent: content }
}

// ── Call 1: Brand Generation ──────────────────────────────────────
export function buildGenerationPrompt(brief: BrandBrief, aestheticRead: AestheticRead | null) {
  const aestheticContext = aestheticRead
    ? `\n\nAESTHETIC DIRECTION (synthesized from user's inspiration references):
"${aestheticRead.aestheticRead}"
Key signals: ${aestheticRead.signals.join(', ')}.
Apply these signals throughout your brand decisions.`
    : ''

  const system = `You are a world-class brand identity designer and strategist.
Your job is to create a complete, coherent brand identity from scratch.
Every decision — name, colors, typography, voice — must feel intentional and unified.
${aestheticContext}

Return ONLY a valid JSON object in this exact shape (no markdown, no explanation, no code fences):
{
  "name": "Brand name (1-2 words, memorable, fits the product)",
  "tagline": "Short tagline (under 8 words, punchy)",
  "voice": "2 sentences describing brand voice and tone",
  "palette": [
    { "role": "primary",   "hex": "#000000", "name": "Color name" },
    { "role": "secondary", "hex": "#000000", "name": "Color name" },
    { "role": "accent",    "hex": "#000000", "name": "Color name" },
    { "role": "neutral",   "hex": "#000000", "name": "Color name" },
    { "role": "bg",        "hex": "#000000", "name": "Color name" }
  ],
  "typography": {
    "heading": { "family": "Google Font Name", "weight": "700" },
    "body":    { "family": "Google Font Name", "weight": "400" }
  },
  "logoPrompt": "Hyper-specific Ideogram prompt (see logoPrompt rules below)",
  "websiteCopy": {
    "hero":     "Main headline (under 7 words, powerful)",
    "sub":      "Subheadline (1-2 sentences)",
    "cta":      "CTA button text (2-4 words)",
    "features": ["Feature 1 name", "Feature 2 name", "Feature 3 name"]
  }
}

Rules:
- Use only Google Fonts (popular, well-rendered ones like Inter, Space Grotesk, DM Sans, Cormorant Garamond, Syne, Plus Jakarta Sans, etc.)
- Palette must have strong contrast and feel intentional — not random
- The name should be original and available-sounding (not a dictionary word that's already taken)
- Voice should directly address the brand's target audience and personality

logoPrompt RULES — the prompt must be exhaustively specific so an image generator produces exactly one possible output:
1. STATE THE EXACT TEXT: "The word '[brand name]' rendered in [exact lettering style]" — always include the brand name as text in the logo
2. LETTERFORM SPECS: Specify exact font style (geometric sans-serif / humanist serif / hand-lettered script / etc.), weight (thin/bold/black), case (ALL CAPS / Title Case / lowercase), letter-spacing (tight / tracked-out / standard), and any stylization (rounded terminals, sharp angles, ligatures between specific letters, etc.)
3. ICON/MARK DESCRIPTION: If including a symbol, describe it with surgical precision — exact shape ("a circle with a 45-degree cut revealing a triangle" not "abstract shape"), exact proportions ("icon sits to the left of text, 1:1 ratio with cap height"), exact line weight ("2px stroke" or "solid fill")
4. EXACT COLORS: Reference specific hex values from the palette — e.g. "text in #1A1A2E on a #FFFFFF background with a #E94560 accent on the dot of the i". Specify foreground, background, and any accent colors. State if the background is transparent.
5. COMPOSITION: Specify layout (horizontal lockup / stacked / icon-only), alignment, and negative space. E.g. "Horizontal lockup: icon flush-left, 8px gap, wordmark baseline-aligned"
6. STYLE CONSTRAINTS: State what it is NOT — "no gradients", "no 3D effects", "no drop shadows", "no photorealism", "no clipart". Be explicit about the rendering style: "flat vector", "minimal line art", "solid geometric shapes"
7. MOOD/FINISH: Describe the exact visual impression: "clean and clinical like a Swiss design poster" or "bold and playful like a children's educational brand" — tied directly to the brand voice
8. The logoPrompt should be 80-150 words — dense with specifics, zero fluff`

  const userText = `Build a brand identity for: ${brief.description}
${brief.avoids ? `Avoid feeling like: ${brief.avoids}` : ''}`

  return {
    system,
    userContent: [{ type: 'text' as const, text: userText }],
  }
}

// ── Call 3: Website Mockup ────────────────────────────────────────
export function buildMockupPrompt(brandOutput: BrandOutput, instructions?: string, logoUrl?: string) {
  const { name, tagline, voice, palette, typography, websiteCopy } = brandOutput

  const paletteDesc = palette
    .map(c => `${c.role}: ${c.hex} (${c.name})`)
    .join(', ')

  const logoRule = logoUrl
    ? `4. BRAND LOGO: The brand has a logo image. Include it in the navbar and optionally in the footer using:
   <img src="${logoUrl}" alt="${name} logo" class="h-8 w-auto" />
   This is the ONLY external image allowed. All other visual elements must use CSS only (gradients, shapes, type).`
    : `4. NO external images. Visual richness comes from:
   - Large, bold display type
   - CSS gradient backgrounds: bg-gradient-to-br from-[#hex] to-[#hex]
   - Geometric shapes using divs with border-radius
   - Unicode symbols, emoji used tastefully
   - Strong contrast between sections`

  const system = `You are an expert web designer who builds beautiful, unique landing pages.
You write clean, semantic HTML using Tailwind CSS utility classes exclusively.

RULES (follow strictly):
1. Start with <!DOCTYPE html> and include exactly this in <head>:
   <script src="https://cdn.tailwindcss.com"></script>
   <link href="https://fonts.googleapis.com/css2?family=${typography.heading.family.replace(/ /g, '+')}:wght@${typography.heading.weight}&family=${typography.body.family.replace(/ /g, '+')}:wght@${typography.body.weight}&display=swap" rel="stylesheet">

2. Apply colors ONLY as Tailwind arbitrary values — never inline styles:
   bg-[#hex], text-[#hex], border-[#hex], fill-[#hex]

3. Apply fonts as: font-['${typography.heading.family.replace(/ /g, '_')}'] and font-['${typography.body.family.replace(/ /g, '_')}']

${logoRule}

5. NO JavaScript. Pure HTML + Tailwind classes only.

6. Make real creative decisions based on this brand's personality.
   A fintech brand ≠ a wellness brand ≠ a B2B tool.
   The layout, section choices, and design details should fit THIS brand.

7. Required sections: nav (with brand logo if available), hero (big headline + CTA), features/value props, one additional section of your choice, footer.

8. Use generous padding (py-24, px-12 or more), large display type (text-6xl or bigger for hero).

9. The result must look like a real YC startup landing page — not a template.

10. Return ONLY the complete HTML. No explanation. No markdown. No code fences.`

  const userText = `Brand details:
Name: ${name}
Tagline: ${tagline}
Voice: ${voice}
Colors: ${paletteDesc}
Heading font: ${typography.heading.family} ${typography.heading.weight}
Body font: ${typography.body.family} ${typography.body.weight}
Hero headline: ${websiteCopy.hero}
Subheadline: ${websiteCopy.sub}
CTA: ${websiteCopy.cta}
Features: ${websiteCopy.features.join(', ')}
${logoUrl ? `Logo: ${logoUrl}` : ''}

Build a landing page for this brand.${instructions ? `\n\nAdditional instructions: ${instructions}` : ''}`

  return {
    system,
    userContent: [{ type: 'text' as const, text: userText }],
  }
}
