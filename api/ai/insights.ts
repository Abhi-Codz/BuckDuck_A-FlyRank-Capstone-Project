import type { VercelRequest, VercelResponse } from '@vercel/node'
import { z } from 'zod'
import {
  InsightsRequestSchema,
  InsightsResponseSchema,
  type InsightsRequest,
  type InsightsResponse,
} from '../../src/services/ai/schemas'
import { INSIGHTS_SYSTEM_PROMPT, buildInsightsUserPrompt } from '../../src/services/ai/prompts'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_MODEL = 'llama-3.3-70b-versatile'

function sendError(
  res: VercelResponse,
  status: number,
  code: 'misconfigured' | 'upstream' | 'invalid' | 'rate_limited' | 'unknown',
  error: string,
) {
  res.status(status).json({ code, error })
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return sendError(res, 405, 'invalid', 'Use POST.')
  }

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) {
    return sendError(res, 500, 'misconfigured', 'GROQ_API_KEY is not configured on the server.')
  }

  const parsed = InsightsRequestSchema.safeParse(req.body)
  if (!parsed.success) {
    return sendError(res, 400, 'invalid', 'Request body did not match the expected schema.')
  }
  const body: InsightsRequest = parsed.data

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 25_000)
  let groqRes: Response
  try {
    groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL ?? DEFAULT_MODEL,
        temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: INSIGHTS_SYSTEM_PROMPT },
          { role: 'user', content: buildInsightsUserPrompt(body) },
        ],
      }),
      signal: controller.signal,
    })
  } catch (err) {
    clearTimeout(timeout)
    const msg = err instanceof Error ? err.message : 'Upstream request failed'
    return sendError(res, 502, 'upstream', msg)
  }
  clearTimeout(timeout)

  if (groqRes.status === 429) {
    return sendError(res, 429, 'rate_limited', 'The AI provider is currently rate-limited. Try again in a minute.')
  }
  if (!groqRes.ok) {
    const text = await groqRes.text().catch(() => '')
    return sendError(
      res,
      502,
      'upstream',
      `AI provider returned ${groqRes.status}${text ? `: ${text.slice(0, 200)}` : ''}`,
    )
  }

  let rawJson: unknown
  try {
    rawJson = await groqRes.json()
  } catch {
    return sendError(res, 502, 'upstream', 'AI provider returned non-JSON.')
  }

  const content = extractContent(rawJson)
  if (!content) {
    return sendError(res, 502, 'invalid', 'AI response had no message content.')
  }

  let parsedContent: unknown
  try {
    parsedContent = JSON.parse(content)
  } catch {
    return sendError(res, 502, 'invalid', 'AI content was not valid JSON.')
  }

  const validated = InsightsResponseSchema.safeParse(parsedContent)
  if (!validated.success) {
    return sendError(res, 502, 'invalid', 'AI response did not match the required schema.')
  }

  const response: InsightsResponse = validated.data
  res.status(200).json(response)
}

function extractContent(rawJson: unknown): string | null {
  if (!rawJson || typeof rawJson !== 'object') return null
  const choices = (rawJson as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) return null
  const first = choices[0]
  if (!first || typeof first !== 'object') return null
  const message = (first as { message?: unknown }).message
  if (!message || typeof message !== 'object') return null
  const content = (message as { content?: unknown }).content
  if (typeof content !== 'string') return null
  return content.trim()
}

// Type-only import to keep zod reference live in the bundle.
type _Z = z.infer<typeof InsightsResponseSchema>
