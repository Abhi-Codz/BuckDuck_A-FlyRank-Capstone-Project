// ============================================================
// Core domain types for BuckDuck
// ============================================================

export type TransactionType = 'expense' | 'income'

export type Category =
  | 'Food'
  | 'Shopping'
  | 'Transport'
  | 'Entertainment'
  | 'Bills'
  | 'Education'
  | 'Healthcare'
  | 'Income'
  | 'Other'

export const CATEGORIES: Category[] = [
  'Food',
  'Shopping',
  'Transport',
  'Entertainment',
  'Bills',
  'Education',
  'Healthcare',
  'Income',
  'Other',
]

export interface Transaction {
  /** Stable ID, generated client-side on import. */
  id: string
  /** ISO date string (YYYY-MM-DD). */
  date: string
  /** Counterparty / merchant / UPI description. */
  merchant: string
  /** Always a positive number; type tells you direction. */
  amount: number
  type: TransactionType
  category: Category
  /** Optional free-form note, e.g. CSV source. */
  note?: string
}

export interface Budget {
  id: string
  category: Category
  /** Monthly limit, in user's currency. Positive number. */
  limit: number
  /** Month this budget applies to, YYYY-MM. */
  month: string
}

export interface SavingsGoal {
  id: string
  name: string
  targetAmount: number
  savedAmount: number
  /** Target date, ISO YYYY-MM-DD. */
  targetDate: string
  createdAt: string
}

export interface AppData {
  transactions: Transaction[]
  budgets: Budget[]
  savingsGoals: SavingsGoal[]
  /** True when the dataset currently loaded is the bundled demo. */
  isDemoData: boolean
  /** Optional monthly spending cap in INR. Null when unset. */
  monthlySpendingTarget: number | null
}

export const EMPTY_APP_DATA: AppData = {
  transactions: [],
  budgets: [],
  savingsGoals: [],
  isDemoData: false,
  monthlySpendingTarget: null,
}
