import { getDb } from "@/src/db"
import { seedPipelines } from "@/src/data/seed/pipeline"
import { staff } from "@/src/data/seed/staff"
import { monthBounds } from "@/src/domain/month"
import type { PipelineMetrics, PipelinePage, PipelineSummary, PipelineUpdateInput } from "@/src/domain/pipeline"
import type { ImportedPipeline } from "@/src/domain/pipeline-import"
import { PIPELINE_STATUSES, type BranchPipeline, type PipelinePeriod, type PipelineStatus, type PipelineVisit } from "@/src/types/entities"
import { randomUUID } from "node:crypto"

let tablesEnsured = false

/** Rows per multi-row INSERT during import. Keeps each statement well under the parameter limit. */
const IMPORT_CHUNK_SIZE = 200

function staffName(nip: string): string {
  return staff.find((member) => member.nip === nip)?.name ?? nip
}

/**
 * Creates the pipeline tables and applies the Amendment A2 changes. Existing databases keep their rows:
 * the legacy columns stay, but they are no longer required. Tasks are dropped with A2.
 */
export async function ensurePipelineTables() {
  if (tablesEnsured) return
  const sql = getDb()
  if (!sql) return
  await sql`
    CREATE TABLE IF NOT EXISTS pipelines (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      source TEXT,
      status TEXT NOT NULL,
      potential_value BIGINT,
      account_number TEXT,
      reason_not_interested TEXT,
      creator_nip TEXT NOT NULL,
      creator_name TEXT NOT NULL,
      next_visit_date DATE,
      visit_closed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS pipeline_visits (
      id TEXT PRIMARY KEY,
      pipeline_id TEXT NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
      visit_date DATE NOT NULL,
      follow_up_result TEXT,
      note TEXT,
      photo_url TEXT,
      visitor_nip TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS category TEXT`
  await sql`ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS period_start DATE`
  await sql`ALTER TABLE pipelines ADD COLUMN IF NOT EXISTS period_end DATE`
  await sql`ALTER TABLE pipelines ALTER COLUMN source DROP NOT NULL`
  await sql`ALTER TABLE pipeline_visits ADD COLUMN IF NOT EXISTS status TEXT`
  await sql`ALTER TABLE pipeline_visits ALTER COLUMN follow_up_result DROP NOT NULL`
  await sql`DROP TABLE IF EXISTS pipeline_tasks`
  await sql`CREATE INDEX IF NOT EXISTS pipelines_branch_idx ON pipelines(branch_id)`
  await sql`CREATE INDEX IF NOT EXISTS pipelines_period_idx ON pipelines(period_start, period_end)`
  await sql`CREATE INDEX IF NOT EXISTS pipeline_visits_pipeline_idx ON pipeline_visits(pipeline_id)`
  tablesEnsured = true
}

async function seedPipelinesIfEmpty() {
  const sql = getDb()
  if (!sql) return
  const existing = await sql`SELECT id FROM pipelines LIMIT 1`
  if (existing.length > 0) return
  for (const seed of seedPipelines) {
    await sql`
      INSERT INTO pipelines (
        id, branch_id, category, customer_name, status, potential_value, account_number,
        reason_not_interested, creator_nip, creator_name, next_visit_date, period_start, period_end
      ) VALUES (
        ${seed.id}, ${seed.branchId}, ${seed.category}, ${seed.customerName}, ${seed.status},
        ${seed.potentialValue}, ${seed.accountNumber}, ${seed.reasonNotInterested}, ${seed.creatorNip},
        ${staffName(seed.creatorNip)}, ${seed.nextVisitDate}, ${seed.period.startDate}, ${seed.period.endDate}
      )
      ON CONFLICT (id) DO NOTHING
    `
  }
}

type Row = Record<string, unknown>

function toPipeline(row: Row, visits: PipelineVisit[]): BranchPipeline {
  const period: PipelinePeriod | null =
    row.periodStart && row.periodEnd ? { startDate: String(row.periodStart), endDate: String(row.periodEnd) } : null
  return {
    id: String(row.id),
    branchId: String(row.branchId),
    category: row.category ? String(row.category) : null,
    customerName: String(row.customerName),
    accountNumber: row.accountNumber ? String(row.accountNumber) : null,
    potentialValue: row.potentialValue === null ? null : Number(row.potentialValue),
    status: row.status as PipelineStatus,
    reasonNotInterested: row.reasonNotInterested ? String(row.reasonNotInterested) : null,
    creatorNip: String(row.creatorNip),
    creatorName: String(row.creatorName),
    nextVisitDate: row.nextVisitDate ? String(row.nextVisitDate) : null,
    period,
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    visits,
  }
}

const PIPELINE_COLUMNS = `
  id, branch_id AS "branchId", category, customer_name AS "customerName", status,
  potential_value AS "potentialValue", account_number AS "accountNumber",
  reason_not_interested AS "reasonNotInterested", creator_nip AS "creatorNip",
  creator_name AS "creatorName", TO_CHAR(next_visit_date, 'YYYY-MM-DD') AS "nextVisitDate",
  TO_CHAR(period_start, 'YYYY-MM-DD') AS "periodStart", TO_CHAR(period_end, 'YYYY-MM-DD') AS "periodEnd",
  TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
  TO_CHAR(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt"
`

async function attachVisits(sql: NonNullable<ReturnType<typeof getDb>>, rows: Row[]): Promise<BranchPipeline[]> {
  if (rows.length === 0) return []
  const ids = rows.map((row) => String(row.id))
  const visitRows = await sql`
    SELECT id, pipeline_id AS "pipelineId", TO_CHAR(visit_date, 'YYYY-MM-DD') AS "visitDate",
      status, photo_url AS "photoUrl", visitor_nip AS "visitorNip",
      TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
    FROM pipeline_visits WHERE pipeline_id = ANY(${ids}) ORDER BY visit_date DESC, created_at DESC
  `
  return rows.map((row) => {
    const id = String(row.id)
    const visits = visitRows
      .filter((visit) => String(visit.pipelineId) === id)
      .map((visit): PipelineVisit => ({
        id: String(visit.id),
        pipelineId: id,
        visitDate: String(visit.visitDate),
        status: (visit.status ? String(visit.status) : "VISIT_CALL") as PipelineStatus,
        photoUrl: visit.photoUrl ? String(visit.photoUrl) : null,
        visitorNip: String(visit.visitorNip),
        createdAt: String(visit.createdAt),
      }))
    return toPipeline(row, visits)
  })
}

export interface PipelineListQuery {
  branchId: string | null
  page: number
  pageSize: number
  search: string
  category: string | null
  status: PipelineStatus | null
}

/** One page of pipelines with their visit logs, filtered on the server. */
export async function listPipelinePage(query: PipelineListQuery): Promise<PipelinePage> {
  const sql = getDb()
  if (!sql) return { pipelines: [], total: 0, page: query.page, pageSize: query.pageSize }
  await ensurePipelineTables()
  await seedPipelinesIfEmpty()

  const params: unknown[] = []
  const clauses: string[] = []
  const bind = (clause: string, value: unknown) => {
    params.push(value)
    clauses.push(clause.replace("?", `$${params.length}`))
  }
  if (query.branchId) bind("branch_id = ?", query.branchId)
  if (query.category) bind("category = ?", query.category)
  if (query.status) bind("status = ?", query.status)
  if (query.search) bind("customer_name ILIKE ?", `%${query.search.replace(/[\\%_]/g, "\\$&")}%`)
  const where = clauses.length > 0 ? `WHERE ${clauses.join(" AND ")}` : ""

  const [countRow] = (await sql.query(`SELECT COUNT(*)::int AS total FROM pipelines ${where}`, params)) as { total: number }[]
  const pageParams = [...params, query.pageSize, (query.page - 1) * query.pageSize]
  const rows = await sql.query(
    `SELECT ${PIPELINE_COLUMNS} FROM pipelines ${where} ORDER BY category, customer_name, id LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    pageParams,
  )
  return {
    pipelines: await attachVisits(sql, rows as Row[]),
    total: countRow?.total ?? 0,
    page: query.page,
    pageSize: query.pageSize,
  }
}

/**
 * Dashboard numbers for one branch (or all branches when branchId is null), optionally limited to pipelines
 * whose import period overlaps the month. Computed in SQL, not from the rows.
 */
export async function getPipelineSummary(branchId: string | null, month: string | null = null): Promise<PipelineSummary> {
  const empty: PipelineSummary = {
    totalPipeline: 0,
    totalActivity: 0,
    fuPercent: 0,
    berminat: 0,
    tidakBerminat: 0,
    belumFu: 0,
    statusCounts: Object.fromEntries(PIPELINE_STATUSES.map((status) => [status, 0])) as Record<PipelineStatus, number>,
    categories: [],
  }
  const sql = getDb()
  if (!sql) return empty
  await ensurePipelineTables()
  await seedPipelinesIfEmpty()

  // Each filter value is bound once. Every query below uses the same params array and the same placeholders.
  const params: unknown[] = []
  const placeholder = (value: unknown) => {
    params.push(value)
    return `$${params.length}`
  }
  const branchPlaceholder = branchId ? placeholder(branchId) : null
  const range = month ? monthBounds(month) : null
  const endPlaceholder = range ? placeholder(range.end) : null
  const startPlaceholder = range ? placeholder(range.start) : null
  const where = (alias: string, extra: string[] = []) => {
    const all = [
      ...(branchPlaceholder ? [`${alias}.branch_id = ${branchPlaceholder}`] : []),
      ...(range ? [`${alias}.period_start <= ${endPlaceholder} AND ${alias}.period_end >= ${startPlaceholder}`] : []),
      ...extra,
    ]
    return all.length > 0 ? `WHERE ${all.join(" AND ")}` : ""
  }

  const pipelineWhere = where("p")
  const activityWhere = where("q")
  const [totals] = (await sql.query(
    `SELECT COUNT(*)::int AS "totalPipeline",
       COUNT(*) FILTER (WHERE p.status IN ('ON_PROGRESS', 'WON'))::int AS berminat,
       COUNT(*) FILTER (WHERE p.status = 'DECLINED')::int AS "tidakBerminat",
       COUNT(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM pipeline_visits v WHERE v.pipeline_id = p.id))::int AS "belumFu",
       (SELECT COUNT(*)::int FROM pipeline_visits v JOIN pipelines q ON q.id = v.pipeline_id ${activityWhere}) AS "totalActivity"
     FROM pipelines p ${pipelineWhere}`,
    params,
  )) as Omit<PipelineMetrics, "fuPercent">[]
  const statusRows = (await sql.query(
    `SELECT p.status, COUNT(*)::int AS count FROM pipelines p ${pipelineWhere} GROUP BY p.status`,
    params,
  )) as { status: PipelineStatus; count: number }[]
  const categoryRows = (await sql.query(
    `SELECT DISTINCT p.category FROM pipelines p ${where("p", ["p.category IS NOT NULL"])} ORDER BY p.category`,
    params,
  )) as { category: string }[]

  const metrics = totals ?? { totalPipeline: 0, totalActivity: 0, berminat: 0, tidakBerminat: 0, belumFu: 0 }
  const followedUp = metrics.totalPipeline - metrics.belumFu
  const fuPercent = metrics.totalPipeline === 0 ? 0 : Math.round((followedUp / metrics.totalPipeline) * 1000) / 10
  const statusCounts = { ...empty.statusCounts }
  for (const row of statusRows) statusCounts[row.status] = row.count
  return { ...metrics, fuPercent, statusCounts, categories: categoryRows.map((row) => row.category) }
}

export async function getPipeline(id: string): Promise<BranchPipeline | null> {
  const sql = getDb()
  if (!sql) return null
  await ensurePipelineTables()
  await seedPipelinesIfEmpty()
  const rows = await sql.query(`SELECT ${PIPELINE_COLUMNS} FROM pipelines WHERE id = $1`, [id])
  const [pipeline] = await attachVisits(sql, rows as Row[])
  return pipeline ?? null
}

/** Rows and visit logs a re-import of this period would delete. Lets the UI warn before replacing. */
export async function previewPeriodReplacement(period: PipelinePeriod): Promise<{ pipelines: number; visits: number }> {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await ensurePipelineTables()
  const rows = await sql`
    SELECT COUNT(DISTINCT p.id)::int AS pipelines, COUNT(v.id)::int AS visits
    FROM pipelines p LEFT JOIN pipeline_visits v ON v.pipeline_id = p.id
    WHERE p.period_start = ${period.startDate} AND p.period_end = ${period.endDate}
  `
  const [row] = rows as { pipelines: number; visits: number }[]
  return { pipelines: row?.pipelines ?? 0, visits: row?.visits ?? 0 }
}

/**
 * Replaces every pipeline in the period with the imported rows. Visit logs of the replaced rows are
 * removed by the foreign key cascade. Returns how many pipelines were written.
 */
export async function replacePeriodWithImport(
  period: PipelinePeriod,
  rows: ImportedPipeline[],
  ids: string[],
  creatorNip: string,
): Promise<number> {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await ensurePipelineTables()
  const creatorName = staffName(creatorNip)

  // One transaction: a failed chunk leaves the previous period's data in place.
  const statements = [
    sql`DELETE FROM pipelines WHERE period_start = ${period.startDate} AND period_end = ${period.endDate}`,
  ]
  for (let start = 0; start < rows.length; start += IMPORT_CHUNK_SIZE) {
    const chunk = rows.slice(start, start + IMPORT_CHUNK_SIZE)
    const params: unknown[] = []
    const tuples = chunk.map((row, offset) => {
      const base = params.length
      params.push(
        ids[start + offset],
        row.branchId,
        row.category,
        row.customerName,
        row.status,
        row.potentialValue,
        row.accountNumber,
        row.reasonNotInterested,
        creatorNip,
        creatorName,
        period.startDate,
        period.endDate,
      )
      const marks = Array.from({ length: 12 }, (_, index) => `$${base + index + 1}`)
      return `(${marks.join(", ")})`
    })
    statements.push(
      sql.query(
        `INSERT INTO pipelines (
          id, branch_id, category, customer_name, status, potential_value, account_number,
          reason_not_interested, creator_nip, creator_name, period_start, period_end
        ) VALUES ${tuples.join(", ")}`,
        params,
      ),
    )
  }
  await sql.transaction(statements)
  return rows.length
}

export async function updatePipelineFields(id: string, input: PipelineUpdateInput) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql`
    UPDATE pipelines SET
      status = ${input.status}, reason_not_interested = ${input.reasonNotInterested},
      potential_value = ${input.potentialValue}, account_number = ${input.accountNumber},
      next_visit_date = ${input.nextVisitDate}, updated_at = NOW()
    WHERE id = ${id}
  `
}

/** Deletes one visit of a pipeline. Returns whether it existed and the photo URL to remove from storage. */
export async function deleteVisit(pipelineId: string, visitId: string): Promise<{ found: boolean; photoUrl: string | null }> {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  const rows = (await sql`
    DELETE FROM pipeline_visits WHERE id = ${visitId} AND pipeline_id = ${pipelineId} RETURNING photo_url
  `) as { photo_url: string | null }[]
  const [row] = rows
  return row ? { found: true, photoUrl: row.photo_url } : { found: false, photoUrl: null }
}

/** Records a visit and sets the pipeline's current cycle in one transaction. */
export async function addVisit(
  pipelineId: string,
  visitorNip: string,
  input: { visitDate: string; status: PipelineStatus; reasonNotInterested: string | null },
  photoUrl: string,
) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql.transaction([
    sql`
      INSERT INTO pipeline_visits (id, pipeline_id, visit_date, status, photo_url, visitor_nip)
      VALUES (${randomUUID()}, ${pipelineId}, ${input.visitDate}, ${input.status}, ${photoUrl}, ${visitorNip})
    `,
    sql`
      UPDATE pipelines SET status = ${input.status}, reason_not_interested = ${input.reasonNotInterested}, updated_at = NOW()
      WHERE id = ${pipelineId}
    `,
  ])
}
