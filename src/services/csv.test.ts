import { describe, expect, it } from 'vitest'
import { parseCsv, categorizeByKeyword } from './csv'

describe('parseCsv', () => {
  it('parses a valid CSV with all columns', () => {
    const csv = `date,merchant,amount,type,category,note
2026-08-01,Salary,38000,income,Income,August salary
2026-08-05,Swiggy,280,expense,Food,Lunch`
    const result = parseCsv(csv)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const [first, second] = result.transactions
    expect(result.transactions).toHaveLength(2)
    expect(first?.merchant).toBe('Salary')
    expect(first?.type).toBe('income')
    expect(second?.category).toBe('Food')
  })

  it('rejects empty input', () => {
    const r = parseCsv('')
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.error).toMatch(/empty/i)
  })

  it('rejects a CSV with no data rows', () => {
    const r = parseCsv('date,merchant,amount,type\n')
    expect(r.ok).toBe(false)
  })

  it('rejects a CSV with missing required columns', () => {
    const r = parseCsv('date,merchant\n2026-08-01,Test')
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.error).toMatch(/missing required column/i)
    expect(r.error).toMatch(/amount/)
  })

  it('skips rows with invalid dates and amounts', () => {
    const csv = `date,merchant,amount,type
2026-08-01,Good,100,expense
not-a-date,Bad,200,expense
2026-08-05,BadAmount,abc,expense
2026-08-10,Good2,150,expense`
    const r = parseCsv(csv)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.transactions).toHaveLength(2)
    expect(r.transactions.map((t) => t.merchant)).toEqual(['Good', 'Good2'])
  })

  it('deduplicates identical rows', () => {
    const csv = `date,merchant,amount,type
2026-08-01,Swiggy,280,expense
2026-08-01,Swiggy,280,expense
2026-08-01,Swiggy,280,expense`
    const r = parseCsv(csv)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.transactions).toHaveLength(1)
    expect(r.duplicatesSkipped).toBe(2)
  })

  it('handles quoted fields with embedded commas', () => {
    const csv = `date,merchant,amount,type
2026-08-01,"Blinkit, groceries, milk",820,expense`
    const r = parseCsv(csv)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.transactions[0]?.merchant).toBe('Blinkit, groceries, milk')
  })

  it('infers category from type when missing', () => {
    const csv = `date,merchant,amount,type
2026-08-01,Salary,5000,income
2026-08-02,Unknown,100,expense`
    const r = parseCsv(csv)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.transactions[0]?.category).toBe('Income')
    expect(r.transactions[1]?.category).toBe('Other')
  })

  it('parses a PhonePe statement that has preamble rows before the header', () => {
    /*
     * Real PhonePe exports start with a couple of metadata rows
     * ("Transaction Statement for <number>" and "Duration,...")
     * and a blank line before the actual column header. The
     * parser must skip those and still recognise the statement.
     */
    const csv = `Transaction Statement for 8002630392
Duration,"02 Jun, 2026 - 31 Aug, 2026"

Date,Time,Transaction Details,Transaction ID,UTR,Transaction Type,Credit/debit instrument,Amount
"Aug 31, 2026","07:42 PM","Paid to Jagannath xerox ","T2608311942472346465002","165856866042","DEBIT","Paid by XXXXXX6936","90"
"Aug 29, 2026","05:02 PM","Received from TARAN YARIEL TYAGI BONILLA","T2608291702347369326297","624198062687","CREDIT","Credited to XXXXXX6936","56.67"`
    const r = parseCsv(csv)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.transactions).toHaveLength(2)
    expect(r.transactions[0]?.merchant).toBe('Jagannath xerox')
    expect(r.transactions[0]?.type).toBe('expense')
    expect(r.transactions[0]?.date).toBe('2026-08-31')
    expect(r.transactions[0]?.amount).toBe(90)
    expect(r.transactions[1]?.type).toBe('income')
    expect(r.transactions[1]?.merchant).toBe(
      'TARAN YARIEL TYAGI BONILLA',
    )
    expect(r.transactions[1]?.amount).toBeCloseTo(56.67)
  })

  it('still surfaces a useful error when the CSV has no recognisable header', () => {
    const r = parseCsv('Transaction Statement for 8002630392\nDuration,"02 Jun - 31 Aug"\n')
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.error).toMatch(/missing required column/i)
  })
})

describe('categorizeByKeyword', () => {
  it('classifies food merchants', () => {
    expect(categorizeByKeyword('Zomato — lunch')).toBe('Food')
    expect(categorizeByKeyword('SWIGGY DINNER')).toBe('Food')
    expect(categorizeByKeyword('Blinkit groceries')).toBe('Food')
  })

  it('classifies transport', () => {
    expect(categorizeByKeyword('Uber ride')).toBe('Transport')
    expect(categorizeByKeyword('Petrol pump')).toBe('Transport')
  })

  it('classifies entertainment', () => {
    expect(categorizeByKeyword('Netflix subscription')).toBe('Entertainment')
    expect(categorizeByKeyword('PVR Cinemas')).toBe('Entertainment')
  })

  it('falls back to Other for unknowns', () => {
    expect(categorizeByKeyword('Mystery merchant 12345')).toBe('Other')
  })

  it('classifies income', () => {
    expect(categorizeByKeyword('Salary — Acme Corp')).toBe('Income')
    expect(categorizeByKeyword('Freelance gig')).toBe('Income')
  })
})
