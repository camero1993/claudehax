# Product Requirements Document
## Claude Brand Builder — Hackathon Demo Edition

**Version:** 2.1 (3-hour build, demo-first)

---

## The Demo Story (Design Everything Around This)

> "I'm building a Gen Z fintech app. Watch Claude build my entire brand in 60 seconds."

1. User types a brief description of their idea
2. Claude instantly generates: brand name, tagline, color palette, typography pairing, and brand voice — all streamed into a live, beautiful visual layout
3. Claude autonomously opens a browser, navigates to an image generation service, and creates a logo — the user *watches it happen*
4. Claude generates a complete website mockup — a real, scrollable HTML landing page using the brand's colors, fonts, name, and tagline — rendered live in an iframe
5. The final screen: a polished Brand Kit page with everything assembled — colors, fonts, logo, website mockup — ready to screenshot and ship

**The emotional arc:** Shock at the speed → delight at the visual quality → "I could actually use this"

---

## What to Actually Build (3 Hours)

### MUST BUILD (non-negotiable for demo)

**1. Brief Input Screen**

Three input zones, all optional except the description:

**Zone A — Your Idea**
- Single text area: "Describe your idea" (the only required field)

**Zone B — Inspiration** (the new centerpiece)
Two sub-modes, can use both together:

- *Screenshot upload* — drag-and-drop zone accepting up to 3 images
  - Accepts websites, apps, moodboards, anything visual
  - Thumbnails preview inline after upload
  - Label reads: "Drop screenshots of sites, apps, or brands you love"
  - Uploaded images are passed to Claude Vision in the brief synthesis call
  - Claude extracts: color temperature, layout density, typography weight, overall mood — not to copy, but to decode aesthetic signals

- *Named brands* — text input with pre-populated suggestion chips
  - Chips: [Stripe] [Nike] [Notion] [Apple] [Airbnb] [Duolingo] [Linear] [Figma]
  - User can type any brand name, chips are just shortcuts
  - Selected brands render as removable pills
  - Claude uses its existing knowledge of these brands' visual identity and tone
  - Combine them: "Stripe's precision + Duolingo's warmth" is a valid and powerful signal

**Zone C — What to Avoid** (optional, one line)
- Single text field: "I don't want it to feel like..." (e.g. "corporate banking", "Web 2.0", "generic SaaS")
- Negative anchors are as useful as positive ones for constraining the design direction

**CTA:** "Build My Brand →"

**How inspiration feeds Brand DNA:**
Before generating the brand output, Claude first synthesizes the inspiration into a brief "aesthetic read" that it surfaces to the user:
> *"From your references: you're drawn to technical precision (Stripe), bold minimalism (Nike), and the dark UI in your screenshot. I'll translate that into: dark backgrounds, monospaced or geometric type, a single strong accent color, and copy that's confident without being loud."*

User sees this read and can correct it before generation starts. One extra step, massive alignment payoff.

**2. Live Generation Screen — the visual core**
Claude streams output into a split layout that populates in real time:

- **Left column — Identity Card:**
  - Brand name (large, rendered in the generated font)
  - Tagline beneath it
  - Brand voice snippet ("Your brand sounds like: direct, confident, a little irreverent")

- **Right column — Visual System:**
  - Color palette: 5 swatches animate in with hex codes (primary, secondary, accent, neutral, bg)
  - Typography: Heading font + body font loaded from Google Fonts, rendered live with sample text
  - A small "mock UI preview" card — a fake app card/button rendered using the brand's colors + fonts

Claude returns structured JSON → each field populates as it streams in. The UI feels alive.

**3. Logo Generation via Claude Computer Use**
- A panel labeled "Claude is building your logo..." opens with an embedded browser view
- Claude uses computer use to navigate to **Ideogram.ai** (free, no account needed for basic gen)
- Claude crafts the prompt using the brand context, submits it, waits for result
- Generated logo image is pulled back and displayed in the Brand Kit
- The user *watches Claude work* — this is the demo's signature moment

**4. Website Mockup Generation — v0-style**
- Claude generates a complete HTML + Tailwind CDN landing page from scratch, unique every time — no templates
- Streams directly into a split-pane UI: **live preview left, generated code right** (code panel toggleable)
- Preview renders chunk-by-chunk as Claude writes — user watches the page build itself in real time
- Tailwind CDN included in the `<head>` — full utility class system, no build step
- Brand fonts loaded via Google Fonts `<link>` tag
- Brand colors applied as Tailwind arbitrary values: `bg-[#0D1117]`, `text-[#00D4AA]`
- "Open full screen" button expands the preview to 1440px — looks like a real site
- Playwright screenshots the full page at 1440px → PNG dropped into the Brand Kit

**The split-pane mockup UI:**
```
┌──────────────────────┬──────────────────────┐
│                      │                      │
│   LIVE PREVIEW       │   GENERATED CODE     │
│   (iframe, updates   │   (syntax highlight, │
│    as Claude writes) │    copy button)      │
│                      │                      │
│   [↗ Full screen]    │   [Hide code]        │
└──────────────────────┴──────────────────────┘
```

**What Claude generates (structure it decides, not prescribed):**
Claude picks the layout — section order, design choices, visual hierarchy — based on the brand DNA. The output is genuinely different for a fintech vs a wellness brand vs a B2B tool. The system prompt constrains quality and approach, not structure.

**5. Brand Kit Assembly Screen**
The final screen — everything on one page, looks like a real deliverable:
- Brand name + tagline (hero)
- Color palette swatches with hex codes
- Typography specimen
- Logo (from computer use step)
- Website mockup (iframe, scrollable, click to expand full-screen)
- One-click "Download as PNG" (html2canvas screenshot of the page)

---

## What NOT to Build

- Multi-turn conversation per module (one-shot generation only)
- Zip export with CSS files, SVG downloads, etc.
- Brand Voice as a separate step (inline in generation screen)
- Module navigation / left rail tracker
- Any kind of backend, auth, or persistence
- Mobile layout
- Iteration / "make it more playful" chat (too much state management)
- Social media post generator (replaced by website mockup — higher visual impact)

---

## Technical Stack

```
Next.js 14 (App Router) + Tailwind CSS
Claude API — claude-opus-4-6 (main generation + computer use)
Google Fonts API (dynamic font loading)
html2canvas (brand kit screenshot/download)
Playwright (headless browser for computer use)
```

**No backend.** API keys in `.env.local`. Playwright runs as a Next.js API route.

---

## Claude API Architecture

### Call 0: Inspiration Synthesis (optional pre-step, only if uploads or named brands provided)
Runs before brand generation. Returns a short "aesthetic read" shown to user for confirmation.

Message content is multimodal — text + images:
```
Content blocks:
  [{ type: "text",  text: "The user is building: [description]. They admire: Stripe, Nike. They want to avoid: [avoids]." }]
  [{ type: "image", source: { type: "base64", data: "...", media_type: "image/png" } }]  // screenshot 1
  [{ type: "image", source: { type: "base64", data: "...", media_type: "image/png" } }]  // screenshot 2

System: "You are a brand strategist. Analyze the named brands and uploaded screenshots.
         Extract the shared aesthetic signals: color temperature, layout density, typography
         style, and overall mood. DO NOT copy these brands. Synthesize them into a 2-3 sentence
         aesthetic direction statement the user can confirm before we generate their brand.
         Format: { aestheticRead: string, signals: string[] }"
```

Output displayed as a confirmation card:
> "From your references: technical precision + bold minimalism + dark UI.
> I'll translate that into: dark backgrounds, geometric type, a single strong accent, confident copy."
> [Looks right →]  [Edit]

### Call 1: Brand Generation (streaming, structured JSON)
Triggered after inspiration confirmation (or immediately if no inspiration provided).
Includes the `aestheticRead` and `signals` from Call 0 in the system context.

Claude returns:

```json
{
  "name": "Vault",
  "tagline": "Money, but make it make sense.",
  "voice": "Direct, confident, a little irreverent. Talks to Gen Z like a friend, not a bank.",
  "palette": [
    { "role": "primary",   "hex": "#1A1A2E", "name": "Midnight" },
    { "role": "secondary", "hex": "#16213E", "name": "Deep Navy" },
    { "role": "accent",    "hex": "#00D4AA", "name": "Mint" },
    { "role": "neutral",   "hex": "#E0E0E0", "name": "Slate" },
    { "role": "bg",        "hex": "#F8F8FF", "name": "Ghost White" }
  ],
  "typography": {
    "heading": { "family": "Space Grotesk", "weight": "700" },
    "body":    { "family": "Inter",         "weight": "400" }
  },
  "logoPrompt": "Minimalist geometric vault door icon, teal and midnight navy, clean lines, modern fintech aesthetic, vector style",
  "websiteCopy": {
    "hero":     "Your money deserves better.",
    "sub":      "Vault is the savings app built for how Gen Z actually thinks about money.",
    "cta":      "Start saving free",
    "features": ["Instant round-ups", "No minimum balance", "Insights that don't suck"]
  }
}
```

The UI subscribes to the stream and renders each field the moment it parses.

### Call 2: Computer Use — Logo (Playwright + Claude)
API route: `POST /api/computer-use`

```
- Spins up Playwright browser
- Passes browser screenshots to Claude with computer use tools
- Claude navigates Ideogram, crafts prompt from brand context, submits
- Route streams back: status updates + final screenshot
- Frontend shows live "activity log" + browser viewport
```

### Call 3: Website Mockup — v0-style generation
API route: `POST /api/mockup` (streaming)

Claude generates a complete self-contained HTML file. The system prompt is the core investment here — this is what makes output consistently professional regardless of brand type.

```
System:
  You are an expert web designer building a unique landing page for a new brand.
  Write clean, semantic HTML using Tailwind CSS utility classes.

  Rules:
  - Start with <!DOCTYPE html> and include <script src="https://cdn.tailwindcss.com"></script>
  - Load brand fonts via a single Google Fonts <link> tag
  - Apply brand colors ONLY as Tailwind arbitrary values: bg-[#hex], text-[#hex], border-[#hex]
  - Apply brand fonts as: font-['Font_Name'] (underscores for spaces)
  - No external images. Use CSS gradients, large type, geometric shapes, emoji, or Unicode symbols
    as visual elements — make them feel intentional, not like placeholders
  - No JavaScript
  - Design a layout that suits THIS brand specifically — a fintech app should feel different
    from a wellness brand. Make real creative decisions
  - Use generous padding, large display type, strong contrast, modern spacing
  - Include: nav, hero, 3-feature section, one more section (your choice), footer
  - The result should look like a real YC startup's landing page
  - Return ONLY the HTML. No explanation. No markdown. No code fences.

User:
  [full brand context JSON including name, tagline, palette, typography, voice, websiteCopy]
```

**Streaming → iframe render:**
Frontend accumulates the stream into a string. On each chunk, it sets `iframe.srcdoc = accumulatedHTML`.
Tailwind CDN processes the classes as they arrive — the page visually builds itself.
Once complete, Playwright screenshots the full page at 1440px width for the Brand Kit export.

---

## Build Order (3 hours)

```
0:00 – 0:20   Scaffold: Next.js + Tailwind + env setup
0:20 – 0:45   Brief input screen: text area + vibe chips + named brand chips
0:45 – 1:00   Screenshot upload zone + base64 encoding + inspiration synthesis call (Call 0)
1:00 – 1:30   Generation screen: streaming JSON → color swatches, Google Fonts, identity card
1:30 – 2:00   Website mockup: streaming HTML → live iframe (Call 3)
2:00 – 2:40   Computer use: Playwright + Ideogram logo gen (Call 2)
2:40 – 3:00   Brand Kit assembly + polish + demo path test
```

**If running behind:** Skip screenshot upload (keep named brands — they're 10 lines of chips). The website mockup is zero-risk, do it before computer use. Timebox computer use to 40 min, have fallback logo PNG.

---

## Computer Use: Ideogram Logo Strategy

Ideogram.ai is chosen because:
- No account required for a few free generations
- Clean UI that's easy for Claude to navigate (big text input, clear generate button)
- High quality vector-aesthetic outputs for logos
- No CAPTCHA on first visit

Claude's navigation script (rough):
1. Navigate to `ideogram.ai`
2. Click into prompt field
3. Type the `logoPrompt` from brand generation output
4. Select "Design" or "Logo" style if available
5. Click Generate
6. Wait for result (poll for image element)
7. Screenshot the result / extract image URL
8. Return to app

**Fallback:** If Ideogram fails live, have a pre-generated logo PNG for the demo brand (Vault) ready to drop in. Never let the demo hang.

---

## Website Mockup: Example Output Quality Target

What Claude should produce for "Vault" (Tailwind, no inline styles):

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700;800&family=Inter:wght@400;500&display=swap" rel="stylesheet">
</head>
<body class="bg-[#0D1117] font-['Inter']">

  <nav class="flex justify-between items-center px-12 py-6">
    <span class="text-[#00D4AA] font-['Space_Grotesk'] font-bold text-xl tracking-tight">Vault</span>
    <div class="flex gap-8 text-[#6B7280] text-sm">
      <a href="#">Product</a><a href="#">Pricing</a><a href="#">About</a>
    </div>
    <button class="bg-[#00D4AA] text-[#0D1117] px-5 py-2 rounded-lg text-sm font-semibold">Get started</button>
  </nav>

  <section class="px-12 pt-24 pb-32 max-w-5xl mx-auto">
    <div class="inline-block bg-[#00D4AA]/10 text-[#00D4AA] text-xs font-semibold px-3 py-1 rounded-full mb-6">
      Now in beta
    </div>
    <h1 class="font-['Space_Grotesk'] font-extrabold text-7xl text-white leading-[1.05] mb-6">
      Money, but make<br/>it make sense.
    </h1>
    <p class="text-[#6B7280] text-xl max-w-xl mb-10">
      Vault is the savings app built for how Gen Z actually thinks about money.
    </p>
    <div class="flex gap-4">
      <button class="bg-[#00D4AA] text-[#0D1117] px-8 py-3 rounded-lg font-semibold">Start saving free</button>
      <button class="border border-[#6B7280]/30 text-white px-8 py-3 rounded-lg">See how it works →</button>
    </div>
  </section>

  <!-- feature grid, about strip, footer... -->
</body>
</html>
```

This is the quality bar. Real Tailwind classes, proper design decisions (badge, two CTAs, muted secondary text), brand-specific creative choices. Not a filled-in template.

---

## Demo Prep

- Pre-bake a tested brief: `"A fintech app for Gen Z that makes saving money feel good. Think: Robinhood meets YNAB but actually fun. Bold, clean, modern."`
- Test the full flow 3x before presenting
- Have a static fallback screenshot of the complete brand kit if anything breaks live
- The Ideogram computer use step: have a 30-second timeout → fallback to pre-generated if exceeded

---

## UI Design Principles (for 3-hour build)

- Dark background (`#0A0A0A`) — makes colors and typography pop dramatically
- Large, generous whitespace — hides the lack of content, looks premium
- Animate swatches sliding in (Tailwind `transition` + staggered delays)
- Font renders large: 64px heading in the generated font is immediately impressive
- No sidebars, no tabs — full-screen focus on what's generating
