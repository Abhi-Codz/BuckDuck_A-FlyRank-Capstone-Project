import { format, parseISO } from 'date-fns'

/** Display money. Defaults to ₹ for India-first audience. */
export function formatMoney(value: number, currency = '₹'): string {
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  // Indian numbering: 1,23,456.78
  const parts = abs.toFixed(2).split('.')
  const intPart = parts[0] ?? ''
  const decPart = parts[1] ?? '00'
  let lastThree = intPart.slice(-3)
  const rest = intPart.slice(0, -3)
  if (rest !== '') {
    lastThree = ',' + lastThree
  }
  const formatted = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree
  return `${sign}${currency}${formatted}.${decPart}`
}

export function formatMoneyCompact(value: number, currency = '₹'): string {
  const sign = value < 0 ? '-' : ''
  const abs = Math.abs(value)
  if (abs >= 1_00_00_000) return `${sign}${currency}${(abs / 1_00_00_000).toFixed(1)}Cr`
  if (abs >= 1_00_000) return `${sign}${currency}${(abs / 1_00_000).toFixed(1)}L`
  if (abs >= 1_000) return `${sign}${currency}${(abs / 1_000).toFixed(1)}k`
  return `${sign}${currency}${abs.toFixed(0)}`
}

export function formatDate(iso: string): string {
  try {
    return format(parseISO(iso), 'd MMM yyyy')
  } catch {
    return iso
  }
}

export function formatDateShort(iso: string): string {
  try {
    return format(parseISO(iso), 'd MMM')
  } catch {
    return iso
  }
}

export function formatMonthYear(iso: string): string {
  try {
    return format(parseISO(iso + '-01'), 'MMMM yyyy')
  } catch {
    return iso
  }
}

export function currentMonth(): string {
  return format(new Date(), 'yyyy-MM')
}

export function percent(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return `${(value * 100).toFixed(1)}%`
}
