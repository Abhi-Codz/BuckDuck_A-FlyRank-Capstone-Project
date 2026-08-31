import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAppData, appActions } from '../hooks/useAppData'
import {
  getBudgetUsage,
  getCategoryTotals,
  getCurrentBalance,
  getMonthlySpending,
  getMonthOverMonth,
  getRecentTransactions,
  getSavingsProgress,
} from '../utils/calculations'
import { currentMonth, formatMoney, formatDate, percent } from '../utils/format'
import { CATEGORY_META } from '../data/categories'
import { Button, Card, EmptyState, Pill, ProgressBar } from '../components/ui/primitives'

export function DashboardPage() {
  const { data, hasAnyData, dispatch } = useAppData()
  const month = currentMonth()

  const balance = useMemo(() => getCurrentBalance(data.transactions), [data.transactions])
  const monthSpend = useMemo(() => getMonthlySpending(data.transactions, month), [data.transactions, month])
  const mom = useMemo(() => getMonthOverMonth(data.transactions, month), [data.transactions, month])
  const categoryTotals = useMemo(() => getCategoryTotals(data.transactions, month), [data.transactions, month])
  const budgetUsage = useMemo(
    () => getBudgetUsage(data.transactions, data.budgets, month),
    [data.transactions, data.budgets, month],
  )
  const recent = useMemo(() => getRecentTransactions(data.transactions, 6), [data.transactions])
  const savingsProgress = useMemo(
    () => data.savingsGoals.map((g) => getSavingsProgress(g)),
    [data.savingsGoals],
  )

  if (!hasAnyData) {
    return (
      <div>
        <PageHeader title="Dashboard" subtitle="Track your expenditure this month." />
        <EmptyState
          title="See BuckDuck in action"
          body="Load a realistic 3-month demo dataset (UPI-style transactions, budgets, and a savings goal) to explore the app. You can clear it any time from Settings."
          action={
            <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Button onClick={() => dispatch(appActions.loadDemo())} size="lg">
                Load demo data
              </Button>
              <Button variant="secondary" size="lg" onClick={() => (window.location.href = '/settings')}>
                Import CSV instead
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Track your expenditure this month."
        right={
          data.isDemoData ? (
            <Pill tone="warning">Demo data</Pill>
          ) : (
            <Pill tone="success">Live data</Pill>
          )
        }
      />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-4)',
        }}
      >
        <Card>
          <CardLabel>Current balance</CardLabel>
          <div
            style={{
              fontSize: 'var(--text-3xl)',
              fontWeight: 700,
              color: balance < 0 ? 'var(--color-danger)' : 'var(--color-text)',
            }}
          >
            {formatMoney(balance)}
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-1)' }}>
            Across {data.transactions.length} transactions
          </div>
        </Card>

        <Card>
          <CardLabel>Spent this month</CardLabel>
          <div style={{ fontSize: 'var(--text-3xl)', fontWeight: 700 }}>{formatMoney(monthSpend)}</div>
          <div
            style={{
              fontSize: 'var(--text-sm)',
              marginTop: 'var(--space-1)',
              color:
                mom.direction === 'down'
                  ? 'var(--color-success)'
                  : mom.direction === 'up'
                  ? 'var(--color-danger)'
                  : 'var(--color-text-muted)',
            }}
          >
            {mom.direction === 'up' && '↑ '}
            {mom.direction === 'down' && '↓ '}
            {mom.changeRatio === null
              ? 'No comparison yet'
              : `${Math.abs(mom.changeRatio * 100).toFixed(1)}% vs last month`}
          </div>
        </Card>

        <Card>
          <CardLabel>Top category</CardLabel>
          {categoryTotals[0] ? (
            <>
              <div style={{ fontSize: 'var(--text-3xl)', fontWeight: 700 }}>
                {formatMoney(categoryTotals[0].total)}
              </div>
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)', marginTop: 'var(--space-1)' }}>
                {categoryTotals[0].category} this month
              </div>
            </>
          ) : (
            <div style={{ color: 'var(--color-text-muted)' }}>No expenses yet this month.</div>
          )}
        </Card>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-4)',
          marginBottom: 'var(--space-4)',
        }}
      >
        <Card ariaLabel="Spending by category">
          <SectionTitle title="Spending by category" right={<Link to="/transactions" style={{ fontSize: 'var(--text-sm)' }}>View all</Link>} />
          {categoryTotals.length === 0 ? (
            <div style={{ color: 'var(--color-text-muted)', padding: 'var(--space-4) 0' }}>
              No expenses recorded this month.
            </div>
          ) : (
            <CategoryList totals={categoryTotals} totalSpend={monthSpend} />
          )}
        </Card>

        <Card ariaLabel="Budget summary">
          <SectionTitle title="Budget summary" right={<Link to="/budgets" style={{ fontSize: 'var(--text-sm)' }}>Manage</Link>} />
          {budgetUsage.length === 0 ? (
            <div style={{ color: 'var(--color-text-muted)', padding: 'var(--space-4) 0' }}>
              No budgets set.{' '}
              <Link to="/budgets">Create one</Link>.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {budgetUsage.slice(0, 4).map((b) => (
                <div key={b.budget.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      marginBottom: 'var(--space-1)',
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{b.budget.category}</span>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                      {formatMoney(b.spent)} / {formatMoney(b.budget.limit)}
                    </span>
                  </div>
                  <ProgressBar value={b.percentUsed} state={b.state} label={b.budget.category} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <Card ariaLabel="Recent transactions">
          <SectionTitle
            title="Recent transactions"
            right={<Link to="/transactions" style={{ fontSize: 'var(--text-sm)' }}>See all</Link>}
          />
          {recent.length === 0 ? (
            <div style={{ color: 'var(--color-text-muted)' }}>Nothing yet.</div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {recent.map((t) => (
                <li
                  key={t.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr auto auto',
                    alignItems: 'center',
                    gap: 'var(--space-3)',
                    padding: 'var(--space-2) 0',
                    borderBottom: '1px solid var(--color-border)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>{t.merchant}</div>
                    <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-text-muted)' }}>
                      {formatDate(t.date)} · {t.category}
                    </div>
                  </div>
                  <div
                    style={{
                      fontWeight: 600,
                      color: t.type === 'income' ? 'var(--color-success)' : 'var(--color-text)',
                    }}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card ariaLabel="Savings goals">
          <SectionTitle
            title="Savings goals"
            right={<Link to="/savings" style={{ fontSize: 'var(--text-sm)' }}>Manage</Link>}
          />
          {savingsProgress.length === 0 ? (
            <div style={{ color: 'var(--color-text-muted)' }}>
              No goals yet. <Link to="/savings">Set your first one</Link>.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {savingsProgress.map((p) => (
                <div key={p.goal.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'baseline',
                      marginBottom: 'var(--space-1)',
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>{p.goal.name}</span>
                    <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                      {formatMoney(p.goal.savedAmount)} / {formatMoney(p.goal.targetAmount)}
                    </span>
                  </div>
                  <ProgressBar
                    value={p.percent}
                    state={p.percent >= 1 ? 'safe' : p.isOnTrack ? 'safe' : 'warning'}
                    label={`${p.goal.name} progress`}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

function CategoryList({ totals, totalSpend }: { totals: ReturnType<typeof getCategoryTotals>; totalSpend: number }) {
  return (
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {totals.slice(0, 6).map((c) => {
        const meta = CATEGORY_META[c.category]
        const ratio = totalSpend > 0 ? c.total / totalSpend : 0
        return (
          <li key={c.category}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: 'var(--space-1)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <span
                  aria-hidden="true"
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: meta.color,
                  }}
                />
                <span style={{ fontWeight: 500 }}>{meta.label}</span>
              </span>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-muted)' }}>
                {formatMoney(c.total)} <span aria-hidden="true">·</span> {percent(ratio)}
              </span>
            </div>
            <div
              role="presentation"
              style={{
                width: '100%',
                height: '6px',
                background: 'var(--color-surface-2)',
                borderRadius: 'var(--radius-pill)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, ratio * 100)}%`,
                  height: '100%',
                  background: meta.color,
                }}
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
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

function SectionTitle({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 'var(--space-2)',
        marginBottom: 'var(--space-4)',
        flexWrap: 'wrap',
      }}
    >
      <h3 style={{ fontSize: 'var(--text-lg)' }}>{title}</h3>
      {right}
    </div>
  )
}

function CardLabel({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        fontSize: 'var(--text-sm)',
        color: 'var(--color-text-muted)',
        marginBottom: 'var(--space-2)',
        textTransform: 'uppercase',
        letterSpacing: '0.05em',
        fontWeight: 600,
      }}
    >
      {children}
    </div>
  )
}
