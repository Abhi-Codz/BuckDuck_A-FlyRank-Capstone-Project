import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import type { AppData, Budget, SavingsGoal, Transaction } from '../types'
import { EMPTY_APP_DATA } from '../types'
import { buildDemoData } from '../data/demoTransactions'
import { loadData, saveData, clearData } from '../services/storage'

type Action =
  | { type: 'set'; data: AppData }
  | { type: 'add_transactions'; transactions: Transaction[] }
  | { type: 'delete_transaction'; id: string }
  | { type: 'update_transaction'; transaction: Transaction }
  | { type: 'set_budgets'; budgets: Budget[] }
  | { type: 'add_budget'; budget: Budget }
  | { type: 'delete_budget'; id: string }
  | { type: 'add_goal'; goal: SavingsGoal }
  | { type: 'update_goal'; goal: SavingsGoal }
  | { type: 'delete_goal'; id: string }
  | { type: 'load_demo' }
  | { type: 'reset' }
  | { type: 'set_monthly_spending_target'; amount: number }

function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'set':
      return action.data
    case 'add_transactions':
      return {
        ...state,
        transactions: [...action.transactions, ...state.transactions],
        isDemoData: false,
      }
    case 'delete_transaction':
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.id),
      }
    case 'update_transaction':
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === action.transaction.id ? action.transaction : t,
        ),
      }
    case 'set_budgets':
      return { ...state, budgets: action.budgets }
    case 'add_budget':
      return { ...state, budgets: [...state.budgets, action.budget] }
    case 'delete_budget':
      return { ...state, budgets: state.budgets.filter((b) => b.id !== action.id) }
    case 'add_goal':
      return { ...state, savingsGoals: [...state.savingsGoals, action.goal] }
    case 'update_goal':
      return {
        ...state,
        savingsGoals: state.savingsGoals.map((g) => (g.id === action.goal.id ? action.goal : g)),
      }
    case 'delete_goal':
      return {
        ...state,
        savingsGoals: state.savingsGoals.filter((g) => g.id !== action.id),
      }
    case 'load_demo':
      return {
        ...buildDemoData(),
        monthlySpendingTarget: state.monthlySpendingTarget,
      }
    case 'reset':
      return EMPTY_APP_DATA
    case 'set_monthly_spending_target':
      return { ...state, monthlySpendingTarget: action.amount }
    default:
      return state
  }
}

interface AppDataContextValue {
  data: AppData
  dispatch: React.Dispatch<Action>
  hasAnyData: boolean
}

const AppDataContext = createContext<AppDataContextValue | null>(null)

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, () => loadData())

  useEffect(() => {
    saveData(data)
  }, [data])

  // Dev convenience: ?demo=1 auto-loads the demo dataset on mount.
  // Useful for shareable screenshots and quick exploration.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    if (params.get('demo') === '1' && data.transactions.length === 0) {
      dispatch(appActions.loadDemo())
    }
  }, [data.transactions.length])

  const value = useMemo<AppDataContextValue>(
    () => ({
      data,
      dispatch,
      hasAnyData: data.transactions.length > 0,
    }),
    [data],
  )

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}

// Action helpers — keep components free of dispatch boilerplate.
export const appActions = {
  addTransactions: (transactions: Transaction[]) => ({ type: 'add_transactions' as const, transactions }),
  deleteTransaction: (id: string) => ({ type: 'delete_transaction' as const, id }),
  updateTransaction: (transaction: Transaction) => ({ type: 'update_transaction' as const, transaction }),
  setBudgets: (budgets: Budget[]) => ({ type: 'set_budgets' as const, budgets }),
  addBudget: (budget: Budget) => ({ type: 'add_budget' as const, budget }),
  deleteBudget: (id: string) => ({ type: 'delete_budget' as const, id }),
  addGoal: (goal: SavingsGoal) => ({ type: 'add_goal' as const, goal }),
  updateGoal: (goal: SavingsGoal) => ({ type: 'update_goal' as const, goal }),
  deleteGoal: (id: string) => ({ type: 'delete_goal' as const, id }),
  loadDemo: () => ({ type: 'load_demo' as const }),
  reset: () => ({ type: 'reset' as const }),
  set: (data: AppData) => ({ type: 'set' as const, data }),
  setMonthlySpendingTarget: (amount: number) => ({
    type: 'set_monthly_spending_target' as const,
    amount,
  }),
}

export function useResetAllData() {
  const { dispatch } = useAppData()
  return useCallback(() => {
    clearData()
    dispatch(appActions.reset())
  }, [dispatch])
}
