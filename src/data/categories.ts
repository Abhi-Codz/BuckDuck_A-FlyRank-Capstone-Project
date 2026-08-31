import type { Category } from '../types'

/** Stable, accessible color + short label per category. */
export const CATEGORY_META: Record<Category, { color: string; label: string }> = {
  Food: { color: 'var(--cat-food)', label: 'Food' },
  Shopping: { color: 'var(--cat-shopping)', label: 'Shopping' },
  Transport: { color: 'var(--cat-transport)', label: 'Transport' },
  Entertainment: { color: 'var(--cat-entertainment)', label: 'Entertainment' },
  Bills: { color: 'var(--cat-bills)', label: 'Bills' },
  Education: { color: 'var(--cat-education)', label: 'Education' },
  Healthcare: { color: 'var(--cat-healthcare)', label: 'Healthcare' },
  Income: { color: 'var(--cat-income)', label: 'Income' },
  Other: { color: 'var(--cat-other)', label: 'Other' },
}

/** Categories a user is allowed to budget against. Income excluded. */
export const BUDGETABLE_CATEGORIES: Category[] = [
  'Food',
  'Shopping',
  'Transport',
  'Entertainment',
  'Bills',
  'Education',
  'Healthcare',
  'Other',
]
