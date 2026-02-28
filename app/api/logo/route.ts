import { generateLogo } from '@/lib/ideogram'
import { LogoRequest, LogoStatusEvent } from '@/lib/types'

export const maxDuration = 60

export async function POST(request: Request) {
  const body: LogoRequest = await request.json()
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: LogoStatusEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      }

      try {
        const logoUrl = await generateLogo(
          {
            logoPrompt: body.logoPrompt,
            brandName: body.brandName,
            palette: body.palette,
          },
          (message) => send({ type: 'status', message })
        )
        send({ type: 'complete', logoUrl })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Logo generation failed'
        console.error('[/api/logo]', err)
        send({ type: 'error', message })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}
