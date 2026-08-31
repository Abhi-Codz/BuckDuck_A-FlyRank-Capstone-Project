import { useMemo, useState } from 'react'
import { useAppData, appActions } from '../hooks/useAppData'
import { CATEGORIES, type Category, type Transaction } from '../types'
import { CATEGORY_META } from '../data/categories'
import { Button, Card, EmptyState, ErrorBanner, Pill } from '../components/ui/primitives'
import { formatDate, formatMoney } from '../utils/format'

type SortKey = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'

export function TransactionsPage() {
  const { data, dispatch } = useAppData()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [sort, setSort] = useState<SortKey>('date-desc')
  const [error, setError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    let out: Transaction[] = data.transactions
    if (category !== 'all') {
      out = out.filter((t) => t.category === category)
    }
    if (query.trim()) {
      const q = query.toLowerCase()
      out = out.filter(
        (t) => t.merchant.toLowerCase().includes(q) || (t.note && t.note.toLowerCase().includes(q)),
      )
    }
    out = [...out].sort((a, b) => {
      switch (sort) {
        case 'date-asc':
          return a.date.localeCompare(b.date)
        case 'amount-desc':
          return b.amount - a.amount
        case 'amount-asc':
          return a.amount - b.amount
        case 'date-desc':
        default:
          return b.date.localeCompare(a.date)
      }
    })
    return out
  }, [data.transactions, category, query, sort])

  if (data.transactions.length === 0) {
    return (
      <div>
        <PageHeader title="Transactions" subtitle="Everything you've imported, in one place." />
        <EmptyState
          title="No transactions yet"
          body="Load the demo data or import a CSV to get started."
          action={
            <Button onClick={() => dispatch(appActions.loadDemo())}>Load demo data</Button>
          }
        />
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title="Transactions"
        subtitle={`${filtered.length} of ${data.transactions.length} shown`}
      />

      <Card padding="sm" style={{ marginBottom: 'var(--space-4)' }}>
        <div className="bd-tx-filters">
          <div className="bd-tx-filter">
            <label htmlFor="tx-search" className="bd-tx-label">
              Search
            </label>
            <input
              id="tx-search"
              type="search"
              placeholder="Merchant or note"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="bd-tx-input"
            />
          </div>
          <div className="bd-tx-filter">
            <label htmlFor="tx-category" className="bd-tx-label">
              Category
            </label>
            <select
              id="tx-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category | 'all')}
              className="bd-tx-input"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="bd-tx-filter">
            <label htmlFor="tx-sort" className="bd-tx-label">
              Sort
            </label>
            <select
              id="tx-sort"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="bd-tx-input"
            >
              <option value="date-desc">Newest first</option>
              <option value="date-asc">Oldest first</option>
              <option value="amount-desc">Amount (high → low)</option>
              <option value="amount-asc">Amount (low → high)</option>
            </select>
          </div>
        </div>
      </Card>

      {error && (
        <div style={{ marginBottom: 'var(--space-3)' }}>
          <ErrorBanner message={error} />
        </div>
      )}

      <Card padding="none">
        <table className="bd-tx-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Merchant</th>
              <th>Category</th>
              <th className="bd-tx-num">Amount</th>
              <th className="bd-tx-actions" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => {
              const meta = CATEGORY_META[t.category]
              return (
                <tr key={t.id}>
                  <td data-label="Date">{formatDate(t.date)}</td>
                  <td data-label="Merchant" className="bd-tx-merchant">
                    {t.merchant}
                  </td>
                  <td data-label="Category">
                    <Pill tone="neutral">
                      <span
                        aria-hidden="true"
                        className="bd-tx-category-dot"
                        style={{ background: meta.color }}
                      />
                      {meta.label}
                    </Pill>
                  </td>
                  <td
                    data-label="Amount"
                    className={`bd-tx-num ${t.type === 'income' ? 'bd-tx-income' : ''}`}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {formatMoney(t.amount)}
                  </td>
                  <td data-label="" className="bd-tx-actions">
                    <Button
                      size="sm"
                      variant="ghost"
                      ariaLabel={`Delete transaction from ${t.merchant} on ${formatDate(t.date)}`}
                      onClick={() => {
                        if (confirm(`Delete this ${t.type}?`)) {
                          try {
                            dispatch(appActions.deleteTransaction(t.id))
                            setError(null)
                          } catch (e) {
                            setError(e instanceof Error ? e.message : 'Failed to delete transaction')
                          }
                        }
                      }}
                    >
                      Delete
                    </Button>
                  </td>
                </tr>
              )
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="bd-tx-empty">
                  No transactions match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 'var(--space-6)' }}>
      <h1 style={{ marginBottom: 'var(--space-1)' }}>{title}</h1>
      {subtitle && <p style={{ color: 'var(--color-text-muted)' }}>{subtitle}</p>}
    </div>
  )
}
