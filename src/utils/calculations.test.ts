import { describe, expect, it } from 'vitest'
import {
  getBudgetUsage,
  getCategoryTotals,
  getCurrentBalance,
  getMonthlyIncome,
  getMonthlySpending,
  getMonthOverMonth,
  getRecentTransactions,
  getSavingsProgress,
} from './calculations'
import type { Budget, SavingsGoal, Transaction } from '../types'

const t = (overrides: Partial<Transaction>): Transaction => ({
  id: overrides.id ?? Math.random().toString(),
  date: overrides.date ?? '2026-08-15',
  merchant: overrides.merchant ?? 'Test',
  amount: overrides.amount ?? 100,
  type: overrides.type ?? 'expense',
  category: overrides.category ?? 'Other',
})

describe('getCurrentBalance', () => {
  it('returns 0 for no transactions', () => {
    expect(getCurrentBalance([])).toBe(0)
  })

  it('subtracts expenses and adds income', () => {
    const tx: Transaction[] = [
      t({ type: 'income', amount: 1000 }),
      t({ type: 'expense', amount: 300 }),
      t({ type: 'expense', amount: 200 }),
    ]
    expect(getCurrentBalance(tx)).toBe(500)
  })

  it('handles a negative balance', () => {
    const tx: Transaction[] = [
      t({ type: 'income', amount: 100 }),
      t({ type: 'expense', amount: 500 }),
    ]
    expect(getCurrentBalance(tx)).toBe(-400)
  })
})

describe('getMonthlySpending', () => {
  it('only counts expenses in the target month', () => {
    const tx: Transaction[] = [
      t({ date: '2026-08-05', type: 'expense', amount: 100 }),
      t({ date: '2026-08-20', type: 'expense', amount: 200 }),
      t({ date: '2026-07-30', type: 'expense', amount: 999 }),
      t({ date: '2026-08-15', type: 'income', amount: 9999 }),
    ]
    expect(getMonthlySpending(tx, '2026-08')).toBe(300)
    expect(getMonthlySpending(tx, '2026-07')).toBe(999)
  })
})

describe('getMonthlyIncome', () => {
  it('only counts income in the target month', () => {
    const tx: Transaction[] = [
      t({ date: '2026-08-01', type: 'income', amount: 5000 }),
      t({ date: '2026-08-10', type: 'expense', amount: 200 }),
      t({ date: '2026-07-01', type: 'income', amount: 5000 }),
    ]
    expect(getMonthlyIncome(tx, '2026-08')).toBe(5000)
    expect(getMonthlyIncome(tx, '2026-07')).toBe(5000)
  })
})

describe('getMonthOverMonth', () => {
  it('returns positive ratio when this month is higher', () => {
    const tx: Transaction[] = [
      t({ date: '2026-07-10', type: 'expense', amount: 1000 }),
      t({ date: '2026-08-10', type: 'expense', amount: 1500 }),
    ]
    const r = getMonthOverMonth(tx, '2026-08')
    expect(r.lastAmount).toBe(1000)
    expect(r.thisAmount).toBe(1500)
    expect(r.changeRatio).toBeCloseTo(0.5, 3)
    expect(r.direction).toBe('up')
  })

  it('returns null ratio when last month is zero', () => {
    const tx: Transaction[] = [t({ date: '2026-08-10', type: 'expense', amount: 500 })]
    const r = getMonthOverMonth(tx, '2026-08')
    expect(r.changeRatio).toBeNull()
    expect(r.direction).toBe('up')
  })
})

describe('getCategoryTotals', () => {
  it('aggregates by category and sorts desc', () => {
    const tx: Transaction[] = [
      t({ date: '2026-08-05', type: 'expense', amount: 100, category: 'Food' }),
      t({ date: '2026-08-06', type: 'expense', amount: 200, category: 'Food' }),
      t({ date: '2026-08-07', type: 'expense', amount: 50, category: 'Transport' }),
      t({ date: '2026-08-08', type: 'income', amount: 9999, category: 'Income' }),
    ]
    const totals = getCategoryTotals(tx, '2026-08')
    expect(totals[0]).toEqual({ category: 'Food', total: 300 })
    expect(totals[1]).toEqual({ category: 'Transport', total: 50 })
    expect(totals.find((c) => c.category === 'Income')).toBeUndefined()
  })
})

describe('getBudgetUsage', () => {
  it('marks budget as over when spending exceeds limit', () => {
    const budgets: Budget[] = [{ id: 'b1', category: 'Food', limit: 1000, month: '2026-08' }]
    const tx: Transaction[] = [
      t({ date: '2026-08-10', type: 'expense', amount: 800, category: 'Food' }),
      t({ date: '2026-08-15', type: 'expense', amount: 300, category: 'Food' }),
    ]
    const usage = getBudgetUsage(tx, budgets, '2026-08')
    expect(usage[0]?.spent).toBe(1100)
    expect(usage[0]?.percentUsed).toBeCloseTo(1.1, 3)
    expect(usage[0]?.state).toBe('over')
  })

  it('marks safe / warning / danger at correct thresholds', () => {
    const budgets: Budget[] = [
      { id: 'b1', category: 'Food', limit: 1000, month: '2026-08' },
      { id: 'b2', category: 'Transport', limit: 1000, month: '2026-08' },
      { id: 'b3', category: 'Shopping', limit: 1000, month: '2026-08' },
    ]
    const tx: Transaction[] = [
      t({ date: '2026-08-10', type: 'expense', amount: 500, category: 'Food' }),
      t({ date: '2026-08-10', type: 'expense', amount: 800, category: 'Transport' }),
      t({ date: '2026-08-10', type: 'expense', amount: 950, category: 'Shopping' }),
    ]
    const usage = getBudgetUsage(tx, budgets, '2026-08')
    const byId: Record<string, (typeof usage)[number]> = Object.fromEntries(usage.map((u) => [u.budget.id, u]))
    expect(byId['b1']?.state).toBe('safe')
    expect(byId['b2']?.state).toBe('warning')
    expect(byId['b3']?.state).toBe('danger')
  })
})

describe('getSavingsProgress', () => {
  it('computes percent, remaining, and required monthly', () => {
    const goal: SavingsGoal = {
      id: 'g1',
      name: 'Laptop',
      targetAmount: 50000,
      savedAmount: 10000,
      targetDate: '2027-08-15',
      createdAt: '2026-08-01',
    }
    const p = getSavingsProgress(goal)
    expect(p.percent).toBe(0.2)
    expect(p.remaining).toBe(40000)
    expect(p.monthsRemaining).toBeGreaterThan(0)
    expect(p.requiredMonthly).toBeGreaterThan(0)
  })

  it('handles a fully-funded goal', () => {
    const goal: SavingsGoal = {
      id: 'g1',
      name: 'Done',
      targetAmount: 1000,
      savedAmount: 1500,
      targetDate: '2027-01-01',
      createdAt: '2026-01-01',
    }
    const p = getSavingsProgress(goal)
    expect(p.percent).toBe(1.5)
    expect(p.remaining).toBe(0)
  })
})

describe('getRecentTransactions', () => {
  it('returns N most recent transactions', () => {
    const tx: Transaction[] = [
      t({ id: 'a', date: '2026-08-01' }),
      t({ id: 'b', date: '2026-08-15' }),
      t({ id: 'c', date: '2026-08-10' }),
      t({ id: 'd', date: '2026-07-20' }),
    ]
    const recent = getRecentTransactions(tx, 2)
    expect(recent.map((r) => r.id)).toEqual(['b', 'c'])
  })
})
