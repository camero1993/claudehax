import Anthropic from '@anthropic-ai/sdk'

export async function POST(request: Request) {
  try {
    const { description } = await request.json()

    const client = new Anthropic()

    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      system: `You are a brand strategist. Given a product/brand description, suggest:
1. Five vibe/aesthetic words that would suit this specific type of brand (not generic words — tailored to the industry and audience)
2. Five real, well-known brands in the same or adjacent category that the user could draw visual/tonal inspiration from. For each brand, include a 5-word reason why.

Return ONLY valid JSON, no markdown, no explanation:
{
  "vibes": ["word1", "word2", "word3", "word4", "word5"],
  "brands": [
    { "name": "Brand", "reason": "Known for clean minimalism" },
    { "name": "Brand", "reason": "Bold color and energy" }
  ]
}`,
      messages: [{ role: 'user', content: description }],
    })

    const raw = message.content[0].type === 'text' ? message.content[0].text : ''
    const cleaned = raw.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim()
    return Response.json(JSON.parse(cleaned))
  } catch (error) {
    console.error('[/api/suggest]', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Suggestion failed' },
      { status: 500 }
    )
  }
}
