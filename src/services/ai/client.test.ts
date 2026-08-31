import { describe, expect, it } from 'vitest'
import { buildFallbackInsights, type InsightsFetchResult } from './client'
import { InsightsResponseSchema, type InsightsRequest } from './schemas'

const baseRequest: InsightsRequest = {
  currency: '₹',
  currentMonth: '2026-08',
  currentMonthSpending: 5000,
  lastMonthSpending: 4000,
  monthOverMonthRatio: 0.25,
  categoryBreakdown: [
    { category: 'Food', thisMonth: 3000, lastMonth: 1500 },
    { category: 'Transport', thisMonth: 1000, lastMonth: 1500 },
    { category: 'Bills', thisMonth: 1000, lastMonth: 1000 },
  ],
  budgetWarnings: [
    { category: 'Food', limit: 2500, spent: 3000, percentUsed: 1.2 },
  ],
  totalIncomeThisMonth: 10000,
}

describe('buildFallbackInsights', () => {
  it('returns 1–3 insights with valid structure', () => {
    const r = buildFallbackInsights(baseRequest)
    const parsed = InsightsResponseSchema.safeParse(r)
    expect(parsed.success).toBe(true)
    expect(r.insights.length).toBeGreaterThanOrEqual(1)
    expect(r.insights.length).toBeLessThanOrEqual(3)
  })

  it('emits a positive insight when spending is meaningfully down', () => {
    const r = buildFallbackInsights({
      ...baseRequest,
      currentMonthSpending: 2000,
      lastMonthSpending: 5000,
      monthOverMonthRatio: -0.6,
    })
    expect(r.insights.some((i) => i.severity === 'positive')).toBe(true)
  })

  it('emits a warning when spending is above income', () => {
    const r = buildFallbackInsights({
      ...baseRequest,
      currentMonthSpending: 15000,
      totalIncomeThisMonth: 10000,
      monthOverMonthRatio: null,
    })
    expect(r.insights.some((i) => i.severity === 'warning')).toBe(true)
  })

  it('falls back to a steady-state insight when nothing else applies', () => {
    const r = buildFallbackInsights({
      currency: '₹',
      currentMonth: '2026-08',
      currentMonthSpending: 2000,
      lastMonthSpending: 2000,
      monthOverMonthRatio: 0,
      categoryBreakdown: [{ category: 'Food', thisMonth: 2000, lastMonth: 2000 }],
      budgetWarnings: [],
      totalIncomeThisMonth: 5000,
    })
    expect(r.insights).toHaveLength(1)
    expect(r.insights[0]?.severity).toBe('info')
  })
})

describe('fetchInsights (mocked fetch)', () => {
  it('returns the AI response when the server returns valid JSON', async () => {
    const fakeResponse = {
      insights: [
        {
          title: 'Food is up',
          category: 'Food',
          severity: 'info',
          explanation: 'You spent more on food this month than last.',
          recommendation: 'Try cooking 2 more meals at home.',
          estimatedImpact: '₹500/month',
        },
      ],
    }
    const original = globalThis.fetch
    globalThis.fetch = (async () =>
      new Response(JSON.stringify(fakeResponse), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })) as unknown as typeof fetch

    const { fetchInsights } = await import('./client')
    const r: InsightsFetchResult = await fetchInsights(baseRequest)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.source).toBe('ai')
    expect(r.data.insights[0]?.title).toBe('Food is up')

    globalThis.fetch = original
  })

  it('returns an error when the server returns invalid JSON', async () => {
    const original = globalThis.fetch
    globalThis.fetch = (async () =>
      new Response('not json', { status: 200 })) as unknown as typeof fetch

    const { fetchInsights } = await import('./client')
    const r = await fetchInsights(baseRequest)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('invalid')

    globalThis.fetch = original
  })

  it('returns network error when fetch throws', async () => {
    const original = globalThis.fetch
    globalThis.fetch = (async () => {
      throw new Error('boom')
    }) as unknown as typeof fetch

    const { fetchInsights } = await import('./client')
    const r = await fetchInsights(baseRequest)
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('network')

    globalThis.fetch = original
  })
})
