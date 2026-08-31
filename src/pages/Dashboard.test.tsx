import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppDataProvider } from '../hooks/useAppData'
import { DashboardPage } from './Dashboard'

function renderDashboard() {
  return render(
    <MemoryRouter>
      <AppDataProvider>
        <DashboardPage />
      </AppDataProvider>
    </MemoryRouter>,
  )
}

describe('DashboardPage', () => {
  it('shows an empty state when there is no data', () => {
    renderDashboard()
    expect(screen.getByText(/see buckduck in action/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /load demo data/i })).toBeInTheDocument()
  })

  it('renders the dashboard sections once data is loaded', () => {
    // Pre-seed localStorage with demo data so the provider picks it up.
    const envelope = {
      version: 1,
      data: {
        transactions: [
          {
            id: 't1',
            date: '2026-08-15',
            merchant: 'Test',
            amount: 100,
            type: 'expense',
            category: 'Food',
          },
        ],
        budgets: [],
        savingsGoals: [],
        isDemoData: true,
      },
    }
    localStorage.setItem('buckduck:data:v1', JSON.stringify(envelope))
    renderDashboard()
    expect(screen.getByText('Current balance')).toBeInTheDocument()
    expect(screen.getByText('Spent this month')).toBeInTheDocument()
    expect(screen.getByText('Spending by category')).toBeInTheDocument()
  })
})
