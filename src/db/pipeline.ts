import { getDb } from "@/src/db"
import { seedPipelines } from "@/src/data/seed/pipeline"
import { staff } from "@/src/data/seed/staff"
import type {
  BranchPipeline,
  PipelineSource,
  PipelineStatus,
  PipelineTask,
  PipelineVisit,
} from "@/src/types/entities"
import type { PipelineInput, VisitInput } from "@/src/domain/pipeline"
import { randomUUID } from "node:crypto"

let tablesEnsured = false

function staffName(nip: string): string {
  return staff.find((member) => member.nip === nip)?.name ?? nip
}

export async function ensurePipelineTables() {
  if (tablesEnsured) return
  const sql = getDb()
  if (!sql) return
  await sql`
    CREATE TABLE IF NOT EXISTS pipelines (
      id TEXT PRIMARY KEY,
      branch_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      source TEXT NOT NULL,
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
      follow_up_result TEXT NOT NULL,
      note TEXT,
      photo_url TEXT,
      visitor_nip TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS pipeline_tasks (
      id TEXT PRIMARY KEY,
      pipeline_id TEXT NOT NULL REFERENCES pipelines(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      done BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `
  await sql`CREATE INDEX IF NOT EXISTS pipelines_branch_idx ON pipelines(branch_id)`
  await sql`CREATE INDEX IF NOT EXISTS pipeline_visits_pipeline_idx ON pipeline_visits(pipeline_id)`
  await sql`CREATE INDEX IF NOT EXISTS pipeline_tasks_pipeline_idx ON pipeline_tasks(pipeline_id)`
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
        id, branch_id, customer_name, source, status, potential_value, account_number,
        reason_not_interested, creator_nip, creator_name, next_visit_date
      ) VALUES (
        ${seed.id}, ${seed.branchId}, ${seed.customerName}, ${seed.source}, ${seed.status},
        ${seed.potentialValue}, ${seed.accountNumber}, ${seed.reasonNotInterested}, ${seed.creatorNip},
        ${staffName(seed.creatorNip)}, ${seed.nextVisitDate}
      )
      ON CONFLICT (id) DO NOTHING
    `
    for (const visit of seed.visits) {
      await sql`
        INSERT INTO pipeline_visits (id, pipeline_id, visit_date, follow_up_result, note, visitor_nip)
        VALUES (${randomUUID()}, ${seed.id}, ${visit.visitDate}, ${visit.followUpResult}, ${visit.note}, ${visit.visitorNip})
      `
    }
    for (const task of seed.tasks) {
      await sql`
        INSERT INTO pipeline_tasks (id, pipeline_id, title, done)
        VALUES (${randomUUID()}, ${seed.id}, ${task.title}, ${task.done})
      `
    }
  }
}

type Row = Record<string, unknown>

function toPipeline(row: Row, visits: PipelineVisit[], tasks: PipelineTask[]): BranchPipeline {
  return {
    id: String(row.id),
    branchId: String(row.branchId),
    customerName: String(row.customerName),
    source: row.source as PipelineSource,
    status: row.status as PipelineStatus,
    potentialValue: row.potentialValue === null ? null : Number(row.potentialValue),
    accountNumber: row.accountNumber ? String(row.accountNumber) : null,
    reasonNotInterested: row.reasonNotInterested ? String(row.reasonNotInterested) : null,
    creatorNip: String(row.creatorNip),
    creatorName: String(row.creatorName),
    nextVisitDate: row.nextVisitDate ? String(row.nextVisitDate) : null,
    visitClosed: Boolean(row.visitClosed),
    createdAt: String(row.createdAt),
    updatedAt: String(row.updatedAt),
    visits,
    tasks,
  }
}

const PIPELINE_COLUMNS = `
  id, branch_id AS "branchId", customer_name AS "customerName", source, status,
  potential_value AS "potentialValue", account_number AS "accountNumber",
  reason_not_interested AS "reasonNotInterested", creator_nip AS "creatorNip",
  creator_name AS "creatorName", TO_CHAR(next_visit_date, 'YYYY-MM-DD') AS "nextVisitDate",
  visit_closed AS "visitClosed",
  TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt",
  TO_CHAR(updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "updatedAt"
`

async function attachChildren(sql: NonNullable<ReturnType<typeof getDb>>, rows: Row[]): Promise<BranchPipeline[]> {
  if (rows.length === 0) return []
  const ids = rows.map((row) => String(row.id))
  const visitRows = await sql`
    SELECT id, pipeline_id AS "pipelineId", TO_CHAR(visit_date, 'YYYY-MM-DD') AS "visitDate",
      follow_up_result AS "followUpResult", note, photo_url AS "photoUrl", visitor_nip AS "visitorNip",
      TO_CHAR(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS "createdAt"
    FROM pipeline_visits WHERE pipeline_id = ANY(${ids}) ORDER BY visit_date DESC, created_at DESC
  `
  const taskRows = await sql`
    SELECT id, pipeline_id AS "pipelineId", title, done FROM pipeline_tasks
    WHERE pipeline_id = ANY(${ids}) ORDER BY created_at ASC
  `
  return rows.map((row) => {
    const id = String(row.id)
    const visits = visitRows
      .filter((visit) => String(visit.pipelineId) === id)
      .map((visit): PipelineVisit => ({
        id: String(visit.id),
        pipelineId: id,
        visitDate: String(visit.visitDate),
        followUpResult: String(visit.followUpResult),
        note: visit.note ? String(visit.note) : null,
        photoUrl: visit.photoUrl ? String(visit.photoUrl) : null,
        visitorNip: String(visit.visitorNip),
        createdAt: String(visit.createdAt),
      }))
    const tasks = taskRows
      .filter((task) => String(task.pipelineId) === id)
      .map((task): PipelineTask => ({ id: String(task.id), pipelineId: id, title: String(task.title), done: Boolean(task.done) }))
    return toPipeline(row, visits, tasks)
  })
}

export async function listPipelines(branchId: string | null): Promise<BranchPipeline[]> {
  const sql = getDb()
  if (!sql) return []
  await ensurePipelineTables()
  await seedPipelinesIfEmpty()
  const rows = branchId
    ? await sql.query(`SELECT ${PIPELINE_COLUMNS} FROM pipelines WHERE branch_id = $1 ORDER BY updated_at DESC`, [branchId])
    : await sql.query(`SELECT ${PIPELINE_COLUMNS} FROM pipelines ORDER BY updated_at DESC`)
  return attachChildren(sql, rows as Row[])
}

export async function getPipeline(id: string): Promise<BranchPipeline | null> {
  const sql = getDb()
  if (!sql) return null
  await ensurePipelineTables()
  await seedPipelinesIfEmpty()
  const rows = await sql.query(`SELECT ${PIPELINE_COLUMNS} FROM pipelines WHERE id = $1`, [id])
  const [pipeline] = await attachChildren(sql, rows as Row[])
  return pipeline ?? null
}

export async function createPipeline(id: string, branchId: string, creatorNip: string, creatorName: string, input: PipelineInput) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await ensurePipelineTables()
  await sql`
    INSERT INTO pipelines (
      id, branch_id, customer_name, source, status, potential_value, account_number,
      reason_not_interested, creator_nip, creator_name, next_visit_date
    ) VALUES (
      ${id}, ${branchId}, ${input.customerName}, ${input.source}, ${input.status}, ${input.potentialValue},
      ${input.accountNumber}, ${input.reasonNotInterested}, ${creatorNip}, ${creatorName}, ${input.nextVisitDate}
    )
  `
}

export async function updatePipeline(id: string, input: PipelineInput, visitClosed: boolean) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql`
    UPDATE pipelines SET
      customer_name = ${input.customerName}, source = ${input.source}, status = ${input.status},
      potential_value = ${input.potentialValue}, account_number = ${input.accountNumber},
      reason_not_interested = ${input.reasonNotInterested}, next_visit_date = ${input.nextVisitDate},
      visit_closed = ${visitClosed}, updated_at = NOW()
    WHERE id = ${id}
  `
}

export async function deletePipeline(id: string) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql`DELETE FROM pipelines WHERE id = ${id}`
}

export async function addVisit(pipelineId: string, visitorNip: string, input: VisitInput, photoUrl: string | null) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql`
    INSERT INTO pipeline_visits (id, pipeline_id, visit_date, follow_up_result, note, photo_url, visitor_nip)
    VALUES (${randomUUID()}, ${pipelineId}, ${input.visitDate}, ${input.followUpResult}, ${input.note}, ${photoUrl}, ${visitorNip})
  `
  await sql`UPDATE pipelines SET updated_at = NOW() WHERE id = ${pipelineId}`
}

export async function addTask(pipelineId: string, title: string) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql`INSERT INTO pipeline_tasks (id, pipeline_id, title) VALUES (${randomUUID()}, ${pipelineId}, ${title})`
}

export async function setTaskDone(taskId: string, pipelineId: string, done: boolean) {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  await sql`UPDATE pipeline_tasks SET done = ${done} WHERE id = ${taskId} AND pipeline_id = ${pipelineId}`
}

/** Marks pipelines whose visit is scheduled for `today` as closed. Returns how many were closed. */
export async function closeTodaysVisits(branchId: string, pipelineIds: string[], today: string): Promise<number> {
  const sql = getDb()
  if (!sql) throw new Error("Database belum dikonfigurasi")
  if (pipelineIds.length === 0) return 0
  const rows = await sql`
    UPDATE pipelines SET visit_closed = TRUE, updated_at = NOW()
    WHERE branch_id = ${branchId} AND id = ANY(${pipelineIds})
      AND next_visit_date = ${today} AND visit_closed = FALSE
    RETURNING id
  `
  return rows.length
}
