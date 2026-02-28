// ── Wizard Step ───────────────────────────────────────────────────
export enum Step {
  Brief     = 0,
  Aesthetic = 1,
  Generate  = 2,
  Studio    = 3,
  BrandKit  = 4,
}

// ── Brief (Step 0 inputs) ─────────────────────────────────────────
export interface UploadedImage {
  name: string
  mediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'
  base64Data: string   // raw base64, no data: prefix
  previewUrl: string   // full data URL for <img src>
}

export interface BrandBrief {
  description: string
  inspirationImages: UploadedImage[]
  namedBrands: string[]
  avoids: string
}

// ── Aesthetic Read (Step 1, from /api/synthesize) ─────────────────
export interface AestheticRead {
  aestheticRead: string   // 2-3 sentence direction statement
  signals: string[]       // ["technical precision", "dark UI", ...]
}

// ── Brand Output (Step 2, from /api/generate streaming) ──────────
export interface ColorSwatch {
  role: 'primary' | 'secondary' | 'accent' | 'neutral' | 'bg'
  hex: string
  name: string
}

export interface TypographySpec {
  family: string   // Google Fonts family, e.g. "Space Grotesk"
  weight: string   // CSS font-weight, e.g. "700"
}

export interface WebsiteCopy {
  hero: string
  sub: string
  cta: string
  features: string[]
}

export interface BrandOutput {
  name: string
  tagline: string
  voice: string
  palette: ColorSwatch[]
  typography: {
    heading: TypographySpec
    body: TypographySpec
  }
  logoPrompt: string
  websiteCopy: WebsiteCopy
}

// Partial version used during streaming — every field optional
export type PartialBrandOutput = Partial<{
  name: string
  tagline: string
  voice: string
  palette: Partial<ColorSwatch>[]
  typography: Partial<{
    heading: Partial<TypographySpec>
    body: Partial<TypographySpec>
  }>
  logoPrompt: string
  websiteCopy: Partial<WebsiteCopy>
}>

// ── Global Wizard State ───────────────────────────────────────────
export interface WizardState {
  step: Step
  brief: BrandBrief
  aestheticRead: AestheticRead | null
  brandOutput: BrandOutput | null
  partialBrandOutput: PartialBrandOutput
  mockupHtml: string
  logoUrl: string | null
  logoStatus: string[]   // activity log messages from logo generation
  isLoading: boolean
  error: string | null
}

// ── Reducer Actions ───────────────────────────────────────────────
export type WizardAction =
  | { type: 'SET_STEP'; payload: Step }
  | { type: 'SET_BRIEF'; payload: Partial<BrandBrief> }
  | { type: 'SET_AESTHETIC_READ'; payload: AestheticRead }
  | { type: 'SET_PARTIAL_BRAND'; payload: PartialBrandOutput }
  | { type: 'SET_BRAND_OUTPUT'; payload: BrandOutput }
  | { type: 'APPEND_HTML_CHUNK'; payload: string }
  | { type: 'SET_LOGO_URL'; payload: string }
  | { type: 'APPEND_LOGO_STATUS'; payload: string }
  | { type: 'RESET_MOCKUP_HTML' }
  | { type: 'SET_MOCKUP_HTML'; payload: string }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }

// ── API Request Shapes ────────────────────────────────────────────
export interface SynthesizeRequest {
  brief: BrandBrief
}

export interface GenerateRequest {
  brief: BrandBrief
  aestheticRead: AestheticRead | null
}

export interface MockupRequest {
  brandOutput: BrandOutput
  instructions?: string
  logoUrl?: string
}

export interface RemixRequest {
  brandOutput: BrandOutput
  instruction: string
}

export interface LogoRequest {
  logoPrompt: string
  brandName: string
  palette: ColorSwatch[]
}

// SSE events streamed from /api/logo
export type LogoStatusEvent =
  | { type: 'status'; message: string }
  | { type: 'complete'; logoUrl: string }
  | { type: 'error'; message: string }
