import type { InsightsRequest } from './schemas.js'

/**
 * System prompt for the spending-insight job. Defines role, constraints, and
 * the exact JSON shape we expect back.
 */
export const INSIGHTS_SYSTEM_PROMPT = `You are a careful, non-judgmental personal-finance analyst. Your job is to read a user's aggregated monthly spending data and surface 1 to 3 specific, grounded insights.

Strict rules:
- Base every claim on the numbers provided. Never invent amounts, merchants, or transactions.
- Do not give investment, tax, or professional financial advice.
- Do not use moralising language ("you should", "bad habit"). Use neutral phrasing like "this month you spent..." and "one option is...".
- Be specific. Reference exact categories and amounts.
- Keep each insight concise: title <= 60 chars, explanation <= 280 chars, recommendation <= 280 chars.
- If month-over-month is not meaningful (e.g. last month was 0), say so explicitly.
- Identify the largest *change* between months, not just the largest category.

Return JSON only, matching this exact schema:
{
  "insights": [
    {
      "title": string,
      "category": "Food" | "Shopping" | "Transport" | "Entertainment" | "Bills" | "Education" | "Healthcare" | "Income" | "Other" | "General",
      "severity": "info" | "positive" | "warning",
      "explanation": string,
      "recommendation": string,
      "estimatedImpact": string
    }
  ]
}

Severity guide:
- "warning" — spending materially above last month (>15%) or a budget is past 90%
- "positive" — spending down materially vs last month, or a category is meaningfully under budget
- "info" — otherwise

Currency: the user sees amounts as <CURRENCY>. Use that symbol in estimatedImpact (e.g. "₹500/month").`

export function buildInsightsUserPrompt(req: InsightsRequest): string {
  const momPct =
    req.monthOverMonthRatio === null
      ? 'n/a (no spending last month)'
      : `${(req.monthOverMonthRatio * 100).toFixed(1)}%`

  const catLines = req.categoryBreakdown
    .filter((c: { thisMonth: number; lastMonth: number }) => c.thisMonth > 0 || c.lastMonth > 0)
    .map(
      (c: { category: string; thisMonth: number; lastMonth: number }) =>
        `- ${c.category}: this month ${req.currency}${c.thisMonth.toFixed(0)}, last month ${req.currency}${c.lastMonth.toFixed(0)}`,
    )
    .join('\n')

  const budgetLines =
    req.budgetWarnings.length === 0
      ? 'None'
      : req.budgetWarnings
          .map(
            (b: { category: string; limit: number; spent: number; percentUsed: number }) =>
              `- ${b.category}: limit ${req.currency}${b.limit.toFixed(0)}, spent ${req.currency}${b.spent.toFixed(0)} (${(b.percentUsed * 100).toFixed(0)}%)`,
          )
          .join('\n')

  return `Here is the user's aggregated spending data.

Current month: ${req.currentMonth}
Total spending this month: ${req.currency}${req.currentMonthSpending.toFixed(0)}
Total spending last month: ${req.currency}${req.lastMonthSpending.toFixed(0)}
Month-over-month change: ${momPct}
Total income this month: ${req.currency}${req.totalIncomeThisMonth.toFixed(0)}

Category breakdown (this month vs last month):
${catLines || 'No expenses in either month.'}

Budget warnings (current month):
${budgetLines}

Return up to 3 insights. Be concrete, brief, and based only on these numbers.`
}
