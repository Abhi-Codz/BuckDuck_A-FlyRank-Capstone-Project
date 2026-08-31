import type { Category, Transaction } from '../types'
import { CATEGORIES } from '../types'

export type CsvParseResult =
  | {
      ok: true
      transactions: Transaction[]
      duplicatesSkipped: number
      totalRows: number
    }
  | {
      ok: false
      error: string
    }

const REQUIRED_HEADERS = ['date', 'merchant', 'amount', 'type'] as const

/**
 * Parse a CSV string into BuckDuck transactions.
 *
 * Supported formats:
 *
 * 1. BuckDuck CSV
 *    date,merchant,amount,type,category,note
 *
 * 2. PhonePe statement CSV
 *    Date,Time,Transaction Details,Transaction ID,UTR,
 *    Transaction Type,Credit/debit instrument,Amount
 *
 * PhonePe:
 *   DEBIT  -> expense
 *   CREDIT -> income
 */
export function parseCsv(input: string): CsvParseResult {
  if (!input || !input.trim()) {
    return { ok: false, error: 'The file is empty.' }
  }

  const rows = splitCsv(input)

  if (rows.length < 2) {
    return {
      ok: false,
      error: 'The CSV needs a header row and at least one data row.',
    }
  }

  /*
   * Some exports (notably PhonePe) start with a few preamble
   * lines before the real column header, for example:
   *
   *   Transaction Statement for 8002630392
   *   Duration,"02 Jun, 2026 - 31 Aug, 2026"
   *                                          <- blank line
   *   Date,Time,Transaction Details,...
   *
   * `findHeaderRow` scans past that noise and returns the
   * actual header row + the index where data rows begin.
   */
  const { headerRow, dataStartIndex } = findHeaderRow(rows)

  if (!headerRow || headerRow.length === 0) {
    return {
      ok: false,
      error: 'The CSV does not contain a valid header row.',
    }
  }

  const headerCells = headerRow.map(normalizeHeader)

  /*
   * Trim preamble rows so downstream parsers can keep their
   * existing `for (let r = 1; r < rows.length; r++)` shape
   * without ever seeing the junk rows as data.
   */
  const headerAndData = [headerRow, ...rows.slice(dataStartIndex)]

  const idx: Record<string, number> = {}

  headerCells.forEach((header, index) => {
    idx[header] = index
  })

  /*
   * ------------------------------------------------------------
   * PhonePe detection
   * ------------------------------------------------------------
   */
  const isPhonePe =
    idx['date'] !== undefined &&
    idx['time'] !== undefined &&
    idx['transaction details'] !== undefined &&
    idx['transaction id'] !== undefined &&
    idx['transaction type'] !== undefined &&
    idx['amount'] !== undefined

  if (isPhonePe) {
    return parsePhonePeCsv(headerAndData, idx)
  }

  /*
   * ------------------------------------------------------------
   * Standard BuckDuck CSV
   * ------------------------------------------------------------
   */
  return parseStandardCsv(headerAndData, idx)
}

/**
 * Parse the normal BuckDuck CSV format.
 */
function parseStandardCsv(
  rows: string[][],
  idx: Record<string, number>,
): CsvParseResult {
  const missing = REQUIRED_HEADERS.filter(
    (header) => idx[header] === undefined,
  )

  if (missing.length) {
    return {
      ok: false,
      error:
        `Missing required column(s): ${missing.join(', ')}. ` +
        `Expected either a BuckDuck CSV ` +
        `(date, merchant, amount, type) ` +
        `or a PhonePe statement CSV.`,
    }
  }

  const seen = new Set<string>()
  const out: Transaction[] = []

  let totalRows = 0
  let duplicatesSkipped = 0
  let idCounter = 0

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]

    if (!row) continue
    if (row.every((cell) => cell.trim() === '')) continue

    totalRows++

    const date = getCell(row, idx['date']).trim()
    const merchant = getCell(row, idx['merchant']).trim()
    const amountStr = getCell(row, idx['amount']).trim()
    const typeStr = getCell(row, idx['type']).trim().toLowerCase()

    const categoryIdx = idx['category']
    const categoryStr =
      categoryIdx !== undefined
        ? getCell(row, categoryIdx).trim().toLowerCase()
        : ''

    const noteIdx = idx['note']
    const noteStr =
      noteIdx !== undefined
        ? getCell(row, noteIdx).trim() || undefined
        : undefined

    if (!isValidDate(date)) continue

    const amount = parseAmount(amountStr)

    if (!Number.isFinite(amount) || amount <= 0) continue

    const type: Transaction['type'] =
      typeStr === 'income' ? 'income' : 'expense'

    let category: Category

    if (categoryStr) {
      const match = CATEGORIES.find(
        (category) => category.toLowerCase() === categoryStr,
      )

      category =
        match ?? (type === 'income' ? 'Income' : 'Other')
    } else {
      category = categorizeByKeyword(merchant)

      if (type === 'income') {
        category = 'Income'
      }
    }

    const dedupKey =
      `${date}|${merchant.toLowerCase()}|${amount}|${type}`

    if (seen.has(dedupKey)) {
      duplicatesSkipped++
      continue
    }

    seen.add(dedupKey)

    out.push({
      id: `csv-${Date.now()}-${++idCounter}`,
      date,
      merchant: merchant || '(unknown)',
      amount,
      type,
      category,
      note: noteStr,
    })
  }

  if (out.length === 0) {
    return {
      ok: false,
      error:
        'No valid transactions found. Check that dates are YYYY-MM-DD and amounts are numbers.',
    }
  }

  return {
    ok: true,
    transactions: out,
    duplicatesSkipped,
    totalRows,
  }
}

/**
 * ------------------------------------------------------------
 * PhonePe CSV parser
 * ------------------------------------------------------------
 *
 * PhonePe exports rows similar to:
 *
 * Date,Time,Transaction Details,Transaction ID,UTR,
 * Transaction Type,Credit/debit instrument,Amount
 *
 * Example:
 *
 * Aug 31, 2026,07:42 PM,Paid to Jagannath xerox,...,DEBIT,...,90
 *
 * The parser converts these into BuckDuck's internal format.
 */
function parsePhonePeCsv(
  rows: string[][],
  idx: Record<string, number>,
): CsvParseResult {
  const seen = new Set<string>()
  const out: Transaction[] = []

  let totalRows = 0
  let duplicatesSkipped = 0
  let skippedRows = 0
  let idCounter = 0

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r]

    if (!row) continue
    if (row.every((cell) => cell.trim() === '')) continue

    totalRows++

    const rawDate = getCell(row, idx['date']).trim()
    const time = getCell(row, idx['time']).trim()

    const transactionDetails = getCell(
      row,
      idx['transaction details'],
    ).trim()

    const transactionId = getCell(
      row,
      idx['transaction id'],
    ).trim()

    const transactionType = getCell(
      row,
      idx['transaction type'],
    ).trim().toUpperCase()

    const amountStr = getCell(
      row,
      idx['amount'],
    ).trim()

    /*
     * Convert:
     *
     * Aug 31, 2026
     *
     * into:
     *
     * 2026-08-31
     */
    const date = parsePhonePeDate(rawDate)

    if (!date) {
      skippedRows++
      continue
    }

    const amount = parseAmount(amountStr)

    if (!Number.isFinite(amount) || amount <= 0) {
      skippedRows++
      continue
    }

    /*
     * PhonePe transaction type:
     *
     * DEBIT  = money leaving the account
     * CREDIT = money entering the account
     */
    let type: Transaction['type']

    if (transactionType === 'CREDIT') {
      type = 'income'
    } else if (transactionType === 'DEBIT') {
      type = 'expense'
    } else {
      /*
       * Unknown PhonePe transaction type.
       * Skip instead of incorrectly treating it as an expense.
       */
      skippedRows++
      continue
    }

    /*
     * Turn:
     *
     * "Paid to ZOMATO"
     *
     * into:
     *
     * "ZOMATO"
     *
     * Likewise:
     *
     * "Received from Rahul"
     *
     * becomes:
     *
     * "Rahul"
     */
    const merchant = extractPhonePeMerchant(
      transactionDetails,
      type,
    )

    /*
     * Automatically categorize using merchant/details.
     */
    let category: Category

    if (type === 'income') {
      category = 'Income'
    } else {
      category = categorizeByKeyword(
        `${merchant} ${transactionDetails}`,
      )
    }

    /*
     * Prefer PhonePe's Transaction ID for deduplication.
     *
     * This is much safer than:
     * date + merchant + amount
     *
     * because two legitimate transactions can have the
     * same merchant and amount on the same day.
     */
    const dedupKey = transactionId
      ? `phonepe:${transactionId}`
      : `${date}|${merchant.toLowerCase()}|${amount}|${type}`

    if (seen.has(dedupKey)) {
      duplicatesSkipped++
      continue
    }

    seen.add(dedupKey)

    /*
     * Keep useful PhonePe information in the note.
     */
    const noteParts: string[] = []

    if (time) {
      noteParts.push(`Time: ${time}`)
    }

    if (
      transactionDetails &&
      transactionDetails.toLowerCase() !== merchant.toLowerCase()
    ) {
      noteParts.push(`PhonePe: ${transactionDetails}`)
    }

    if (transactionId) {
      noteParts.push(`Transaction ID: ${transactionId}`)
    }

    const note =
      noteParts.length > 0
        ? noteParts.join(' • ')
        : undefined

    out.push({
      id: `phonepe-${Date.now()}-${++idCounter}`,
      date,
      merchant: merchant || '(unknown)',
      amount,
      type,
      category,
      note,
    })
  }

  if (out.length === 0) {
    return {
      ok: false,
      error:
        'No valid PhonePe transactions were found. Check that the statement contains valid dates, transaction types, and amounts.',
    }
  }

  return {
    ok: true,
    transactions: out,
    duplicatesSkipped,
    totalRows,
  }
}

/**
 * Convert PhonePe's date format:
 *
 * "Aug 31, 2026"
 *
 * to:
 *
 * "2026-08-31"
 */
function parsePhonePeDate(value: string): string | null {
  if (!value) return null

  const cleaned = value.trim()

  /*
   * Already ISO.
   */
  if (isValidDate(cleaned)) {
    return cleaned
  }

  /*
   * PhonePe format:
   *
   * Aug 31, 2026
   */
  const match = cleaned.match(
    /^([A-Za-z]{3,9})\s+(\d{1,2}),\s*(\d{4})$/,
  )

  if (!match) return null

  const monthName = match[1]
  const day = Number(match[2])
  const year = Number(match[3])

  if (!monthName || !Number.isFinite(day) || !Number.isFinite(year)) {
    return null
  }

  const months: Record<string, number> = {
    jan: 1,
    january: 1,
    feb: 2,
    february: 2,
    mar: 3,
    march: 3,
    apr: 4,
    april: 4,
    may: 5,
    jun: 6,
    june: 6,
    jul: 7,
    july: 7,
    aug: 8,
    august: 8,
    sep: 9,
    sept: 9,
    september: 9,
    oct: 10,
    october: 10,
    nov: 11,
    november: 11,
    dec: 12,
    december: 12,
  }

  const month = months[monthName.toLowerCase()]

  if (!month) return null

  const iso = [
    year.toString().padStart(4, '0'),
    month.toString().padStart(2, '0'),
    day.toString().padStart(2, '0'),
  ].join('-')

  return isValidDate(iso) ? iso : null
}

/**
 * Extract a cleaner merchant name from PhonePe's transaction details.
 *
 * Examples:
 *
 * "Paid to ZOMATO"
 * -> "ZOMATO"
 *
 * "Paid to Swiggy"
 * -> "Swiggy"
 *
 * "Received from Rahul"
 * -> "Rahul"
 *
 * If the text doesn't match a known pattern, use it unchanged.
 */
function extractPhonePeMerchant(
  details: string,
  type: Transaction['type'],
): string {
  const cleaned = details
    .replace(/\s+/g, ' ')
    .trim()

  if (!cleaned) {
    return '(unknown)'
  }

  const paidTo = cleaned.match(
    /^paid\s+to\s+(.+)$/i,
  )

  if (paidTo?.[1]) {
    return paidTo[1].trim()
  }

  const receivedFrom = cleaned.match(
    /^received\s+from\s+(.+)$/i,
  )

  if (receivedFrom?.[1]) {
    return receivedFrom[1].trim()
  }

  const refundFrom = cleaned.match(
    /^refund(?:\s+from)?\s+(.+)$/i,
  )

  if (refundFrom?.[1]) {
    return refundFrom[1].trim()
  }

  /*
   * Some PhonePe descriptions can contain:
   *
   * "Paid via ..."
   * "Received via ..."
   *
   * Don't destroy the information if we don't recognize it.
   */
  if (type === 'expense') {
    const paidVia = cleaned.match(
      /^paid\s+via\s+(.+)$/i,
    )

    if (paidVia?.[1]) {
      return paidVia[1].trim()
    }
  }

  return cleaned
}

/**
 * Deterministic keyword-based categorizer.
 *
 * Used as a fallback when AI categorization is unavailable and
 * as the default for new transactions.
 */
export function categorizeByKeyword(
  merchant: string,
): Category {
  const m = merchant.toLowerCase()

  /*
   * Food
   */
  if (
    /(zomato|swiggy|blinkit|bigbasket|zepto|instamart|dominos|mcdonalds|kfc|cafe|restaurant|food|grocer|grocery|dining|chai|kafe|mess|canteen|pizza|burger)/.test(
      m,
    )
  ) {
    return 'Food'
  }

  /*
   * Transport
   */
  if (
    /(uber|ola|rapido|metro|petrol|diesel|auto|bus|train|irctc|transport|fuel|cab|ride)/.test(
      m,
    )
  ) {
    return 'Transport'
  }

  /*
   * Shopping
   */
  if (
    /(amazon|flipkart|myntra|ajio|meesho|shopping|store|mall|apparel|clothing|fashion)/.test(
      m,
    )
  ) {
    return 'Shopping'
  }

  /*
   * Entertainment
   */
  if (
    /(netflix|spotify|hotstar|prime video|youtube|zee|sony|movie|cinema|pvr|inox|concert|game|gaming|steam|bookmyshow)/.test(
      m,
    )
  ) {
    return 'Entertainment'
  }

  /*
   * Bills
   */
  if (
    /(rent|electricity|water|gas|wifi|internet|recharge|bill|utility|bescom|airtel|jio|vi\b|vodafone|bsnl)/.test(
      m,
    )
  ) {
    return 'Bills'
  }

  /*
   * Education
   */
  if (
    /(book|course|udemy|coursera|udacity|college|tuition|exam|fee|class|education|school|kiit|xerox|stationery|notebook)/.test(
      m,
    )
  ) {
    return 'Education'
  }

  /*
   * Healthcare
   */
  if (
    /(pharma|pharmacy|hospital|clinic|doctor|medicine|apollo|medplus|health|care|diagnostic|medical)/.test(
      m,
    )
  ) {
    return 'Healthcare'
  }

  /*
   * Income
   */
  if (
    /(salary|payroll|stipend|freelance|invoice|payment received|refund|interest|credit|cashback|reward)/.test(
      m,
    )
  ) {
    return 'Income'
  }

  return 'Other'
}

function normalizeHeader(value: string): string {
  return value
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
}

/**
 * Find the real header row in a CSV that may have preamble
 * rows before it (PhonePe, bank statements, etc.).
 *
 * A row is considered a header when it has at least 2 cells
 * and contains the signatures of a financial transaction CSV:
 *
 *   - a "date" column, AND
 *   - an "amount" column, AND
 *   - either a "merchant" column (BuckDuck) or a
 *     "transaction details" column (PhonePe).
 *
 * Returns the header row plus the index where data rows start.
 *
 * If no row matches the signature, falls back to the first
 * non-empty row so the standard "Missing required column"
 * error can still help the user diagnose the problem.
 */
function findHeaderRow(rows: string[][]): {
  headerRow: string[]
  dataStartIndex: number
} {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]

    if (!row) continue
    if (row.length < 2) continue
    if (row.every((cell) => cell.trim() === '')) continue

    const normalized = row.map(normalizeHeader)

    const hasDate = normalized.includes('date')
    const hasAmount = normalized.includes('amount')
    const hasMerchant =
      normalized.includes('merchant') ||
      normalized.includes('transaction details')

    if (hasDate && hasAmount && hasMerchant) {
      return { headerRow: row, dataStartIndex: i + 1 }
    }
  }

  /*
   * No signature matched. Fall back to the first non-empty row
   * so the existing "Missing required column(s)" error still
   * surfaces a useful diagnostic for the user.
   */
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]

    if (!row) continue
    if (row.every((cell) => cell.trim() === '')) continue

    return { headerRow: row, dataStartIndex: i + 1 }
  }

  /*
   * parseCsv already guarantees rows.length >= 2, so this
   * branch is unreachable in practice. Be defensive anyway.
   */
  return { headerRow: [], dataStartIndex: 0 }
}

function parseAmount(value: string): number {
  if (!value) return NaN

  /*
   * Handles:
   *
   * 1,234.50
   * ₹1,234.50
   * 1234.50
   */
  const cleaned = value
    .replace(/₹/g, '')
    .replace(/,/g, '')
    .replace(/\s/g, '')
    .trim()

  return Number(cleaned)
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const [yearStr, monthStr, dayStr] = value.split('-')

  if (
    yearStr === undefined ||
    monthStr === undefined ||
    dayStr === undefined
  ) {
    return false
  }

  const year = Number(yearStr)
  const month = Number(monthStr)
  const day = Number(dayStr)

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  ) {
    return false
  }

  const date = new Date(
    Date.UTC(year, month - 1, day),
  )

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function getCell(
  row: string[],
  index: number | undefined,
): string {
  if (index === undefined) return ''
  return row[index] ?? ''
}

/**
 * Minimal CSV splitter.
 *
 * Handles:
 * - quoted fields
 * - commas inside quoted fields
 * - doubled quotes
 * - CRLF and LF line endings
 */
function splitCsv(input: string): string[][] {
  const rows: string[][] = []

  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i++) {
    const char = input[i]

    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          currentField += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        currentField += char
      }

      continue
    }

    if (char === '"') {
      inQuotes = true
      continue
    }

    if (char === ',') {
      currentRow.push(currentField)
      currentField = ''
      continue
    }

    if (char === '\n' || char === '\r') {
      currentRow.push(currentField)
      rows.push(currentRow)

      currentRow = []
      currentField = ''

      /*
       * Handle Windows CRLF.
       */
      if (
        char === '\r' &&
        input[i + 1] === '\n'
      ) {
        i++
      }

      continue
    }

    currentField += char
  }

  /*
   * Trailing field/row.
   */
  if (
    currentField !== '' ||
    currentRow.length > 0
  ) {
    currentRow.push(currentField)
    rows.push(currentRow)
  }

  return rows
}