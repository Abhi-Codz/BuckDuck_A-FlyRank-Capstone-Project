import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Dock } from './Dock'

function renderDock(initialPath = '/') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Dock />
    </MemoryRouter>,
  )
}

describe('Dock', () => {
  it('renders all six primary routes plus the home brand', () => {
    renderDock('/')
    expect(screen.getByRole('navigation', { name: /primary/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /buckduck — home/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /dashboard/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /transactions/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /budgets/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /savings/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /insights/i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /settings/i })).toBeInTheDocument()
  })

  it('marks the current route with aria-current="page"', () => {
    renderDock('/budgets')
    expect(screen.getByRole('link', { name: /budgets/i })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: /dashboard/i })).not.toHaveAttribute('aria-current', 'page')
  })

  it('exposes the theme toggle', () => {
    renderDock('/')
    expect(screen.getByTestId('theme-toggle')).toBeInTheDocument()
  })
})
