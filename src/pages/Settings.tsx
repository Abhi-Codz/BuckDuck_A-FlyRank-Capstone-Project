import { useRef, useState } from 'react'
import { useAppData, appActions, useResetAllData } from '../hooks/useAppData'
import { parseCsv } from '../services/csv'
import { Button, Card, ErrorBanner, Pill } from '../components/ui/primitives'

export function SettingsPage() {
  const { data, dispatch } = useAppData()
  const reset = useResetAllData()
  const fileRef = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'success'; message: string } | { kind: 'error'; message: string }>(
    { kind: 'idle' },
  )

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setStatus({ kind: 'idle' })
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result ?? '')
      const result = parseCsv(text)
      if (!result.ok) {
        setStatus({ kind: 'error', message: result.error })
        return
      }
      dispatch(appActions.addTransactions(result.transactions))
      const dupes = result.duplicatesSkipped > 0 ? `, ${result.duplicatesSkipped} duplicate(s) skipped` : ''
      setStatus({
        kind: 'success',
        message: `Imported ${result.transactions.length} transaction(s)${dupes}.`,
      })
      if (fileRef.current) fileRef.current.value = ''
    }
    reader.onerror = () => setStatus({ kind: 'error', message: 'Could not read the file.' })
    reader.readAsText(file)
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your data and import." />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        <Card>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>Data</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-4)' }}>
            Currently loaded:{' '}
            {data.transactions.length === 0
              ? 'nothing'
              : `${data.transactions.length} transactions, ${data.budgets.length} budgets, ${data.savingsGoals.length} savings goal(s)`}
            {data.isDemoData && (
              <>
                {' '}
                <Pill tone="warning">Demo data</Pill>
              </>
            )}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
            <Button onClick={() => dispatch(appActions.loadDemo())} variant="primary">
              {data.transactions.length === 0 ? 'Load demo data' : 'Reset to demo data'}
            </Button>
            {data.transactions.length > 0 && (
              <Button
                onClick={() => {
                  if (confirm('Reset to the bundled demo dataset? Your current data will be replaced.')) {
                    dispatch(appActions.loadDemo())
                  }
                }}
                variant="secondary"
              >
                Replace with demo…
              </Button>
            )}
            <Button onClick={reset} variant="danger" disabled={data.transactions.length === 0}>
              Clear all data
            </Button>
          </div>
        </Card>

        <Card>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>Import transactions from CSV</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-3)' }}>
            Expected columns: <code>date</code>, <code>merchant</code>, <code>amount</code>,{' '}
            <code>type</code> (expense/income), and optional <code>category</code>,{' '}
            <code>note</code>. Dates should be <code>YYYY-MM-DD</code>.
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={onFile}
            aria-label="Choose a CSV file to import"
            style={{ display: 'block', marginBottom: 'var(--space-3)' }}
          />
          {status.kind === 'success' && <Pill tone="success">{status.message}</Pill>}
          {status.kind === 'error' && <ErrorBanner message={status.message} />}
        </Card>

        <Card>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>Privacy</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-2)' }}>
            <strong>Local-first.</strong> Your transactions, budgets, and goals are stored in
            your browser's local storage. Clearing browser data clears BuckDuck.
          </p>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)', marginBottom: 'var(--space-2)' }}>
            <strong>AI.</strong> When you request insights, BuckDuck sends only <em>aggregated </em>
            numbers (category totals, budget utilisation, month-over-month ratios) to a hosted
            LLM (Groq, running Llama 3.3 70B). The LLM never sees merchant names, specific dates,
            or individual transactions. The API key is held server-side and never exposed to
            this app.
          </p>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
            <strong>Not financial advice.</strong> BuckDuck instead shows you patterns in your own
            spending. It is not a financial advisor and DOES NOT give investment recommendations.
          </p>
        </Card>

        <Card>
          <h3 style={{ marginBottom: 'var(--space-2)' }}>About</h3>
          <p style={{ color: 'var(--color-text-muted)', fontSize: 'var(--text-sm)' }}>
            BuckDuck v1.0.0 (Yet) - a portfolio capstone, for the esteemed FLYRANK. Built with React, Vite, TypeScript, and Groq.
          </p>
        </Card>
      </div>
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
