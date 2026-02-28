import Anthropic from '@anthropic-ai/sdk'
import { buildSynthesisPrompt } from '@/lib/prompts'
import { SynthesizeRequest } from '@/lib/types'

export async function POST(request: Request) {
  try {
    const body: SynthesizeRequest = await request.json()
    const { system, userContent } = buildSynthesisPrompt(body.brief)

    const client = new Anthropic()

    const message = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 512,
      system,
      messages: [{ role: 'user', content: userContent }],
    })

    const raw = message.content[0].type === 'text' ? message.content[0].text : ''

    // Strip markdown code fences if present
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
    const parsed = JSON.parse(cleaned)

    return Response.json(parsed)
  } catch (error) {
    console.error('[/api/synthesize]', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
