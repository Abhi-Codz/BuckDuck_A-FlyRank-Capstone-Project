import type { InsightsRequest, InsightsResponse } from './schemas'
import { InsightsResponseSchema } from './schemas'

export type AiErrorCode = 'misconfigured' | 'upstream' | 'invalid' | 'rate_limited' | 'unknown' | 'network'

export type InsightsFetchResult =
  | { ok: true; data: InsightsResponse; source: 'ai' | 'fallback' }
  | { ok: false; error: string; code: AiErrorCode }

const ENDPOINT = '/api/ai/insights'

const KNOWN_CODES: AiErrorCode[] = ['misconfigured', 'upstream', 'invalid', 'rate_limited', 'unknown']

export async function fetchInsights(
  req: InsightsRequest,
  options: { signal?: AbortSignal } = {},
): Promise<InsightsFetchResult> {
  let res: Response
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal: options.signal,
    })
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
      code: 'network',
    }
  }

  if (!res.ok) {
    let code: AiErrorCode = 'unknown'
    let error = `Request failed (${res.status})`
    try {
      const body = (await res.json()) as { code?: string; error?: string }
      if (body.code && (KNOWN_CODES as string[]).includes(body.code)) {
        code = body.code as AiErrorCode
      }
      if (body.error) error = body.error
    } catch {
      // ignore
    }
    return { ok: false, error, code }
  }

  let json: unknown
  try {
    json = await res.json()
  } catch {
    return { ok: false, error: 'Invalid JSON from server', code: 'invalid' }
  }

  const parsed = InsightsResponseSchema.safeParse(json)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'AI response did not match expected schema',
      code: 'invalid',
    }
  }
  return { ok: true, data: parsed.data, source: 'ai' }
}

/**
 * Deterministic fallback: produces a useful, specific insight purely from the
 * aggregated data. Used when the AI is unavailable, rate-limited, or returns
 * an invalid response. This keeps the feature useful even without a server.
 */
export function buildFallbackInsights(req: InsightsRequest): InsightsResponse {
  const insights: InsightsResponse['insights'] = []

  // 1. Month-over-month headline.
  if (req.monthOverMonthRatio !== null && Math.abs(req.monthOverMonthRatio) >= 0.1) {
    if (req.monthOverMonthRatio > 0) {
      const extra = Math.max(0, req.currentMonthSpending - req.lastMonthSpending)
      const top = [...req.categoryBreakdown]
        .map((c) => ({ ...c, delta: c.thisMonth - c.lastMonth }))
        .filter((c) => c.delta > 0)
        .sort((a, b) => b.delta - a.delta)[0]
      insights.push({
        title: `Spending up ${(req.monthOverMonthRatio * 100).toFixed(0)}% vs last month`,
        category: (top?.category as InsightsResponse['insights'][number]['category']) ?? 'General',
        severity: req.monthOverMonthRatio > 0.25 ? 'warning' : 'info',
        explanation: `You spent about ${req.currency}${extra.toFixed(0)} more this month than last. ${
          top
            ? `Most of that came from ${top.category} (${req.currency}${top.delta.toFixed(0)} more).`
            : ''
        }`,
        recommendation: `Review the past two weeks of ${top?.category ?? 'your top categories'} and pick one subscription or habit you'd be comfortable pausing.`,
        estimatedImpact: `${req.currency}${Math.round(extra * 0.3)}/month`,
      })
    } else {
      const saved = Math.max(0, req.lastMonthSpending - req.currentMonthSpending)
      insights.push({
        title: `Spending down ${Math.abs(req.monthOverMonthRatio * 100).toFixed(0)}% vs last month`,
        category: 'General',
        severity: 'positive',
        explanation: `You spent about ${req.currency}${saved.toFixed(0)} less this month than last. Whatever you did differently, it's working.`,
        recommendation: `Keep going. If the lower spend was deliberate, consider routing the difference straight into your savings goal.`,
        estimatedImpact: `${req.currency}${Math.round(saved)}/month`,
      })
    }
  }

  // 2. Top-spending category with budget pressure.
  const top = req.categoryBreakdown[0]
  if (top && top.thisMonth > 0) {
    const budget = req.budgetWarnings.find((b) => b.category === top.category)
    if (budget && budget.percentUsed >= 0.75) {
      insights.push({
        title:
          budget.percentUsed >= 1
            ? `${top.category} budget exceeded`
            : `${top.category} budget at ${(budget.percentUsed * 100).toFixed(0)}%`,
        category: top.category as InsightsResponse['insights'][number]['category'],
        severity: budget.percentUsed >= 1 ? 'warning' : 'info',
        explanation: `You've spent ${req.currency}${budget.spent.toFixed(0)} of a ${req.currency}${budget.limit.toFixed(0)} ${top.category.toLowerCase()} budget this month.`,
        recommendation: `Try holding non-essential ${top.category.toLowerCase()} spending for the rest of the month, or roll any surplus from another category into this one.`,
        estimatedImpact: `${req.currency}${Math.round(budget.limit * 0.1)}/month`,
      })
    } else if (top.thisMonth > req.lastMonthSpending * 1.2 && top.lastMonth > 0) {
      const extra = top.thisMonth - top.lastMonth
      insights.push({
        title: `${top.category} spending trending up`,
        category: top.category as InsightsResponse['insights'][number]['category'],
        severity: 'info',
        explanation: `${top.category} is up ${req.currency}${extra.toFixed(0)} vs last month (${req.currency}${top.lastMonth.toFixed(0)} → ${req.currency}${top.thisMonth.toFixed(0)}).`,
        recommendation: `Look at the last 5 ${top.category.toLowerCase()} transactions and decide which one you'd skip next time.`,
        estimatedImpact: `${req.currency}${Math.round(extra * 0.3)}/month`,
      })
    }
  }

  // 3. Income vs spending sanity.
  if (req.totalIncomeThisMonth > 0 && req.currentMonthSpending > req.totalIncomeThisMonth * 1.1) {
    insights.push({
      title: 'Spending above income this month',
      category: 'General',
      severity: 'warning',
      explanation: `You've spent ${req.currency}${req.currentMonthSpending.toFixed(0)} against ${req.currency}${req.totalIncomeThisMonth.toFixed(0)} of income so far this month.`,
      recommendation: `Identify the single biggest non-essential expense this month and move that amount to savings instead.`,
      estimatedImpact: `${req.currency}${Math.round(req.currentMonthSpending - req.totalIncomeThisMonth)}/month`,
    })
  }

  if (insights.length === 0) {
    insights.push({
      title: 'Spending looks steady',
      category: 'General',
      severity: 'info',
      explanation: `Your total spending (${req.currency}${req.currentMonthSpending.toFixed(0)}) is close to last month and no category is in the red.`,
      recommendation: `A good month to set a slightly tighter target on your largest category, or to add a small automatic transfer to your savings goal.`,
      estimatedImpact: `${req.currency}${Math.round(req.currentMonthSpending * 0.05)}/month`,
    })
  }

  return { insights: insights.slice(0, 3) }
}
