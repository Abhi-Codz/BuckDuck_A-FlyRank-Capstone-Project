import { useMemo, useState } from 'react'
import { useAppData, appActions } from '../hooks/useAppData'
import { Button, Card, EmptyState, ErrorBanner, Pill, ProgressBar } from '../components/ui/primitives'
import { getSavingsProgress } from '../utils/calculations'
import { formatDate, formatMoney } from '../utils/format'
import { format, addMonths } from 'date-fns'

export function SavingsPage() {
  const { data, dispatch } = useAppData()
  const progress = useMemo(
    () => data.savingsGoals.map((g) => getSavingsProgress(g)),
    [data.savingsGoals],
  )

  const [name, setName] = useState('Emergency fund')
  const [targetStr, setTargetStr] = useState('20000')
  const [savedStr, setSavedStr] = useState('0')
  const [targetDate, setTargetDate] = useState(format(addMonths(new Date(), 6), 'yyyy-MM-dd'))
  const [error, setError] = useState<string | null>(null)

  function addGoal(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const targetAmount = Number(targetStr)
    const savedAmount = Number(savedStr) || 0
    if (!name.trim()) return setError('Please name the goal.')
    if (!Number.isFinite(targetAmount) || targetAmount <= 0) return setError('Target must be positive.')
    if (savedAmount < 0) return setError('Saved amount cannot be negative.')
    if (!targetDate) return setError('Pick a target date.')
    dispatch(
      appActions.addGoal({
        id: `g-${Date.now()}`,
        name: name.trim(),
        targetAmount,
        savedAmount,
        targetDate,
        createdAt: format(new Date(), 'yyyy-MM-dd'),
      }),
    )
    setName('')
    setTargetStr('')
    setSavedStr('0')
  }

  function updateSaved(id: string, currentSaved: number) {
    const next = prompt('Update saved amount (₹):', String(currentSaved))
    if (next === null) return
    const num = Number(next)
    if (!Number.isFinite(num) || num < 0) {
      alert('Saved amount must be a non-negative number.')
      return
    }
    const goal = data.savingsGoals.find((g) => g.id === id)
    if (!goal) return
    dispatch(appActions.updateGoal({ ...goal, savedAmount: num }))
  }

  return (
    <div>
      <PageHeader title="Savings goals" subtitle="Journal the purpose of your saving, and how far you've made it." />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 'var(--space-4)',
        }}
      >
        <Card ariaLabel="Your goals">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Your goals</h3>
          {progress.length === 0 ? (
            <EmptyState
              title="No goals yet"
              body="Feel free to insert your GOALS onto the  right: Be it laptop, trip, emergency fund, anything."
            />
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              {progress.map((p) => (
                <li key={p.goal.id}>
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
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: 'var(--space-2)',
                      fontSize: 'var(--text-sm)',
                      color: 'var(--color-text-muted)',
                      flexWrap: 'wrap',
                      gap: 'var(--space-2)',
                    }}
                  >
                    <span>Target date: {formatDate(p.goal.targetDate)}</span>
                    {p.percent < 1 && (
                      <span>
                        {p.monthsRemaining > 0
                          ? `Save ~${formatMoney(p.requiredMonthly)}/mo to hit target`
                          : 'Target date passed'}
                      </span>
                    )}
                    {p.percent >= 1 && <Pill tone="success">Goal reached</Pill>}
                  </div>
                  <div style={{ marginTop: 'var(--space-2)', display: 'flex', gap: 'var(--space-2)' }}>
                    <Button size="sm" variant="secondary" onClick={() => updateSaved(p.goal.id, p.goal.savedAmount)}>
                      Update saved
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => dispatch(appActions.deleteGoal(p.goal.id))}>
                      Delete
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card ariaLabel="Add a savings goal">
          <h3 style={{ marginBottom: 'var(--space-4)' }}>Add a goal</h3>
          <form onSubmit={addGoal} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div>
              <label htmlFor="g-name" style={{ display: 'block', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
                Name
              </label>
              <input id="g-name" value={name} onChange={(e) => setName(e.target.value)} style={inputStyle} required />
            </div>
            <div>
              <label htmlFor="g-target" style={{ display: 'block', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
                Target amount (₹)
              </label>
              <input
                id="g-target"
                type="number"
                min="1"
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
                style={inputStyle}
                required
              />
            </div>
            <div>
              <label htmlFor="g-saved" style={{ display: 'block', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
                Already saved (₹)
              </label>
              <input
                id="g-saved"
                type="number"
                min="0"
                value={savedStr}
                onChange={(e) => setSavedStr(e.target.value)}
                style={inputStyle}
              />
            </div>
            <div>
              <label htmlFor="g-date" style={{ display: 'block', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-1)' }}>
                Target date
              </label>
              <input
                id="g-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                style={inputStyle}
                required
              />
            </div>
            {error && <ErrorBanner message={error} />}
            <Button type_attr="submit" type="submit">
              Add goal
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
