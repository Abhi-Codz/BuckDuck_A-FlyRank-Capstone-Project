import { useCallback, useState } from 'react'
import { useAppData, appActions } from '../hooks/useAppData'
import {
  getBudgetUsage,
  getCategoryTotals,
  getMonthlyIncome,
  getMonthlySpending,
  getMonthOverMonth,
} from '../utils/calculations'
import { currentMonth, formatMoney } from '../utils/format'
import { buildFallbackInsights, fetchInsights, type InsightsFetchResult } from '../services/ai/client'
import type { InsightsRequest, InsightsResponse } from '../services/ai/schemas'
import { Button, Card, ErrorBanner, NoteBanner, Pill, Spinner } from '../components/ui/primitives'

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; data: InsightsResponse; source: 'ai' | 'fallback' }
  | { kind: 'error'; message: string }

export function InsightsPage() {
  const { data, dispatch } = useAppData()
  const [state, setState] = useState<State>({ kind: 'idle' })
  const [feedback, setFeedback] = useState<string | null>(null)

  const buildRequest = useCallback((): InsightsRequest => {
    const month = currentMonth()
    const thisTotals = getCategoryTotals(data.transactions, month)
    const lastMonth = getMonthOverMonth(data.transactions, month).lastMonth
    const lastTotals = getCategoryTotals(data.transactions, lastMonth)
    const mom = getMonthOverMonth(data.transactions, month)
    const usage = getBudgetUsage(data.transactions, data.budgets, month)
    return {
      currency: '₹',
      currentMonth: month,
      currentMonthSpending: getMonthlySpending(data.transactions, month),
      lastMonthSpending: getMonthlySpending(data.transactions, lastMonth),
      monthOverMonthRatio: mom.changeRatio,
      categoryBreakdown: thisTotals.map((c) => {
        const prev = lastTotals.find((l) => l.category === c.category)
        return {
          category: c.category,
          thisMonth: c.total,
          lastMonth: prev?.total ?? 0,
        }
      }),
      budgetWarnings: usage
        .filter((u) => u.percentUsed >= 0.5)
        .map((u) => ({
          category: u.budget.category,
          limit: u.budget.limit,
          spent: u.spent,
          percentUsed: u.percentUsed,
        })),
      totalIncomeThisMonth: getMonthlyIncome(data.transactions, month),
    }
  }, [data])

  async function run() {
    setFeedback(null)
    setState({ kind: 'loading' })
    const req = buildRequest()
    const result: InsightsFetchResult = await fetchInsights(req)
    if (result.ok) {
      setState({ kind: 'success', data: result.data, source: result.source })
      return
    }
    // Network or upstream failure — fall back deterministically.
    const fallback = buildFallbackInsights(req)
    if (result.code === 'misconfigured') {
      // Show fallback but with a clear note that AI wasn't called.
      setState({ kind: 'success', data: fallback, source: 'fallback' })
      setFeedback(
        'AI insights are not configured on this server (no GROQ_API_KEY). Showing a built-in analysis based on your data instead.',
      )
    } else if (result.code === 'rate_limited') {
      setState({ kind: 'success', data: fallback, source: 'fallback' })
      setFeedback('The AI is rate-limited right now. Showing a built-in analysis instead.')
    } else {
      setState({ kind: 'error', message: result.error })
    }
  }

  if (data.transactions.length === 0) {
    return (
      <div>
        <PageHeader title="AI Insights" subtitle="Possible patterns and suggestions evaluated from your REAL data." />
        <Card>
          <div style={{ textAlign: 'center', padding: 'var(--space-6)', color: 'var(--color-text-muted)' }}>
            <p style={{ marginBottom: 'var(--space-4)' }}>
              Insights are generated from your transactions. Load demo data or import a CSV first.
            </p>
            <Button onClick={() => dispatch(appActions.loadDemo())}>Load demo data</Button>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="AI Insights"
        subtitle="Possible patterns and suggestions evaluated from your REAL data. Certainly NOT investment advice."
        right={
          <Button onClick={run} disabled={state.kind === 'loading'}>
            {state.kind === 'loading' ? <Spinner label="Thinking…" /> : 'Get insights'}
          </Button>
        }
      />

      {state.kind === 'idle' && (
        <Card>
          <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-3)' }}>
            Click <strong>Get insights</strong> to analyse this month's spending. We send <em>aggregated </em>
            numbers (totals per category, month-over-month, budget status) to the AI - never raw
            merchant strings or transaction dates.
          </p>
          <p style={{ color: 'var(--color-text-muted)' }}>
            If perhaps, the AI is unavailable, BuckDuck still furnishes  you with a built-in analysis based on the same rules.
          </p>
        </Card>
      )}

      {state.kind === 'error' && (
        <Card>
          <ErrorBanner message={`Couldn't reach the AI: ${state.message}`} />
        </Card>
      )}

      {state.kind === 'success' && (
        <>
          {feedback && (
            <div style={{ marginBottom: 'var(--space-3)' }}>
              <NoteBanner message={feedback} />
            </div>
          )}
          {state.source === 'fallback' && !feedback && (
            <div style={{ marginBottom: 'var(--space-3)' }}>
              <Pill tone="info">Built-in analysis (AI unavailable)</Pill>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {state.data.insights.map((ins, i) => (
              <Card key={i} ariaLabel={`Insight: ${ins.title}`}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 'var(--space-3)',
                    marginBottom: 'var(--space-2)',
                    flexWrap: 'wrap',
                  }}
                >
                  <SeverityPill severity={ins.severity} />
                  <Pill tone="neutral">{ins.category}</Pill>
                  <h3 style={{ fontSize: 'var(--text-lg)', flex: 1, minWidth: '200px' }}>{ins.title}</h3>
                  <Pill tone="brand">{ins.estimatedImpact}</Pill>
                </div>
                <p style={{ color: 'var(--color-text)', marginBottom: 'var(--space-3)' }}>{ins.explanation}</p>
                <div
                  style={{
                    background: 'var(--color-brand-soft)',
                    padding: 'var(--space-3) var(--space-4)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-brand)',
                    fontSize: 'var(--text-sm)',
                  }}
                >
                  <strong>Try:</strong> {ins.recommendation}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <div style={{ marginTop: 'var(--space-6)' }}>
        <Card>
          <h4 style={{ marginBottom: 'var(--space-2)' }}>Now, what the AI actually sees?</h4>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
            Only aggregated numbers: total spend, category totals, budget utilisation, and a
            month-over-month ratio. Conclusively, the AI never sees merchant names, specific dates, or anything
            that could identify a single transaction.
          </p>
          <details style={{ marginTop: 'var(--space-3)' }}>
            <summary style={{ cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
              Show the exact request payload
            </summary>
            <pre
              style={{
                marginTop: 'var(--space-2)',
                background: 'var(--color-surface-2)',
                padding: 'var(--space-3)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-xs)',
                overflow: 'auto',
              }}
            >
              {JSON.stringify(buildRequest(), null, 2)}
            </pre>
          </details>
        </Card>
      </div>

      <div style={{ display: 'none' }}>{formatMoney(0)}</div>
    </div>
  )
}

function SeverityPill({ severity }: { severity: 'info' | 'positive' | 'warning' }) {
  if (severity === 'positive') return <Pill tone="success">Positive</Pill>
  if (severity === 'warning') return <Pill tone="warning">Heads up</Pill>
  return <Pill tone="info">Info</Pill>
}

function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 'var(--space-6)',
        gap: 'var(--space-4)',
        flexWrap: 'wrap',
      }}
    >
      <div>
        <h1 style={{ marginBottom: 'var(--space-1)' }}>{title}</h1>
        {subtitle && <p style={{ color: 'var(--color-text-muted)' }}>{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}
