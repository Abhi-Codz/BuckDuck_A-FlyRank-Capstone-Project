import { describe, expect, it } from 'vitest'
import {
  EMPTY_TARGET_MESSAGE,
  INVALID_TARGET_MESSAGE,
  NON_POSITIVE_TARGET_MESSAGE,
  parseMonthlySpendingTarget,
} from './monthlySpendingTarget'

describe('parseMonthlySpendingTarget', () => {
  it('rejects an empty string', () => {
    expect(parseMonthlySpendingTarget('')).toEqual({ ok: false, error: EMPTY_TARGET_MESSAGE })
  })

  it('rejects whitespace-only input', () => {
    expect(parseMonthlySpendingTarget('   ')).toEqual({ ok: false, error: EMPTY_TARGET_MESSAGE })
  })

  it('rejects zero', () => {
    expect(parseMonthlySpendingTarget('0')).toEqual({ ok: false, error: NON_POSITIVE_TARGET_MESSAGE })
  })

  it('rejects a negative amount', () => {
    expect(parseMonthlySpendingTarget('-500')).toEqual({ ok: false, error: INVALID_TARGET_MESSAGE })
  })

  it('rejects non-numeric input', () => {
    expect(parseMonthlySpendingTarget('abc')).toEqual({ ok: false, error: INVALID_TARGET_MESSAGE })
  })

  it('accepts a positive rupee amount', () => {
    expect(parseMonthlySpendingTarget('5000')).toEqual({ ok: true, amount: 5000 })
  })

  it('trims surrounding whitespace before parsing', () => {
    expect(parseMonthlySpendingTarget('  2500.5  ')).toEqual({ ok: true, amount: 2500.5 })
  })
})
