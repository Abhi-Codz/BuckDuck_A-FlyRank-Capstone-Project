import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AppDataProvider } from '../hooks/useAppData'
import { SettingsPage } from './Settings'

function renderSettings() {
  return render(
    <MemoryRouter>
      <AppDataProvider>
        <SettingsPage />
      </AppDataProvider>
    </MemoryRouter>,
  )
}

function storedAppData(): { monthlySpendingTarget: number | null } | null {
  const raw = localStorage.getItem('buckduck:data:v1')
  if (!raw) return null
  const parsed = JSON.parse(raw) as { data?: { monthlySpendingTarget?: number | null } }
  const target = parsed.data?.monthlySpendingTarget
  return { monthlySpendingTarget: target ?? null }
}

describe('SettingsPage — monthly spending target', () => {
  it('associates the input with a visible label', () => {
    renderSettings()
    expect(screen.getByLabelText(/monthly spending target \(₹\)/i)).toBeInTheDocument()
  })

  it('shows an accessible error and does not save when the field is empty', async () => {
    const user = userEvent.setup()
    renderSettings()
    await user.click(screen.getByRole('button', { name: /save target/i }))

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/enter a monthly spending target/i)

    const input = screen.getByLabelText(/monthly spending target \(₹\)/i)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'monthly-spending-target-error')
    expect(storedAppData()?.monthlySpendingTarget ?? null).toBeNull()
  })

  it.each([
    ['0', /greater than zero/i],
    ['-500', /valid amount/i],
    ['abc', /valid amount/i],
  ])('rejects %s without saving', async (value, message) => {
    const user = userEvent.setup()
    renderSettings()
    const input = screen.getByLabelText(/monthly spending target \(₹\)/i)
    await user.clear(input)
    await user.type(input, value)
    await user.click(screen.getByRole('button', { name: /save target/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(storedAppData()?.monthlySpendingTarget ?? null).toBeNull()
  })

  it('saves a valid amount and reloads it from localStorage', async () => {
    const user = userEvent.setup()
    const { unmount } = renderSettings()
    const input = screen.getByLabelText(/monthly spending target \(₹\)/i)
    await user.type(input, '5000')
    await user.click(screen.getByRole('button', { name: /save target/i }))

    await waitFor(() => {
      expect(storedAppData()?.monthlySpendingTarget).toBe(5000)
    })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText(/saved ₹5000/i)).toBeInTheDocument()

    unmount()
    renderSettings()
    expect(screen.getByLabelText(/monthly spending target \(₹\)/i)).toHaveValue('5000')
  })
})
