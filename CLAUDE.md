# CLAUDE.md

This file provides guidance to Claude Code when working with this repository.

---

## Project: Claude Brand Builder — Hackathon Demo Edition

A 3-hour hackathon build. The demo story:

> "I'm building a Gen Z fintech app. Watch Claude build my entire brand in 60 seconds."

The emotional arc is: **shock at speed → delight at visual quality → "I could actually use this"**

### What the App Does (5 screens)

1. **Brief Input** — user types their idea + optional inspiration (screenshots, named brands, avoids)
2. **Inspiration Synthesis** — Claude reads aesthetic signals and shows a confirmation card before generating
3. **Live Generation** — streaming JSON populates color swatches, Google Fonts, identity card in real time
4. **Website Mockup** — Claude generates a full HTML+Tailwind landing page, streaming into a live iframe split-pane
5. **Brand Kit** — final screen: name, tagline, palette, typography, logo, website mockup, one-click PNG download

---

## Tech Stack

```
Next.js 14 (App Router) + Tailwind CSS
Claude API — claude-opus-4-6 (all generation + computer use)
Google Fonts API (dynamic font loading)
html2canvas (brand kit PNG download)
Playwright (headless browser for computer use / Ideogram logo gen)
```

- **No backend, no auth, no persistence.** API keys in `.env.local` only.
- Playwright runs as a Next.js API route.

---

## Claude API Calls

### Call 0 — Inspiration Synthesis (optional, pre-step)
- Multimodal: text + up to 3 base64 images
- Returns `{ aestheticRead: string, signals: string[] }`
- Shown to user as a confirmation card before generation starts

### Call 1 — Brand Generation (streaming, structured JSON)
- Model: `claude-opus-4-6`
- Uses `aestheticRead` and `signals` from Call 0 in context
- Returns structured JSON with: `name`, `tagline`, `voice`, `palette` (5 colors with roles + hex), `typography` (heading + body from Google Fonts), `logoPrompt`, `websiteCopy`
- UI subscribes to stream and renders each field as it parses

### Call 2 — Computer Use: Logo via Ideogram (Playwright)
- API route: `POST /api/computer-use`
- Spins up Playwright, passes screenshots to Claude with computer use tools
- Claude navigates ideogram.ai, types the `logoPrompt`, generates, screenshots result
- Streams status updates + browser viewport back to frontend
- **30-second timeout → fallback to pre-generated PNG (never let demo hang)**

### Call 3 — Website Mockup (streaming HTML)
- API route: `POST /api/mockup`
- Claude generates a complete self-contained `<!DOCTYPE html>` file using Tailwind CDN
- Frontend accumulates stream chunks, sets `iframe.srcdoc` on each chunk — page builds live
- Brand fonts via Google Fonts `<link>`, colors as Tailwind arbitrary values: `bg-[#hex]`, `text-[#hex]`
- No external images — use CSS gradients, large type, geometric shapes, emoji, Unicode
- Playwright screenshots final page at 1440px for Brand Kit export

---

## Key Implementation Rules

### Never build
- Multi-turn conversation per module (one-shot only)
- Zip export / SVG downloads
- Backend, auth, or persistence
- Mobile layout
- Module navigation / left rail tracker
- Iteration chat ("make it more playful")

### Streaming JSON pattern
Use `claude-opus-4-6` with streaming. Parse partial JSON chunks as they arrive and update UI state field-by-field. The UI feels alive — each swatch, font, and word appears as Claude writes it.

### Website mockup rules (system prompt constraints)
- Start with `<!DOCTYPE html>`, include Tailwind CDN script in `<head>`
- Load brand fonts via a single Google Fonts `<link>` tag
- Apply colors ONLY as Tailwind arbitrary values: `bg-[#hex]`
- Apply fonts as: `font-['Font_Name']` (underscores for spaces)
- No external images, no JavaScript, no inline styles
- Required sections: nav, hero, 3-feature section, one more section (Claude's choice), footer
- Return ONLY the HTML — no explanation, no markdown, no code fences

### Input zones
- **Zone A:** Single textarea — "Describe your idea" (only required field)
- **Zone B:** Screenshot upload (up to 3 images, drag-and-drop, base64 to API) + Named brand chips [Stripe, Nike, Notion, Apple, Airbnb, Duolingo, Linear, Figma]
- **Zone C:** "I don't want it to feel like..." (single text field)

### UI principles
- Dark background `#0A0A0A` — makes colors pop
- Large generous whitespace, full-screen focus on what's generating
- Animate swatches sliding in (Tailwind `transition` + staggered delays)
- Heading font rendered at 64px minimum — immediately impressive
- No sidebars, no tabs

---

## Build Order

```
0:00 – 0:20   Scaffold: Next.js + Tailwind + .env.local setup
0:20 – 0:45   Brief input screen: textarea + vibe chips + named brand chips
0:45 – 1:00   Screenshot upload zone + base64 encoding + inspiration synthesis (Call 0)
1:00 – 1:30   Generation screen: streaming JSON → swatches, Google Fonts, identity card (Call 1)
1:30 – 2:00   Website mockup: streaming HTML → live iframe split-pane (Call 3)
2:00 – 2:40   Computer use: Playwright + Ideogram logo gen (Call 2)
2:40 – 3:00   Brand Kit assembly + polish + demo path test
```

**If running behind:** Skip screenshot upload (keep named brands — 10 lines of chips). Do website mockup before computer use. Timebox computer use to 40 min, use fallback logo PNG.

---

## Demo Prep

- Pre-baked brief: `"A fintech app for Gen Z that makes saving money feel good. Think: Robinhood meets YNAB but actually fun. Bold, clean, modern."`
- Test full flow 3x before presenting
- Have a static fallback screenshot of the complete brand kit if anything breaks live
- Pre-generate a "Vault" logo PNG as computer use fallback

---

## Agent Best Practices for Building This Project

When generating code for this project, follow these principles:

### Scaffold first, wire later
Create the full Next.js file structure before writing logic. Pages, API routes, and components should exist as stubs before any API integration begins.

### API routes for sensitive calls
All Claude API calls go through Next.js API routes — never call the Anthropic API from client components. `ANTHROPIC_API_KEY` is server-side only.

### Streaming architecture
Use the Vercel AI SDK or native `ReadableStream` + `Response` for streaming API routes. On the client, use `fetch` with a `ReadableStreamDefaultReader` to consume chunks incrementally.

### Partial JSON parsing
For Call 1 (brand generation), instruct Claude to emit valid JSON. Use a partial JSON parser (e.g. `partial-json` npm package) to extract fields as they stream in and update React state progressively.

### iframe srcdoc pattern
For the website mockup, accumulate the stream into a string ref and update `iframe.srcdoc` on each chunk. Do NOT use `dangerouslySetInnerHTML` — use the iframe sandbox to isolate execution.

### Computer use isolation
The Playwright browser instance in the API route must be launched fresh per request and closed after. Do not persist browser state between requests.

### Environment variables
```
ANTHROPIC_API_KEY=
```
Only this key is needed. Add to `.env.local`, never commit it.

### Component structure (suggested)
```
app/
  page.tsx                  # Brief input screen
  generate/page.tsx         # Live generation screen
  kit/page.tsx              # Brand Kit assembly screen
  api/
    brand/route.ts          # Call 1: streaming brand JSON
    mockup/route.ts         # Call 3: streaming HTML
    computer-use/route.ts   # Call 2: Playwright + Ideogram
    synthesize/route.ts     # Call 0: inspiration synthesis
components/
  BriefInput.tsx
  InspirationZone.tsx
  ColorSwatch.tsx
  TypographyPreview.tsx
  MockupPane.tsx
  BrandKit.tsx
  ComputerUsePanel.tsx
```

### Quality bar
The website mockup must look like a real YC startup landing page — real design decisions, not a filled-in template. The system prompt is the core investment: constrain quality and approach, not structure. Claude picks layout, section order, visual hierarchy based on brand DNA.
