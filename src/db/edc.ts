import { branches } from "@/src/data/seed/branches"
import { merchants as seedMerchants } from "@/src/data/seed/merchants"
import { calculateHealth, DEFAULT_HEALTH_THRESHOLDS, dropPercentage } from "@/src/domain/edc-health"
import { haversineMeters } from "@/src/domain/edc-geo"
import type {
  EdcMerchantDto,
  EdcSummary,
  EdcSummaryRow,
  EdcVisitRecord,
  HealthStatus,
  OperationalStatus,
  ProductType,
  RootCause,
} from "@/src/types/edc"
import { getDb } from "@/src/db"

let tableEnsured = false

interface MerchantFilters {
  branchId: string
  status?: HealthStatus | "ALL"
  product?: ProductType | "ALL"
  search?: string
}

interface MerchantRow {
  id: string
  branchId: string
  cif: string
  merchantName: string
  productType: ProductType
  mid: string
  tid: string | null
  status: "ACTIVE" | "INACTIVE"
  salesVolumeCurrent: number
  salesVolumePrevious: number
  txCountCurrent: number
  txCountPrevious: number
  healthStatus: HealthStatus
  businessAddress: string
  latitude: number | null
  longitude: number | null
  contactPhone: string | null
  visitCount: number
  lastVisitedAt: string | null
}

export async function ensureEdcTables() {
  if (tableEnsured) return
  const sql = getDb()
  if (!sql) return
  await sql`
    CREATE TABLE IF NOT EXISTS edc_merchants (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL,
      cif TEXT NOT NULL,
      merchant_name TEXT NOT NULL,
      product_type TEXT NOT NULL,
      mid TEXT NOT NULL UNIQUE,
      tid TEXT,
      status TEXT NOT NULL,
      sales_volume_current BIGINT NOT NULL DEFAULT 0,
      sales_volume_previous BIGINT NOT NULL DEFAULT 0,
      tx_count_current INTEGER NOT NULL DEFAULT 0,
      tx_count_previous INTEGER NOT NULL DEFAULT 0,
      health_status TEXT NOT NULL,
      business_address TEXT NOT NULL,
      latitude DOUBLE PRECISION,
      longitude DOUBLE PRECISION,
      contact_phone TEXT,
      last_uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS edc_visit_logs (
      id TEXT PRIMARY KEY,
      merchant_id TEXT NOT NULL REFERENCES edc_merchants(id) ON DELETE CASCADE,
      visit_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      visitor_name TEXT NOT NULL,
      root_cause TEXT NOT NULL,
      action_taken TEXT NOT NULL,
      notes TEXT
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS edc_merchants_branch_id_idx ON edc_merchants(branch_id)`
  await sql`CREATE INDEX IF NOT EXISTS edc_merchants_health_idx ON edc_merchants(health_status)`
  await sql`CREATE INDEX IF NOT EXISTS edc_visits_merchant_idx ON edc_visit_logs(merchant_id)`
  tableEnsured = true
}

function toDto(row: MerchantRow, refLat: number, refLng: number): EdcMerchantDto {
  const distanceMeters = row.latitude === null || row.longitude === null
    ? null
    : haversineMeters(refLat, refLng, row.latitude, row.longitude)
  return {
    ...row,
    dropPercentage: dropPercentage(row.salesVolumeCurrent, row.salesVolumePrevious),
    distanceMeters,
  }
}

/** Derives the EDC record for a seed merchant. Shared by DB seeding and the no-DB fallback. */
function seedEdcRecord(merchant: (typeof seedMerchants)[number]) {
  const productType: ProductType = merchant.edcStatus === "QRIS_ONLY" ? "LIVIN_MERCHANT" : "EDC"
  const status: OperationalStatus = merchant.edcStatus === "INACTIVE" ? "INACTIVE" : "ACTIVE"
  const salesVolumePrevious = Math.round(merchant.monthlySales * 1.25)
  const healthStatus = calculateHealth({
    status,
    salesVolumeCurrent: merchant.monthlySales,
    salesVolumePrevious,
    txCountCurrent: merchant.monthlyTransactions,
  })
  return { productType, status, salesVolumePrevious, healthStatus }
}

async function seedEdcMerchantsIfEmpty() {
  const sql = getDb()
  if (!sql) return
  const existing = await sql`SELECT id FROM edc_merchants LIMIT 1`
  if (existing.length > 0) return
  for (const merchant of seedMerchants) {
    const { productType, status, salesVolumePrevious, healthStatus } = seedEdcRecord(merchant)
    await sql`
      INSERT INTO edc_merchants (
        id, branch_id, cif, merchant_name, product_type, mid, tid, status,
        sales_volume_current, sales_volume_previous, tx_count_current, tx_count_previous,
        health_status, business_address, latitude, longitude, contact_phone
      ) VALUES (
        ${`EDC-${merchant.id}`}, ${merchant.branchId}, ${merchant.cif}, ${merchant.storeName}, ${productType},
        ${`MID-${merchant.id}`}, ${merchant.edcStatus === "QRIS_ONLY" ? null : `TID-${merchant.id}`}, ${status},
        ${merchant.monthlySales}, ${salesVolumePrevious}, ${merchant.monthlyTransactions}, ${Math.round(merchant.monthlyTransactions * 1.2)},
        ${healthStatus}, ${merchant.area}, ${merchant.latitude}, ${merchant.longitude}, null
      )
    `
  }
}

export async function fetchEdcMerchants(filters: MerchantFilters): Promise<{ summary: EdcSummary; merchants: EdcMerchantDto[] }> {
  const sql = getDb()
  const branch = branches.find((item) => item.id === filters.branchId) ?? branches[0]
  const empty: EdcSummary = { total: 0, redCount: 0, yellowCount: 0, greenCount: 0, completedVisitsThisMonth: 0 }
  if (!sql || !branch) return { summary: empty, merchants: [] }

  await ensureEdcTables()
  await seedEdcMerchantsIfEmpty()
  const query = `%${filters.search?.trim() ?? ""}%`
  const rows = await sql`
    SELECT
      m.id, m.branch_id AS "branchId", m.cif, m.merchant_name AS "merchantName", m.product_type AS "productType",
      m.mid, m.tid, m.status, m.sales_volume_current AS "salesVolumeCurrent", m.sales_volume_previous AS "salesVolumePrevious",
      m.tx_count_current AS "txCountCurrent", m.tx_count_previous AS "txCountPrevious", m.health_status AS "healthStatus",
      m.business_address AS "businessAddress", m.latitude, m.longitude, m.contact_phone AS "contactPhone",
      COUNT(v.id)::int AS "visitCount", MAX(v.visit_date)::text AS "lastVisitedAt"
    FROM edc_merchants m
    LEFT JOIN edc_visit_logs v ON v.merchant_id = m.id
    WHERE m.branch_id = ${branch.id}
      AND (${filters.status ?? "ALL"} = 'ALL' OR m.health_status = ${filters.status ?? "ALL"})
      AND (${filters.product ?? "ALL"} = 'ALL' OR m.product_type = ${filters.product ?? "ALL"})
      AND (m.merchant_name ILIKE ${query} OR m.cif ILIKE ${query} OR m.mid ILIKE ${query})
    GROUP BY m.id
  `
  const merchants = rows.map((row) => toDto({
    ...row,
    id: String(row.id), branchId: String(row.branchId), cif: String(row.cif), merchantName: String(row.merchantName),
    productType: row.productType as ProductType, mid: String(row.mid), tid: row.tid ? String(row.tid) : null,
    status: row.status as "ACTIVE" | "INACTIVE", salesVolumeCurrent: Number(row.salesVolumeCurrent),
    salesVolumePrevious: Number(row.salesVolumePrevious), txCountCurrent: Number(row.txCountCurrent),
    txCountPrevious: Number(row.txCountPrevious), healthStatus: row.healthStatus as HealthStatus,
    businessAddress: String(row.businessAddress), latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude), contactPhone: row.contactPhone ? String(row.contactPhone) : null,
    visitCount: Number(row.visitCount), lastVisitedAt: row.lastVisitedAt ? String(row.lastVisitedAt) : null,
  }, branch.latitude, branch.longitude)).toSorted((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity))
  const allRows = await sql`
    SELECT
      m.id, m.health_status AS "healthStatus",
      COUNT(v.id)::int AS "visitCount"
    FROM edc_merchants m
    LEFT JOIN edc_visit_logs v ON v.merchant_id = m.id
    WHERE m.branch_id = ${branch.id}
      AND (${filters.product ?? "ALL"} = 'ALL' OR m.product_type = ${filters.product ?? "ALL"})
      AND (m.merchant_name ILIKE ${query} OR m.cif ILIKE ${query} OR m.mid ILIKE ${query})
    GROUP BY m.id
  `
  const summary: EdcSummary = {
    total: allRows.length,
    redCount: allRows.filter((item) => item.healthStatus === "RED").length,
    yellowCount: allRows.filter((item) => item.healthStatus === "YELLOW").length,
    greenCount: allRows.filter((item) => item.healthStatus === "GREEN").length,
    completedVisitsThisMonth: allRows.reduce((total, item) => total + Number(item.visitCount), 0),
  }
  return { summary, merchants }
}

/**
 * All merchants reduced to dashboard fields. Without a database this reads the
 * seed merchants through the same derivation as DB seeding, so the prototype
 * still shows realistic numbers.
 */
export async function fetchEdcSummaryRows(): Promise<EdcSummaryRow[]> {
  const sql = getDb()
  if (!sql) {
    return seedMerchants.map((merchant) => {
      const record = seedEdcRecord(merchant)
      return {
        id: `EDC-${merchant.id}`,
        branchId: merchant.branchId,
        merchantName: merchant.storeName,
        productType: record.productType,
        status: record.status,
        healthStatus: record.healthStatus,
        salesVolumeCurrent: merchant.monthlySales,
        salesVolumePrevious: record.salesVolumePrevious,
      }
    })
  }

  await ensureEdcTables()
  await seedEdcMerchantsIfEmpty()
  const rows = await sql`
    SELECT id, branch_id AS "branchId", merchant_name AS "merchantName", product_type AS "productType",
      status, health_status AS "healthStatus", sales_volume_current AS "salesVolumeCurrent",
      sales_volume_previous AS "salesVolumePrevious"
    FROM edc_merchants
  `
  return rows.map((row) => ({
    id: String(row.id),
    branchId: String(row.branchId),
    merchantName: String(row.merchantName),
    productType: row.productType as ProductType,
    status: row.status as OperationalStatus,
    healthStatus: row.healthStatus as HealthStatus,
    salesVolumeCurrent: Number(row.salesVolumeCurrent),
    salesVolumePrevious: Number(row.salesVolumePrevious),
  }))
}

export async function fetchEdcVisits(merchantId: string): Promise<EdcVisitRecord[]> {
  const sql = getDb()
  if (!sql) return []
  await ensureEdcTables()
  const rows = await sql`
    SELECT id, merchant_id AS "merchantId", visit_date AS "visitDate", visitor_name AS "visitorName",
      root_cause AS "rootCause", action_taken AS "actionTaken", notes, visit_date AS "createdAt"
    FROM edc_visit_logs WHERE merchant_id = ${merchantId} ORDER BY visit_date DESC
  `
  return rows.map((row) => ({
    id: String(row.id), merchantId: String(row.merchantId), visitDate: String(row.visitDate),
    visitorName: String(row.visitorName), rootCause: row.rootCause as RootCause,
    actionTaken: String(row.actionTaken), notes: row.notes ? String(row.notes) : null, createdAt: String(row.createdAt),
  }))
}

export async function insertEdcVisit(input: Omit<EdcVisitRecord, "id" | "visitDate" | "createdAt">) {
  const sql = getDb()
  if (!sql) return null
  await ensureEdcTables()
  const id = `VIS-${crypto.randomUUID()}`
  await sql`
    INSERT INTO edc_visit_logs (id, merchant_id, visitor_name, root_cause, action_taken, notes)
    VALUES (${id}, ${input.merchantId}, ${input.visitorName}, ${input.rootCause}, ${input.actionTaken}, ${input.notes})
  `
  return id
}

interface UploadRow {
  cif: string
  merchant_name: string
  product_type: ProductType
  mid: string
  tid: string | null
  status: "ACTIVE" | "INACTIVE"
  sales_volume_current: number
  sales_volume_previous: number
  tx_count_current: number
  tx_count_previous: number
  business_address: string
  latitude: number | null
  longitude: number | null
  contact_phone: string | null
}

export async function bulkUpsertEdcMerchants(branchId: string, rows: UploadRow[]) {
  const sql = getDb()
  if (!sql) return { inserted: 0, updated: 0 }
  await ensureEdcTables()
  let inserted = 0
  let updated = 0
  for (const row of rows) {
    const healthStatus = calculateHealth(
      {
        status: row.status,
        salesVolumeCurrent: row.sales_volume_current,
        salesVolumePrevious: row.sales_volume_previous,
        txCountCurrent: row.tx_count_current,
      },
      DEFAULT_HEALTH_THRESHOLDS,
    )
    const existing = await sql`SELECT id FROM edc_merchants WHERE mid = ${row.mid}`
    if (existing.length > 0) {
      await sql`
        UPDATE edc_merchants SET
          cif = ${row.cif}, merchant_name = ${row.merchant_name}, product_type = ${row.product_type},
          tid = ${row.tid}, status = ${row.status}, sales_volume_current = ${row.sales_volume_current},
          sales_volume_previous = ${row.sales_volume_previous}, tx_count_current = ${row.tx_count_current},
          tx_count_previous = ${row.tx_count_previous}, health_status = ${healthStatus},
          business_address = ${row.business_address}, latitude = ${row.latitude}, longitude = ${row.longitude},
          contact_phone = ${row.contact_phone}, last_uploaded_at = NOW()
        WHERE mid = ${row.mid}
      `
      updated += 1
    } else {
      await sql`
        INSERT INTO edc_merchants (
          id, branch_id, cif, merchant_name, product_type, mid, tid, status,
          sales_volume_current, sales_volume_previous, tx_count_current, tx_count_previous,
          health_status, business_address, latitude, longitude, contact_phone
        ) VALUES (
          ${`EDC-${crypto.randomUUID()}`}, ${branchId}, ${row.cif}, ${row.merchant_name}, ${row.product_type},
          ${row.mid}, ${row.tid}, ${row.status}, ${row.sales_volume_current}, ${row.sales_volume_previous},
          ${row.tx_count_current}, ${row.tx_count_previous}, ${healthStatus}, ${row.business_address},
          ${row.latitude}, ${row.longitude}, ${row.contact_phone}
        )
      `
      inserted += 1
    }
  }
  return { inserted, updated }
}
