import { calculateHealth, dropPercentage, DEFAULT_HEALTH_THRESHOLDS } from "./edc-health"
import type { ProductType, OperationalStatus } from "@/src/types/edc"

export const EDC_CSV_HEADERS = [
  "cif",
  "merchant_name",
  "product_type",
  "mid",
  "status",
  "sales_volume_current",
  "tx_count_current",
  "business_address",
  "latitude",
  "longitude",
]

export interface EdcCsvRow {
  cif: string
  merchant_name: string
  product_type: ProductType
  mid: string
  tid: string | null
  status: OperationalStatus
  sales_volume_current: number
  sales_volume_previous: number
  tx_count_current: number
  tx_count_previous: number
  business_address: string
  latitude: number | null
  longitude: number | null
  contact_phone: string | null
}

export type CsvParseResult =
  | { success: true; rows: EdcCsvRow[] }
  | { success: false; errors: string[] }

const PRODUCT_TYPES = new Set<EdcCsvRow["product_type"]>(["EDC", "LIVIN_MERCHANT", "BOTH"])
const OPERATIONAL_STATUSES = new Set<EdcCsvRow["status"]>(["ACTIVE", "INACTIVE"])

function asString(v: unknown): string {
  if (v === null || v === undefined) return ""
  return String(v).trim()
}

function asNumber(v: unknown): number {
  if (v === null || v === undefined || v === "") return 0
  const n = Number(String(v).replace(/,/g, ""))
  return Number.isFinite(n) ? n : 0
}

function normalizeHeader(h: string): string {
  return String(h)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
}

function parseCsvLine(line: string): string[] {
  const values: string[] = []
  let value = ""
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        value += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (char === "," && !quoted) {
      values.push(value)
      value = ""
    } else {
      value += char
    }
  }
  values.push(value)
  return values
}

export function parseEdcCsv(text: string): CsvParseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  if (lines.length === 0) return { success: false, errors: ["CSV kosong"] }

  const headerLine = lines[0]
  const rawHeaders = parseCsvLine(headerLine)
  const headers = rawHeaders.map(normalizeHeader)
  const required = new Set(EDC_CSV_HEADERS)
  const missing: string[] = []
  for (const r of required) {
    if (!headers.includes(r)) missing.push(r)
  }
  if (missing.length > 0) {
    return { success: false, errors: [`Kolom wajib tidak ditemukan: ${missing.join(", ")}`] }
  }

  const rows: EdcCsvRow[] = []
  const errors: string[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i])
    const get = (name: string): string => {
      const idx = headers.indexOf(name)
      return idx >= 0 ? asString(values[idx]) : ""
    }

    const productType = get("product_type") as ProductType
    if (!PRODUCT_TYPES.has(productType)) {
      errors.push(`Baris ${i + 1}: product_type harus EDC, LIVIN_MERCHANT, atau BOTH`)
      continue
    }

    const status = get("status") as OperationalStatus
    if (!OPERATIONAL_STATUSES.has(status)) {
      errors.push(`Baris ${i + 1}: status harus ACTIVE atau INACTIVE`)
      continue
    }

    rows.push({
      cif: get("cif"),
      merchant_name: get("merchant_name"),
      product_type: productType,
      mid: get("mid"),
      tid: get("tid") || null,
      status,
      sales_volume_current: asNumber(get("sales_volume_current")),
      sales_volume_previous: asNumber(get("sales_volume_previous")),
      tx_count_current: asNumber(get("tx_count_current")),
      tx_count_previous: asNumber(get("tx_count_previous")),
      business_address: get("business_address"),
      latitude: asNumber(get("latitude")) || null,
      longitude: asNumber(get("longitude")) || null,
      contact_phone: get("contact_phone") || null,
    })
  }

  if (errors.length > 0) return { success: false, errors }
  return { success: true, rows }
}

export function enrichHealth(rows: EdcCsvRow[]) {
  return rows.map((row) => {
    const healthStatus = calculateHealth(
      {
        status: row.status,
        salesVolumeCurrent: row.sales_volume_current,
        salesVolumePrevious: row.sales_volume_previous,
        txCountCurrent: row.tx_count_current,
      },
      DEFAULT_HEALTH_THRESHOLDS,
    )
    return {
      ...row,
      healthStatus,
      dropPercentage: dropPercentage(row.sales_volume_current, row.sales_volume_previous),
    }
  })
}
