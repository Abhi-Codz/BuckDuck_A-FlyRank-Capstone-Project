import { z } from 'zod'

/** Single insight the AI can produce. Bounded so the UI can render it safely. */
export const InsightSchema = z.object({
  title: z.string().min(3).max(80),
  category: z.enum([
    'Food',
    'Shopping',
    'Transport',
    'Entertainment',
    'Bills',
    'Education',
    'Healthcare',
    'Income',
    'Other',
    'General',
  ]),
  severity: z.enum(['info', 'positive', 'warning']),
  explanation: z.string().min(10).max(400),
  recommendation: z.string().min(10).max(400),
  estimatedImpact: z.string().min(1).max(60),
})
export type Insight = z.infer<typeof InsightSchema>

export const InsightsResponseSchema = z.object({
  insights: z.array(InsightSchema).min(1).max(5),
})
export type InsightsResponse = z.infer<typeof InsightsResponseSchema>

/**
 * Shape of the request body sent to the AI route. We send *aggregated* data
 * only — no raw merchant strings, no amounts attached to specific dates.
 */
export const InsightsRequestSchema = z.object({
  currency: z.string().min(1).max(5).default('₹'),
  currentMonth: z.string().regex(/^\d{4}-\d{2}$/),
  currentMonthSpending: z.number().nonnegative(),
  lastMonthSpending: z.number().nonnegative(),
  monthOverMonthRatio: z.number().nullable(),
  categoryBreakdown: z
    .array(
      z.object({
        category: z.string(),
        thisMonth: z.number().nonnegative(),
        lastMonth: z.number().nonnegative(),
      }),
    )
    .max(20),
  budgetWarnings: z
    .array(
      z.object({
        category: z.string(),
        limit: z.number().positive(),
        spent: z.number().nonnegative(),
        percentUsed: z.number().nonnegative(),
      }),
    )
    .max(20),
  totalIncomeThisMonth: z.number().nonnegative(),
})
export type InsightsRequest = z.infer<typeof InsightsRequestSchema>

/** Possible error shapes the server can return. */
export const AiErrorSchema = z.object({
  error: z.string(),
  code: z.enum(['misconfigured', 'upstream', 'invalid', 'rate_limited', 'unknown']),
})
export type AiError = z.infer<typeof AiErrorSchema>
