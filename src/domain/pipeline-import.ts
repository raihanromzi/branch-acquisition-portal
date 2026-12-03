import type { PipelinePeriod, PipelineStatus } from "@/src/types/entities"

/** A worksheet read as plain rows (row arrays, as produced by a spreadsheet reader). Pure: no I/O here. */
export interface ImportSheet {
  name: string
  rows: unknown[][]
}

export interface ImportedPipeline {
  sheet: string
  /** 1-based row number in the sheet, for error reports. */
  row: number
  category: string
  branchId: string
  customerName: string
  accountNumber: string | null
  potentialValue: number | null
  status: PipelineStatus
  reasonNotInterested: string | null
}

export interface ImportSkip {
  sheet: string
  row: number
  reason: string
}

export interface ImportResult {
  period: PipelinePeriod | null
  pipelines: ImportedPipeline[]
  /** Sheets that had a pipeline table, with how many rows each produced. */
  importedSheets: { name: string; count: number }[]
  /** Sheets with no pipeline table (for example summary or analysis sheets). */
  ignoredSheets: string[]
  skipped: ImportSkip[]
  warnings: string[]
}

/** Branch code columns, in priority order. A row whose value is not a known branch code is skipped. */
const BRANCH_HEADERS = ["kode cabang", "kode_branch", "branch", "cabang", "no cabang"]
/** Customer name columns, in priority order. */
const CUSTOMER_HEADERS = [
  "nama nasabah",
  "nama pipeline",
  "nama merchant",
  "nama dokter",
  "nama sppg",
  "nama perusahaan",
  "nama lengkap",
  "nama nasabah/perusahaan",
  "debitur perusahaan",
  "nasabah",
  "mitraname",
  "merchantdbaname",
  "sname",
  "name",
  "nama",
]
const ACCOUNT_HEADERS = ["nomor rekening (jika deal)", "nomor rekening", "no rekening", "norekening"]
const POTENTIAL_HEADERS = ["nilai potensi", "potensi"]
const CYCLE_HEADERS = ["cycle"]
const REASON_HEADERS = ["alasan tidak berminat"]
const HEADER_SCAN_ROWS = 15
const SUMMARY_SHEET = "Detail Pipeline"
/** Excel serial day 0 is 1899-12-30 for dates after 1900-03-01. */
const EXCEL_EPOCH_MS = Date.UTC(1899, 11, 30)
const DAY_MS = 86_400_000

export function normalizeHeader(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().toLowerCase()
}

function cellText(value: unknown): string {
  if (value === null || value === undefined) return ""
  return String(value).trim()
}

/** Converts an Excel serial day or an ISO day string into YYYY-MM-DD. Returns null when it is neither. */
export function toIsoFromCell(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    const date = new Date(EXCEL_EPOCH_MS + Math.round(value) * DAY_MS)
    return date.toISOString().slice(0, 10)
  }
  const text = cellText(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text
  return null
}

/** Finds the Start Date and End Date cells on the summary sheet. */
export function detectPeriod(sheets: ImportSheet[]): PipelinePeriod | null {
  const summary = sheets.find((sheet) => sheet.name === SUMMARY_SHEET)
  if (!summary) return null
  let startDate: string | null = null
  let endDate: string | null = null
  for (const row of summary.rows) {
    row.forEach((cell, index) => {
      const label = normalizeHeader(cell)
      if (label !== "start date" && label !== "end date") return
      const value = row.slice(index + 1).map(toIsoFromCell).find((iso) => iso !== null) ?? null
      if (label === "start date" && !startDate) startDate = value
      if (label === "end date" && !endDate) endDate = value
    })
  }
  if (!startDate || !endDate || startDate > endDate) return null
  return { startDate, endDate }
}

/** Parses a cycle cell such as "Cycle 2. On Progress". Unknown or blank cells start at Visit/Call. */
export function parseCycle(value: unknown): PipelineStatus {
  const text = normalizeHeader(value)
  if (text.includes("decline")) return "DECLINED"
  if (text.includes("wondeal") || text.includes("won")) return "WON"
  if (text.includes("on progress")) return "ON_PROGRESS"
  return "VISIT_CALL"
}

function findColumn(headers: string[], candidates: string[]): number {
  for (const candidate of candidates) {
    const index = headers.indexOf(candidate)
    if (index >= 0) return index
  }
  return -1
}

/** Above this, a value is a data-entry error (for example digits run together). Keeps it inside the BIGINT column. */
export const MAX_POTENTIAL_VALUE = 1_000_000_000_000_000

/** Parses Rupiah potential. `invalid` is true when the cell has a value that is out of range. */
export function parsePotential(value: unknown): { value: number | null; invalid: boolean } {
  let parsed: number | null
  if (typeof value === "number") {
    parsed = Number.isFinite(value) && value >= 0 ? Math.round(value) : null
  } else {
    const digits = cellText(value).replace(/[^\d]/g, "")
    parsed = digits === "" ? null : Number(digits)
  }
  if (parsed === null) return { value: null, invalid: false }
  if (parsed > MAX_POTENTIAL_VALUE) return { value: null, invalid: true }
  return { value: parsed, invalid: false }
}

function parseAccount(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value))
  const digits = cellText(value).replace(/\D/g, "")
  return digits === "" ? null : digits
}

function parseBranchCode(value: unknown): string {
  if (typeof value === "number" && Number.isFinite(value)) return String(Math.trunc(value))
  return cellText(value)
}

/**
 * Maps the HQ workbook to pipeline rows. A sheet is a pipeline table when it has a Kode Cabang header
 * and a customer-name header. Each data row becomes one pipeline, with the sheet name as its category.
 */
export function mapImportWorkbook(sheets: ImportSheet[], knownBranchIds: ReadonlySet<string>): ImportResult {
  const result: ImportResult = {
    period: detectPeriod(sheets),
    pipelines: [],
    importedSheets: [],
    ignoredSheets: [],
    skipped: [],
    warnings: [],
  }
  if (!result.period) result.warnings.push(`Tanggal periode (Start Date dan End Date) tidak ditemukan di sheet ${SUMMARY_SHEET}.`)

  let invalidPotential = 0
  for (const sheet of sheets) {
    const headerIndex = sheet.rows
      .slice(0, HEADER_SCAN_ROWS)
      .findIndex((row) => row.some((cell) => BRANCH_HEADERS.includes(normalizeHeader(cell))))
    if (headerIndex < 0) {
      result.ignoredSheets.push(sheet.name)
      continue
    }
    const headers = (sheet.rows[headerIndex] ?? []).map(normalizeHeader)
    const branchCol = findColumn(headers, BRANCH_HEADERS)
    const customerCol = findColumn(headers, CUSTOMER_HEADERS)
    if (customerCol < 0) {
      result.ignoredSheets.push(sheet.name)
      continue
    }
    const accountCol = findColumn(headers, ACCOUNT_HEADERS)
    const potentialCol = findColumn(headers, POTENTIAL_HEADERS)
    const cycleCol = findColumn(headers, CYCLE_HEADERS)
    const reasonCol = findColumn(headers, REASON_HEADERS)

    let count = 0
    sheet.rows.slice(headerIndex + 1).forEach((row, offset) => {
      const rowNumber = headerIndex + 2 + offset
      const customerName = cellText(row[customerCol])
      const branchCode = parseBranchCode(row[branchCol])
      if (!customerName && !branchCode) return // blank row
      if (!customerName) return result.skipped.push({ sheet: sheet.name, row: rowNumber, reason: "Nama nasabah kosong" })
      if (!branchCode) return result.skipped.push({ sheet: sheet.name, row: rowNumber, reason: "Kode cabang kosong" })
      if (!knownBranchIds.has(branchCode)) {
        // Non-area rows (for example BOD BOC debtors outside Gentengkali) have no branch here, so they are not imported.
        const reason = /^non area/i.test(branchCode)
          ? "Nasabah di luar area (non area), tidak diimpor"
          : `Kode cabang ${branchCode} tidak dikenal`
        return result.skipped.push({ sheet: sheet.name, row: rowNumber, reason })
      }
      const status = cycleCol >= 0 ? parseCycle(row[cycleCol]) : "VISIT_CALL"
      const reason = reasonCol >= 0 ? cellText(row[reasonCol]) || null : null
      // Decline requires a reason (spec A2). Rows without one are rejected, not imported.
      if (status === "DECLINED" && !reason) {
        return result.skipped.push({ sheet: sheet.name, row: rowNumber, reason: "Status Decline tanpa alasan tidak berminat" })
      }
      const potential = potentialCol >= 0 ? parsePotential(row[potentialCol]) : { value: null, invalid: false }
      if (potential.invalid) invalidPotential += 1
      result.pipelines.push({
        sheet: sheet.name,
        row: rowNumber,
        category: sheet.name,
        branchId: branchCode,
        customerName,
        accountNumber: accountCol >= 0 ? parseAccount(row[accountCol]) : null,
        potentialValue: potential.value,
        status,
        reasonNotInterested: status === "DECLINED" ? reason : null,
      })
      count += 1
    })
    result.importedSheets.push({ name: sheet.name, count })
  }
  if (invalidPotential > 0) {
    result.warnings.push(`${invalidPotential} baris memiliki nilai potensi di luar batas dan dikosongkan.`)
  }
  return result
}
