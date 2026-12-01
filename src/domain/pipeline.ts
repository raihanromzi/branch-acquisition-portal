import {
  PIPELINE_SOURCES,
  PIPELINE_STATUSES,
  type BranchPipeline,
  type PipelineSource,
  type PipelineStatus,
} from "@/src/types/entities"

export const PIPELINE_STATUS_LABEL: Record<PipelineStatus, string> = {
  VISIT_CALL: "Visit/Call Solutioning",
  ON_PROGRESS: "On Progress",
  WON: "Won Deal",
  DECLINED: "Decline",
}

export const PIPELINE_SOURCE_LABEL: Record<PipelineSource, string> = {
  REFERRAL: "Referral",
  COLD_CALL: "Cold call",
  WALK_IN: "Walk-in cabang",
  EXISTING_CUSTOMER: "Nasabah existing",
}

/** Won Deal and Decline close a pipeline. The creator can change status again to reopen it. */
export const TERMINAL_PIPELINE_STATUSES: readonly PipelineStatus[] = ["WON", "DECLINED"]

export const VISIT_PHOTO_MAX_BYTES = 5 * 1024 * 1024
export const VISIT_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
const CUSTOMER_NAME_MAX = 120
const ACCOUNT_NUMBER_MAX = 30
const FOLLOW_UP_MAX = 200
const NOTE_MAX = 1000
const TASK_TITLE_MAX = 160

export type FieldErrors = Record<string, string>

export interface PipelineInput {
  customerName: string
  source: PipelineSource
  status: PipelineStatus
  potentialValue: number | null
  accountNumber: string | null
  reasonNotInterested: string | null
  nextVisitDate: string | null
}

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; fieldErrors: FieldErrors }

/** Only the creator may change a pipeline. Supervisors use the batch closing action instead. */
export function canEditPipeline(pipeline: Pick<BranchPipeline, "creatorNip">, actorNip: string): boolean {
  return pipeline.creatorNip === actorNip
}

export function isIsoDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** Local calendar day as YYYY-MM-DD. */
export function toIsoDay(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

export function validatePipelineInput(raw: Record<string, unknown>): ValidationResult<PipelineInput> {
  const fieldErrors: FieldErrors = {}

  const customerName = text(raw.customerName)
  if (!customerName) fieldErrors.customerName = "Nama nasabah wajib diisi."
  else if (customerName.length > CUSTOMER_NAME_MAX) fieldErrors.customerName = `Maksimal ${CUSTOMER_NAME_MAX} karakter.`

  const source = text(raw.source) as PipelineSource
  if (!PIPELINE_SOURCES.includes(source)) fieldErrors.source = "Pilih sumber pipeline."

  const status = text(raw.status) as PipelineStatus
  if (!PIPELINE_STATUSES.includes(status)) fieldErrors.status = "Pilih status yang valid."

  let potentialValue: number | null = null
  if (raw.potentialValue !== null && raw.potentialValue !== undefined && raw.potentialValue !== "") {
    const parsed = Number(raw.potentialValue)
    if (!Number.isInteger(parsed) || parsed < 0) fieldErrors.potentialValue = "Nilai harus bilangan bulat dan tidak negatif."
    else potentialValue = parsed
  }

  const accountNumber = text(raw.accountNumber) || null
  if (accountNumber && !/^\d+$/.test(accountNumber)) fieldErrors.accountNumber = "Nomor rekening hanya boleh angka."
  else if (accountNumber && accountNumber.length > ACCOUNT_NUMBER_MAX) fieldErrors.accountNumber = `Maksimal ${ACCOUNT_NUMBER_MAX} digit.`

  const reasonNotInterested = text(raw.reasonNotInterested) || null
  if (status === "DECLINED" && !reasonNotInterested) {
    fieldErrors.reasonNotInterested = "Alasan tidak berminat wajib diisi untuk status Decline."
  }

  const nextVisitDate = text(raw.nextVisitDate) || null
  if (nextVisitDate && !isIsoDay(nextVisitDate)) fieldErrors.nextVisitDate = "Tanggal kunjungan tidak valid."

  if (Object.keys(fieldErrors).length > 0) return { success: false, fieldErrors }
  return {
    success: true,
    data: {
      customerName,
      source,
      status,
      potentialValue,
      accountNumber,
      reasonNotInterested: status === "DECLINED" ? reasonNotInterested : null,
      nextVisitDate,
    },
  }
}

export interface VisitInput {
  visitDate: string
  followUpResult: string
  note: string | null
}

export function validateVisitInput(raw: Record<string, unknown>): ValidationResult<VisitInput> {
  const fieldErrors: FieldErrors = {}
  const visitDate = text(raw.visitDate)
  if (!isIsoDay(visitDate)) fieldErrors.visitDate = "Tanggal kunjungan wajib diisi."

  const followUpResult = text(raw.followUpResult)
  if (!followUpResult) fieldErrors.followUpResult = "Hasil follow up wajib diisi."
  else if (followUpResult.length > FOLLOW_UP_MAX) fieldErrors.followUpResult = `Maksimal ${FOLLOW_UP_MAX} karakter.`

  const note = text(raw.note) || null
  if (note && note.length > NOTE_MAX) fieldErrors.note = `Maksimal ${NOTE_MAX} karakter.`

  if (Object.keys(fieldErrors).length > 0) return { success: false, fieldErrors }
  return { success: true, data: { visitDate, followUpResult, note } }
}

export function validateVisitPhoto(file: File): string | null {
  if (!(VISIT_PHOTO_TYPES as readonly string[]).includes(file.type)) return "Foto harus JPG, PNG, atau WEBP."
  if (file.size > VISIT_PHOTO_MAX_BYTES) return "Ukuran foto maksimal 5 MB."
  return null
}

export function validateTaskTitle(raw: unknown): ValidationResult<string> {
  const title = text(raw)
  if (!title) return { success: false, fieldErrors: { title: "Judul tugas wajib diisi." } }
  if (title.length > TASK_TITLE_MAX) return { success: false, fieldErrors: { title: `Maksimal ${TASK_TITLE_MAX} karakter.` } }
  return { success: true, data: title }
}

/** Pipelines whose next visit is today and not yet closed. */
export function selectBatchClosable(pipelines: BranchPipeline[], today: string): BranchPipeline[] {
  return pipelines.filter((pipeline) => pipeline.nextVisitDate === today && !pipeline.visitClosed)
}

/** Sum of potential value per status, for the branch summary bar. */
export function potentialByStatus(pipelines: BranchPipeline[]): Record<PipelineStatus, number> {
  const totals: Record<PipelineStatus, number> = { VISIT_CALL: 0, ON_PROGRESS: 0, WON: 0, DECLINED: 0 }
  for (const pipeline of pipelines) {
    totals[pipeline.status] += pipeline.potentialValue ?? 0
  }
  return totals
}
