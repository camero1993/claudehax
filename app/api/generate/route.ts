import Anthropic from '@anthropic-ai/sdk'
import { buildGenerationPrompt } from '@/lib/prompts'
import { GenerateRequest } from '@/lib/types'

export const maxDuration = 60

export async function POST(request: Request) {
  const body: GenerateRequest = await request.json()
  const { system, userContent } = buildGenerationPrompt(body.brief, body.aestheticRead)

  const client = new Anthropic()
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
      }

      try {
        const anthropicStream = client.messages.stream({
          model: 'claude-opus-4-6',
          max_tokens: 1024,
          system,
          messages: [{ role: 'user', content: userContent }],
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
        send({ error: err instanceof Error ? err.message : 'Generation failed' })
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
