import { EMPTY_APP_DATA, type AppData } from '../types'

const STORAGE_KEY = 'buckduck:data:v1'
const STORAGE_VERSION = 1

interface Envelope {
  version: number
  data: AppData
}

function isAppData(value: unknown): value is AppData {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    Array.isArray(v['transactions']) &&
    Array.isArray(v['budgets']) &&
    Array.isArray(v['savingsGoals']) &&
    typeof v['isDemoData'] === 'boolean'
  )
}

function normalizeAppData(data: AppData): AppData {
  const raw = (data as AppData & { monthlySpendingTarget?: unknown }).monthlySpendingTarget
  const monthlySpendingTarget =
    typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : null
  return { ...data, monthlySpendingTarget }
}

function safeParse(raw: string | null): AppData | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as unknown
    if (
      parsed &&
      typeof parsed === 'object' &&
      'version' in parsed &&
      'data' in parsed &&
      (parsed as Envelope).version === STORAGE_VERSION &&
      isAppData((parsed as Envelope).data)
    ) {
      return normalizeAppData((parsed as Envelope).data)
    }
    // Legacy or unwrapped: try the raw as AppData directly.
    if (isAppData(parsed)) return normalizeAppData(parsed)
    return null
  } catch {
    return null
  }
}

export function loadData(): AppData {
  if (typeof window === 'undefined') return EMPTY_APP_DATA
  const parsed = safeParse(window.localStorage.getItem(STORAGE_KEY))
  return parsed ?? EMPTY_APP_DATA
}

export function saveData(data: AppData): void {
  if (typeof window === 'undefined') return
  try {
    const envelope: Envelope = { version: STORAGE_VERSION, data }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch {
    // Quota exceeded or storage unavailable — fail silently. Deterministic
    // calculations still work in-memory for the current session.
  }
}

export function clearData(): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}

/** Returns true if storage appears corrupted; UI can offer a "Reset" option. */
export function isStorageCorrupted(): boolean {
  if (typeof window === 'undefined') return false
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (raw === null) return false
  return safeParse(raw) === null
}
