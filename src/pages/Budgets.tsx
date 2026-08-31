import { useMemo, useState } from 'react'
import { useAppData, appActions } from '../hooks/useAppData'
import { BUDGETABLE_CATEGORIES } from '../data/categories'
import type { Budget, Category } from '../types'
import { Button, Card, EmptyState, ErrorBanner, Pill, ProgressBar } from '../components/ui/primitives'
import { getBudgetUsage } from '../utils/calculations'
import { currentMonth, formatMoney } from '../utils/format'

export function BudgetsPage() {
  const { data, dispatch } = useAppData()
  const month = currentMonth()
  const usage = useMemo(
    () => getBudgetUsage(data.transactions, data.budgets, month),
    [data.transactions, data.budgets, month],
  )

  const [category, setCategory] = useState<Category>('Food')
  const [limitStr, setLimitStr] = useState('3000')
  const [error, setError] = useState<string | null>(null)

  if (data.transactions.length === 0) {
    return (
      <div>
        <PageHeader title="Budgets" subtitle="Set monthly limits per category." />
        <EmptyState
          title="No data to budget against"
          body="Load the demo data or import a CSV first, then come back to set limits."
          action={<Button onClick={() => dispatch(appActions.loadDemo())}>Load demo data</Button>}
        />
      </div>
    )
  }

  function addBudget(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const limit = Number(limitStr)
    if (!Number.isFinite(limit) || limit <= 0) {
      setError('Limit must be a positive number.')
      return
    }
    if (data.budgets.some((b) => b.category === category && b.month === month)) {
      setError(`A budget for ${category} already exists this month. Delete it first to replace.`)
      return
    }
    const budget: Budget = {
      id: `b-${Date.now()}`,
      category,
      limit,
      month,
    }
    dispatch(appActions.addBudget(budget))
    setLimitStr('3000')
  }

  return (
    <div>
      <PageHeader title="Budgets" subtitle={`Set monthly limits per category. Showing ${month}.`} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <Card ariaLabel="Current budgets">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Current budgets</h3>
          {usage.length === 0 ? (
            <div style={{ color: 'var(--color-text-muted)' }}>
              No budgets set yet for this month. Add one on the right.
            </div>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {usage.map((b) => (
                <li key={b.budget.id}>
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
                  <ProgressBar value={b.percentUsed} state={b.state} label={`${b.budget.category} budget`} />
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 'var(--space-2)',
                      fontSize: 'var(--text-sm)',
                    }}
                  >
                    <span style={{ color: 'var(--color-text-muted)' }}>
                      {b.state === 'over'
                        ? `Over by ${formatMoney(b.spent - b.budget.limit)}`
                        : b.state === 'safe'
                        ? `${formatMoney(b.remaining)} left`
                        : `${formatMoney(b.remaining)} left`}
                    </span>
                    {b.state === 'warning' && <Pill tone="warning">75%+</Pill>}
                    {b.state === 'danger' && <Pill tone="danger">90%+</Pill>}
                    {b.state === 'over' && <Pill tone="danger">Over</Pill>}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => dispatch(appActions.deleteBudget(b.budget.id))}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card ariaLabel="Add a budget">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Add a budget</h3>
          <form onSubmit={addBudget} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div>
              <label htmlFor="bud-cat" style={{ display: 'block', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
                Category
              </label>
              <select
                id="bud-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                style={inputStyle}
              >
                {BUDGETABLE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="bud-limit" style={{ display: 'block', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
                Monthly limit (₹)
              </label>
              <input
                id="bud-limit"
                type="number"
                min="1"
                value={limitStr}
                onChange={(e) => setLimitStr(e.target.value)}
                style={inputStyle}
                required
              />
            </div>
            {error && <ErrorBanner message={error} />}
            <Button type_attr="submit" type="submit">
              Add budget
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: 'var(--space-2) var(--space-3)',
  borderRadius: 'var(--radius-md)',
  border: '1px solid var(--color-border-strong)',
  background: 'var(--color-surface)',
  fontFamily: 'inherit',
  fontSize: 'var(--text-sm)',
  color: 'var(--color-text)',
}

function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <h1 style={{ marginBottom: 'var(--space-1)' }}>{title}</h1>
      {subtitle && <p style={{ color: 'var(--color-text-muted)' }}>{subtitle}</p>}
    </div>
  )
}
