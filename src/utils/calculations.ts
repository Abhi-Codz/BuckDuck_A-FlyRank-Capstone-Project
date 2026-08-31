import {
  addMonths,
  endOfMonth,
  isWithinInterval,
  parseISO,
  startOfMonth,
  subMonths,
} from 'date-fns'
import type { Budget, Category, SavingsGoal, Transaction } from '../types'

/** Convert a YYYY-MM string or Date to a Date at month start. */
function monthStart(month: string | Date): Date {
  if (month instanceof Date) return startOfMonth(month)
  return startOfMonth(parseISO(month + '-01'))
}

function inMonth(iso: string, month: string): boolean {
  try {
    const d = parseISO(iso)
    return isWithinInterval(d, {
      start: startOfMonth(monthStart(month)),
      end: endOfMonth(monthStart(month)),
    })
  } catch {
    return false
  }
}

/** All-time balance: total income − total expenses. */
export function getCurrentBalance(transactions: Transaction[]): number {
  let sum = 0
  for (const t of transactions) {
    if (t.type === 'income') sum += t.amount
    else sum -= t.amount
  }
  return sum
}

/** Sum of expenses in a given YYYY-MM month. */
export function getMonthlySpending(transactions: Transaction[], month: string): number {
  let total = 0
  for (const t of transactions) {
    if (t.type === 'expense' && inMonth(t.date, month)) total += t.amount
  }
  return total
}

/** Sum of income in a given YYYY-MM month. */
export function getMonthlyIncome(transactions: Transaction[], month: string): number {
  let total = 0
  for (const t of transactions) {
    if (t.type === 'income' && inMonth(t.date, month)) total += t.amount
  }
  return total
}

export interface MonthOverMonth {
  thisMonth: string
  lastMonth: string
  thisAmount: number
  lastAmount: number
  /** Ratio change as a decimal (e.g. -0.254 for -25.4%). */
  changeRatio: number | null
  direction: 'up' | 'down' | 'flat' | 'unknown'
}

export function getMonthOverMonth(transactions: Transaction[], month: string): MonthOverMonth {
  const last = formatYM(subMonths(monthStart(month), 1))
  const thisAmount = getMonthlySpending(transactions, month)
  const lastAmount = getMonthlySpending(transactions, last)
  let changeRatio: number | null = null
  let direction: MonthOverMonth['direction'] = 'unknown'
  if (lastAmount > 0) {
    changeRatio = (thisAmount - lastAmount) / lastAmount
    if (Math.abs(changeRatio) < 0.005) direction = 'flat'
    else if (changeRatio > 0) direction = 'up'
    else direction = 'down'
  } else if (thisAmount > 0) {
    direction = 'up'
  } else {
    direction = 'flat'
  }
  return { thisMonth: month, lastMonth: last, thisAmount, lastAmount, changeRatio, direction }
}

export interface CategoryTotal {
  category: Category
  total: number
}

/** Spending by category for a given month, sorted desc. Income excluded. */
export function getCategoryTotals(
  transactions: Transaction[],
  month: string,
): CategoryTotal[] {
  const map = new Map<Category, number>()
  for (const t of transactions) {
    if (t.type !== 'expense') continue
    if (!inMonth(t.date, month)) continue
    map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
  }
  return Array.from(map.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
}

/** All-time spending by category, sorted desc. */
export function getCategoryTotalsAllTime(transactions: Transaction[]): CategoryTotal[] {
  const map = new Map<Category, number>()
  for (const t of transactions) {
    if (t.type !== 'expense') continue
    map.set(t.category, (map.get(t.category) ?? 0) + t.amount)
  }
  return Array.from(map.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total)
}

export interface BudgetUsage {
  budget: Budget
  spent: number
  remaining: number
  /** 0..N, can exceed 1.0 if over budget. */
  percentUsed: number
  state: 'safe' | 'warning' | 'danger' | 'over'
}

export function getBudgetUsage(
  transactions: Transaction[],
  budgets: Budget[],
  month: string,
): BudgetUsage[] {
  return budgets
    .filter((b) => b.month === month)
    .map((b) => {
      const spent = transactions
        .filter((t) => t.type === 'expense' && t.category === b.category && inMonth(t.date, month))
        .reduce((acc, t) => acc + t.amount, 0)
      const remaining = Math.max(0, b.limit - spent)
      const percentUsed = b.limit > 0 ? spent / b.limit : 0
      let state: BudgetUsage['state'] = 'safe'
      if (percentUsed >= 1) state = 'over'
      else if (percentUsed >= 0.9) state = 'danger'
      else if (percentUsed >= 0.75) state = 'warning'
      return { budget: b, spent, remaining, percentUsed, state }
    })
    .sort((a, b) => b.percentUsed - a.percentUsed)
}

export interface SavingsProgress {
  goal: SavingsGoal
  percent: number
  remaining: number
  monthsRemaining: number
  requiredMonthly: number
  isOnTrack: boolean
}

export function getSavingsProgress(goal: SavingsGoal): SavingsProgress {
  const percent = goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount)
  let monthsRemaining = 0
  try {
    const now = new Date()
    const target = parseISO(goal.targetDate)
    monthsRemaining = Math.max(0, diffMonths(now, target))
  } catch {
    monthsRemaining = 0
  }
  const requiredMonthly = monthsRemaining > 0 ? remaining / monthsRemaining : remaining
  const isOnTrack = requiredMonthly <= (goal.savedAmount || 1) * 1.1 || percent >= 1
  return { goal, percent, remaining, monthsRemaining, requiredMonthly, isOnTrack }
}

export function getRecentTransactions(transactions: Transaction[], n = 5): Transaction[] {
  return [...transactions]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, n)
}

export function formatYM(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

function diffMonths(from: Date, to: Date): number {
  return (
    (to.getFullYear() - from.getFullYear()) * 12 +
    (to.getMonth() - from.getMonth()) +
    (to.getDate() >= from.getDate() ? 1 : 0)
  )
}

export { inMonth, monthStart, addMonths }
