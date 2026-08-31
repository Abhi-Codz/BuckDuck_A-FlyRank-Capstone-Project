import { z } from 'zod'

export const EMPTY_TARGET_MESSAGE = 'Enter a monthly spending target in rupees.'
export const INVALID_TARGET_MESSAGE = 'Enter a valid amount in rupees.'
export const NON_POSITIVE_TARGET_MESSAGE = 'Enter an amount greater than zero.'

/**
 * Form string → positive INR amount. Rejects empty, non-numeric,
 * zero, and negative values. Used by Settings before anything is saved.
 */
export const MonthlySpendingTargetInputSchema = z
  .string()
  .trim()
  .min(1, EMPTY_TARGET_MESSAGE)
  .refine((value) => /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value), INVALID_TARGET_MESSAGE)
  .transform((value) => Number(value))
  .refine((amount) => Number.isFinite(amount) && amount > 0, NON_POSITIVE_TARGET_MESSAGE)

export type ParseMonthlySpendingTargetResult =
  | { ok: true; amount: number }
  | { ok: false; error: string }

export function parseMonthlySpendingTarget(raw: string): ParseMonthlySpendingTargetResult {
  const parsed = MonthlySpendingTargetInputSchema.safeParse(raw)
  if (!parsed.success) {
    const first = parsed.error.issues[0]
    return { ok: false, error: first?.message ?? INVALID_TARGET_MESSAGE }
  }
  return { ok: true, amount: parsed.data }
}
