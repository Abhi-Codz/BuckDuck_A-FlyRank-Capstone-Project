// Vite plugin: dev-only middleware for /api/ai/* endpoints.
// Mirrors the Vercel serverless function in /api/ai/insights.ts so the app
// works under `npm run dev` without the Vercel CLI.
import type { Plugin, ViteDevServer } from 'vite'
import { InsightsRequestSchema } from '../src/services/ai/schemas.js'
import { INSIGHTS_SYSTEM_PROMPT, buildInsightsUserPrompt } from '../src/services/ai/prompts.js'

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions'
const DEFAULT_MODEL = 'llama-3.3-70b-versatile'

function send(res: import('node:http').ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify(body))
}

export function apiDevPlugin(): Plugin {
  return {
    name: 'buckduck-api-dev',
    configureServer(server: ViteDevServer) {
      server.middlewares.use('/api/ai/insights', async (req, res) => {
        if (req.method !== 'POST') {
          return send(res, 405, { code: 'invalid', error: 'Use POST.' })
        }
        const apiKey = process.env.GROQ_API_KEY
        if (!apiKey) {
          return send(res, 500, {
            code: 'misconfigured',
            error:
              'GROQ_API_KEY is not set. Add it to .env.local to enable AI insights in dev, or use the deterministic fallback.',
          })
        }
        let raw = ''
        req.on('data', (chunk) => (raw += chunk))
        req.on('end', async () => {
          let body: unknown
          try {
            body = JSON.parse(raw)
          } catch {
            return send(res, 400, { code: 'invalid', error: 'Body must be JSON.' })
          }
          const parsed = InsightsRequestSchema.safeParse(body)
          if (!parsed.success) {
            return send(res, 400, { code: 'invalid', error: 'Request body did not match schema.' })
          }
          try {
            const r = await fetch(GROQ_URL, {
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
                  { role: 'user', content: buildInsightsUserPrompt(parsed.data) },
                ],
              }),
            })
            if (!r.ok) {
              return send(res, r.status === 429 ? 429 : 502, {
                code: r.status === 429 ? 'rate_limited' : 'upstream',
                error: `Groq returned ${r.status}`,
              })
            }
            const j: unknown = await r.json()
            const content = extractContent(j)
            if (typeof content !== 'string') {
              return send(res, 502, { code: 'invalid', error: 'Empty content from Groq' })
            }
            try {
              const parsedContent = JSON.parse(content)
              return send(res, 200, parsedContent)
            } catch {
              return send(res, 502, { code: 'invalid', error: 'Groq content was not JSON' })
            }
          } catch (err) {
            return send(res, 502, {
              code: 'upstream',
              error: err instanceof Error ? err.message : 'Upstream error',
            })
          }
        })
      })
    },
  }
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
