import { format, subDays, subMonths } from 'date-fns'
import type { AppData, Category, Transaction } from '../types'

/**
 * Generate a realistic 3-month demo dataset anchored to `now`. The story:
 *  - 22-year-old first-year working professional in Bangalore.
 *  - Salary: ₹38,000/month on the 1st.
 *  - Rent + bills are stable; food-delivery spending crept up this month.
 *  - One textbook purchase in July; one impulse shopping spike mid-August.
 *
 * The point: the AI has interesting patterns to talk about (food spike,
 * transport spike) but not so much that the dashboard looks alarming.
 */
export function buildDemoData(now: Date = new Date()): AppData {
  const tx: Transaction[] = []
  let counter = 0
  const id = () => `demo-${++counter}-${Math.random().toString(36).slice(2, 7)}`

  // Anchors: month starts for last 3 months.
  const m2Start = subMonths(now, 2) // 2 months ago
  const m1Start = subMonths(now, 1) // 1 month ago
  const m0Start = now // current month

  const iso = (d: Date) => format(d, 'yyyy-MM-dd')
  const dayInMonth = (monthAnchor: Date, day: number) => {
    const d = new Date(monthAnchor)
    d.setDate(day)
    return d
  }

  // -------------------- INCOME (2 months ago) --------------------
  tx.push({
    id: id(),
    date: iso(dayInMonth(m2Start, 1)),
    merchant: 'Salary — Acme Corp',
    amount: 38000,
    type: 'income',
    category: 'Income',
    note: 'Demo data',
  })
  tx.push({
    id: id(),
    date: iso(dayInMonth(m2Start, 14)),
    merchant: 'Freelance design gig',
    amount: 4500,
    type: 'income',
    category: 'Income',
    note: 'Demo data',
  })

  // -------------------- EXPENSES (2 months ago — baseline) --------------------
  addExpense(tx, id, dayInMonth(m2Start, 2), 'Rent — shared flat, Indiranagar', 6500, 'Bills')
  addExpense(tx, id, dayInMonth(m2Start, 3), 'Blinkit — groceries', 820, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 4), 'Metro recharge', 500, 'Transport')
  addExpense(tx, id, dayInMonth(m2Start, 5), 'Swiggy — dinner', 280, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 7), 'Amazon — phone charger', 599, 'Shopping')
  addExpense(tx, id, dayInMonth(m2Start, 9), 'Zomato — lunch', 220, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 11), 'Electricity bill', 1450, 'Bills')
  addExpense(tx, id, dayInMonth(m2Start, 12), 'Swiggy — dinner', 310, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 14), 'Auto to airport', 380, 'Transport')
  addExpense(tx, id, dayInMonth(m2Start, 15), 'Blinkit — groceries', 740, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 17), 'Netflix', 199, 'Entertainment')
  addExpense(tx, id, dayInMonth(m2Start, 18), 'Cafe — coffee + sandwich', 320, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 20), 'Spotify Premium', 119, 'Entertainment')
  addExpense(tx, id, dayInMonth(m2Start, 22), 'Zomato — dinner', 260, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 24), 'Petrol', 1200, 'Transport')
  addExpense(tx, id, dayInMonth(m2Start, 26), 'Blinkit — groceries', 680, 'Food')
  addExpense(tx, id, dayInMonth(m2Start, 28), 'Wifi bill', 799, 'Bills')

  // -------------------- INCOME (1 month ago) --------------------
  tx.push({
    id: id(),
    date: iso(dayInMonth(m1Start, 1)),
    merchant: 'Salary — Acme Corp',
    amount: 38000,
    type: 'income',
    category: 'Income',
    note: 'Demo data',
  })

  // -------------------- EXPENSES (1 month ago — slight bump) --------------------
  addExpense(tx, id, dayInMonth(m1Start, 2), 'Rent — shared flat, Indiranagar', 6500, 'Bills')
  addExpense(tx, id, dayInMonth(m1Start, 3), 'Blinkit — groceries', 860, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 4), 'Metro recharge', 500, 'Transport')
  addExpense(tx, id, dayInMonth(m1Start, 6), 'Swiggy — dinner', 350, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 8), 'Textbook — Clean Code', 1850, 'Education')
  addExpense(tx, id, dayInMonth(m1Start, 10), 'Zomato — lunch', 245, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 11), 'Electricity bill', 1620, 'Bills')
  addExpense(tx, id, dayInMonth(m1Start, 13), 'Amazon — desk lamp', 1299, 'Shopping')
  addExpense(tx, id, dayInMonth(m1Start, 15), 'Blinkit — groceries', 720, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 16), 'Swiggy — dinner', 290, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 17), 'Netflix', 199, 'Entertainment')
  addExpense(tx, id, dayInMonth(m1Start, 18), 'Rapido — to client meeting', 165, 'Transport')
  addExpense(tx, id, dayInMonth(m1Start, 20), 'Spotify Premium', 119, 'Entertainment')
  addExpense(tx, id, dayInMonth(m1Start, 22), 'Zomato — dinner', 270, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 23), 'Cafe — coffee + snack', 180, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 25), 'Petrol', 1300, 'Transport')
  addExpense(tx, id, dayInMonth(m1Start, 27), 'Blinkit — groceries', 760, 'Food')
  addExpense(tx, id, dayInMonth(m1Start, 29), 'Wifi bill', 799, 'Bills')

  // -------------------- INCOME (current month, partial) --------------------
  if (now.getDate() >= 1) {
    tx.push({
      id: id(),
      date: iso(dayInMonth(m0Start, 1)),
      merchant: 'Salary — Acme Corp',
      amount: 38000,
      type: 'income',
      category: 'Income',
      note: 'Demo data',
    })
  }

  // -------------------- EXPENSES (current month — food + transport spike) --------------------
  if (now.getDate() >= 2) {
    addExpense(tx, id, dayInMonth(m0Start, 2), 'Rent — shared flat, Indiranagar', 6500, 'Bills')
  }
  if (now.getDate() >= 3) {
    addExpense(tx, id, dayInMonth(m0Start, 3), 'Blinkit — groceries', 920, 'Food')
  }
  if (now.getDate() >= 4) {
    addExpense(tx, id, dayInMonth(m0Start, 4), 'Metro recharge', 500, 'Transport')
  }
  if (now.getDate() >= 5) {
    addExpense(tx, id, dayInMonth(m0Start, 5), 'Swiggy — dinner', 380, 'Food')
  }
  if (now.getDate() >= 6) {
    addExpense(tx, id, dayInMonth(m0Start, 6), 'Zomato — lunch', 290, 'Food')
  }
  if (now.getDate() >= 8) {
    addExpense(tx, id, dayInMonth(m0Start, 8), 'Swiggy — late dinner', 410, 'Food')
  }
  if (now.getDate() >= 9) {
    addExpense(tx, id, dayInMonth(m0Start, 9), 'Rapido — multiple rides', 540, 'Transport')
  }
  if (now.getDate() >= 10) {
    addExpense(tx, id, dayInMonth(m0Start, 10), 'Blinkit — groceries', 700, 'Food')
  }
  if (now.getDate() >= 11) {
    addExpense(tx, id, dayInMonth(m0Start, 11), 'Amazon — impulsive buy, headphones case', 1499, 'Shopping')
  }
  if (now.getDate() >= 12) {
    addExpense(tx, id, dayInMonth(m0Start, 12), 'Electricity bill', 1480, 'Bills')
  }
  if (now.getDate() >= 13) {
    addExpense(tx, id, dayInMonth(m0Start, 13), 'Zomato — dinner', 320, 'Food')
  }
  if (now.getDate() >= 15) {
    addExpense(tx, id, dayInMonth(m0Start, 15), 'Swiggy — dinner', 360, 'Food')
  }
  if (now.getDate() >= 16) {
    addExpense(tx, id, dayInMonth(m0Start, 16), 'Blinkit — groceries', 680, 'Food')
  }
  if (now.getDate() >= 17) {
    addExpense(tx, id, dayInMonth(m0Start, 17), 'Netflix', 199, 'Entertainment')
  }
  if (now.getDate() >= 18) {
    addExpense(tx, id, dayInMonth(m0Start, 18), 'Auto — home from station', 220, 'Transport')
  }
  if (now.getDate() >= 20) {
    addExpense(tx, id, dayInMonth(m0Start, 20), 'Spotify Premium', 119, 'Entertainment')
  }
  if (now.getDate() >= 22) {
    addExpense(tx, id, dayInMonth(m0Start, 22), 'Cafe — brunch with friend', 480, 'Food')
  }
  if (now.getDate() >= 24) {
    addExpense(tx, id, dayInMonth(m0Start, 24), 'Swiggy — dinner', 340, 'Food')
  }
  if (now.getDate() >= 25) {
    addExpense(tx, id, dayInMonth(m0Start, 25), 'Rapido — multiple rides', 620, 'Transport')
  }
  if (now.getDate() >= 26) {
    addExpense(tx, id, dayInMonth(m0Start, 26), 'Blinkit — groceries', 740, 'Food')
  }
  if (now.getDate() >= 27) {
    addExpense(tx, id, dayInMonth(m0Start, 27), 'Pharmacy — vitamins', 320, 'Healthcare')
  }
  if (now.getDate() >= 28) {
    addExpense(tx, id, dayInMonth(m0Start, 28), 'Wifi bill', 799, 'Bills')
  }
  if (now.getDate() >= 30) {
    addExpense(tx, id, dayInMonth(m0Start, 30), 'Movie ticket — PVR', 350, 'Entertainment')
  }

  // Filter out anything in the future (relative to `now`) and sort desc by date.
  const filtered = tx
    .filter((t) => parseDateSafe(t.date) <= now)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

  // Build a few default budgets for the current month to make the UI feel alive.
  const currentMonth = format(now, 'yyyy-MM')
  const budgets: AppData['budgets'] = [
    { id: `budget-${counter++}`, category: 'Food', limit: 5000, month: currentMonth },
    { id: `budget-${counter++}`, category: 'Transport', limit: 2000, month: currentMonth },
    { id: `budget-${counter++}`, category: 'Entertainment', limit: 1000, month: currentMonth },
    { id: `budget-${counter++}`, category: 'Shopping', limit: 2000, month: currentMonth },
  ]

  // One savings goal.
  const savingsGoals: AppData['savingsGoals'] = [
    {
      id: `goal-${counter++}`,
      name: 'New laptop',
      targetAmount: 75000,
      savedAmount: 28000,
      targetDate: format(new Date(now.getFullYear() + 1, now.getMonth(), 15), 'yyyy-MM-dd'),
      createdAt: iso(subDays(now, 90)),
    },
  ]

  return {
    transactions: filtered,
    budgets,
    savingsGoals,
    isDemoData: true,
    monthlySpendingTarget: null,
  }
}

function addExpense(
  tx: Transaction[],
  id: () => string,
  d: Date,
  merchant: string,
  amount: number,
  category: Category,
) {
  tx.push({
    id: id(),
    date: format(d, 'yyyy-MM-dd'),
    merchant,
    amount,
    type: 'expense',
    category,
    note: 'Demo data',
  })
}

function parseDateSafe(iso: string): Date {
  try {
    return new Date(iso)
  } catch {
    return new Date(0)
  }
}
