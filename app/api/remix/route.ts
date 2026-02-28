import Anthropic from '@anthropic-ai/sdk'
import { RemixRequest } from '@/lib/types'

export const maxDuration = 60

export async function POST(request: Request) {
  const { brandOutput, instruction }: RemixRequest = await request.json()

  const system = `You are modifying an existing brand identity. You will receive the current brand as JSON and a user instruction.
Return a COMPLETE modified BrandOutput JSON object. Only change what the user asks for — preserve everything else exactly.
Do NOT add markdown, code fences, or explanations. Return ONLY the JSON object.

The JSON must match this exact shape:
{
  "name": "string",
  "tagline": "string",
  "voice": "string",
  "palette": [
    { "role": "primary|secondary|accent|neutral|bg", "hex": "#hexcode", "name": "Color Name" }
  ],
  "typography": {
    "heading": { "family": "Google Font Name", "weight": "number" },
    "body": { "family": "Google Font Name", "weight": "number" }
  },
  "logoPrompt": "string",
  "websiteCopy": {
    "hero": "string",
    "sub": "string",
    "cta": "string",
    "features": ["string"]
  }
}`

  const userText = `Current brand identity:
${JSON.stringify(brandOutput, null, 2)}

User instruction: ${instruction}`

  const client = new Anthropic()
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        const anthropicStream = client.messages.stream({
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          system,
          messages: [{ role: 'user', content: [{ type: 'text', text: userText }] }],
        })

        let accumulated = ''

        for await (const chunk of anthropicStream) {
          if (
            chunk.type === 'content_block_delta' &&
            chunk.delta.type === 'text_delta'
          ) {
            accumulated += chunk.delta.text
            send({ chunk: chunk.delta.text })
          }
        }

        send({ done: true, full: accumulated })
      } catch (err) {
        send({ error: err instanceof Error ? err.message : 'Remix failed' })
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
