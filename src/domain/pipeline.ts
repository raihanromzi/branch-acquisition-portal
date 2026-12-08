import {
  PIPELINE_STATUSES,
  type BranchPipeline,
  type PipelineStatus,
} from "@/src/types/entities"

export const PIPELINE_STATUS_LABEL: Record<PipelineStatus, string> = {
  VISIT_CALL: "Visit/Call Solutioning",
  ON_PROGRESS: "On Progress",
  WON: "Won Deal",
  DECLINED: "Decline",
}

export const VISIT_PHOTO_MAX_BYTES = 5 * 1024 * 1024
export const VISIT_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const
const ACCOUNT_NUMBER_MAX = 30
const NOTE_MAX = 200

export type FieldErrors = Record<string, string>

export type ValidationResult<T> =
  | { success: true; data: T }
  | { success: false; fieldErrors: FieldErrors }

/** Fields a branch user may change on an existing pipeline. Customer and category come from the import. */
export interface PipelineUpdateInput {
  status: PipelineStatus
  reasonNotInterested: string | null
  potentialValue: number | null
  accountNumber: string | null
  nextVisitDate: string | null
}

export interface VisitInput {
  visitDate: string
  status: PipelineStatus
  reasonNotInterested: string | null
}

/**
 * Only Kacab and branch staff of the pipeline's branch may change it. There is no creator-only rule.
 * Pipelines are created only by the Excel import, so no create check exists.
 */
export function canEditPipeline(pipeline: { branchId: string }, actor: { branchId: string } | undefined): boolean {
  return actor !== undefined && actor.branchId === pipeline.branchId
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

function isPipelineStatus(value: string): value is PipelineStatus {
  return (PIPELINE_STATUSES as readonly string[]).includes(value)
}

/** Shared cycle rules: a valid status, and a reason whenever the status is Decline. */
function validateCycle(raw: Record<string, unknown>, fieldErrors: FieldErrors): { status: PipelineStatus; reason: string | null } {
  const status = text(raw.status)
  if (!isPipelineStatus(status)) fieldErrors.status = "Pilih cycle yang valid."

  const reason = text(raw.reasonNotInterested) || null
  if (status === "DECLINED" && !reason) fieldErrors.reasonNotInterested = "Alasan tidak berminat wajib diisi untuk Decline."
  if (reason && reason.length > NOTE_MAX) fieldErrors.reasonNotInterested = `Maksimal ${NOTE_MAX} karakter.`

  return { status: isPipelineStatus(status) ? status : "VISIT_CALL", reason: status === "DECLINED" ? reason : null }
}

export function validatePipelineUpdate(raw: Record<string, unknown>): ValidationResult<PipelineUpdateInput> {
  const fieldErrors: FieldErrors = {}
  const { status, reason } = validateCycle(raw, fieldErrors)

  let potentialValue: number | null = null
  if (raw.potentialValue !== null && raw.potentialValue !== undefined && raw.potentialValue !== "") {
    const parsed = Number(raw.potentialValue)
    if (!Number.isInteger(parsed) || parsed < 0) fieldErrors.potentialValue = "Nilai harus bilangan bulat dan tidak negatif."
    else potentialValue = parsed
  }

  const accountNumber = text(raw.accountNumber) || null
  if (accountNumber && !/^\d+$/.test(accountNumber)) fieldErrors.accountNumber = "Nomor rekening hanya boleh angka."
  else if (accountNumber && accountNumber.length > ACCOUNT_NUMBER_MAX) fieldErrors.accountNumber = `Maksimal ${ACCOUNT_NUMBER_MAX} digit.`

  const nextVisitDate = text(raw.nextVisitDate) || null
  if (nextVisitDate && !isIsoDay(nextVisitDate)) fieldErrors.nextVisitDate = "Tanggal kunjungan berikutnya tidak valid."

  if (Object.keys(fieldErrors).length > 0) return { success: false, fieldErrors }
  return {
    success: true,
    data: { status, reasonNotInterested: reason, potentialValue, accountNumber, nextVisitDate },
  }
}

export function validateVisitInput(raw: Record<string, unknown>): ValidationResult<VisitInput> {
  const fieldErrors: FieldErrors = {}
  const visitDate = text(raw.visitDate)
  if (!isIsoDay(visitDate)) fieldErrors.visitDate = "Tanggal kunjungan wajib diisi."
  const { status, reason } = validateCycle(raw, fieldErrors)

  if (Object.keys(fieldErrors).length > 0) return { success: false, fieldErrors }
  return { success: true, data: { visitDate, status, reasonNotInterested: reason } }
}

/** Every visit needs a photo as evidence. Returns an error message, or null when the photo is acceptable. */
export function validateVisitPhoto(file: unknown): string | null {
  if (!(file instanceof File) || file.size === 0) return "Foto bukti kunjungan wajib diunggah."
  if (!(VISIT_PHOTO_TYPES as readonly string[]).includes(file.type)) return "Foto harus JPG, PNG, atau WEBP."
  if (file.size > VISIT_PHOTO_MAX_BYTES) return "Ukuran foto maksimal 5 MB."
  return null
}

/** Rows per page in the pipeline list. The list loads one page at a time. */
export const PIPELINE_PAGE_SIZE = 50
/** Upper bound for one page request. Excel export reads the scope in pages of this size. */
export const PIPELINE_PAGE_SIZE_MAX = 500

export interface PipelinePage {
  pipelines: BranchPipeline[]
  total: number
  page: number
  pageSize: number
}

export interface PipelineSummary extends PipelineMetrics {
  statusCounts: Record<PipelineStatus, number>
  categories: string[]
}

export interface PipelineMetrics {
  totalPipeline: number
  totalActivity: number
  /** Share of pipelines with at least one visit, 0 to 100, one decimal. */
  fuPercent: number
  /** Berminat: On Progress or Won Deal. */
  berminat: number
  /** Tidak Berminat: Decline. */
  tidakBerminat: number
  /** Belum FU: pipelines with no visit recorded. */
  belumFu: number
}

/** Dashboard metrics for one set of pipelines (one branch, or a filtered list). Derived, never stored. */
export function computePipelineMetrics(pipelines: BranchPipeline[]): PipelineMetrics {
  let totalActivity = 0
  let berminat = 0
  let tidakBerminat = 0
  let belumFu = 0
  for (const pipeline of pipelines) {
    totalActivity += pipeline.visits.length
    if (pipeline.status === "ON_PROGRESS" || pipeline.status === "WON") berminat += 1
    if (pipeline.status === "DECLINED") tidakBerminat += 1
    if (pipeline.visits.length === 0) belumFu += 1
  }
  const totalPipeline = pipelines.length
  const followedUp = totalPipeline - belumFu
  const fuPercent = totalPipeline === 0 ? 0 : Math.round((followedUp / totalPipeline) * 1000) / 10
  return { totalPipeline, totalActivity, fuPercent, berminat, tidakBerminat, belumFu }
}
