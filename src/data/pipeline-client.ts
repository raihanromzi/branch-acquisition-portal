import { PIPELINE_PAGE_SIZE_MAX, type PipelinePage, type PipelineSummary } from "@/src/domain/pipeline"
import type { BranchPipeline, PipelinePeriod } from "@/src/types/entities"

export interface ApiFailure {
  ok: false
  error: string
  fieldErrors?: Record<string, string>
  /** Set on 409 when a re-import would replace existing visit logs. */
  requiresConfirmation?: boolean
  period?: PipelinePeriod
  existing?: { pipelines: number; visits: number }
}

export type ApiResult<T = void> = ({ ok: true } & T) | ApiFailure

interface ErrorBody {
  error?: string
  fieldErrors?: Record<string, string>
  requiresConfirmation?: boolean
  period?: PipelinePeriod
  existing?: { pipelines: number; visits: number }
}

async function readResult<T>(response: Response): Promise<ApiResult<T>> {
  const body = (await response.json().catch(() => ({}))) as ErrorBody & T
  if (!response.ok) {
    return {
      ok: false,
      error: body.error ?? "Permintaan gagal.",
      fieldErrors: body.fieldErrors,
      requiresConfirmation: body.requiresConfirmation,
      period: body.period,
      existing: body.existing,
    }
  }
  return { ok: true, ...body }
}

export interface PipelineQuery {
  branchId: string
  page: number
  pageSize: number
  search: string
  category: string
  status: string
}

/** Loads one page of the list. Filters and paging run on the server. */
export async function fetchPipelinePage(query: PipelineQuery): Promise<PipelinePage> {
  const params = new URLSearchParams({
    branchId: query.branchId,
    page: String(query.page),
    pageSize: String(query.pageSize),
    q: query.search,
    category: query.category,
    status: query.status,
  })
  const response = await fetch(`/api/pipelines?${params}`)
  if (!response.ok) throw new Error("Gagal memuat pipeline")
  return (await response.json()) as PipelinePage
}

export async function fetchPipelineSummary(branchId: string, month?: string): Promise<PipelineSummary> {
  const params = new URLSearchParams({ branchId })
  if (month) params.set("month", month)
  const response = await fetch(`/api/pipelines/summary?${params}`)
  if (!response.ok) throw new Error("Gagal memuat ringkasan pipeline")
  return (await response.json()) as PipelineSummary
}

/** Reads every pipeline in the scope, one server page at a time. Used by the Excel export only. */
export async function fetchAllPipelines(branchId: string): Promise<BranchPipeline[]> {
  const all: BranchPipeline[] = []
  for (let page = 1; ; page += 1) {
    const result = await fetchPipelinePage({
      branchId,
      page,
      pageSize: PIPELINE_PAGE_SIZE_MAX,
      search: "",
      category: "",
      status: "",
    })
    all.push(...result.pipelines)
    if (result.pipelines.length < PIPELINE_PAGE_SIZE_MAX || all.length >= result.total) return all
  }
}

export interface ImportSummary {
  imported: number
  period: PipelinePeriod
  replaced: { pipelines: number; visits: number }
  importedSheets: { name: string; count: number }[]
  ignoredSheets: string[]
  skippedCount: number
  skipped: { sheet: string; row: number; reason: string }[]
  warnings: string[]
}

/** Uploads the HQ workbook. Pass confirm=true to replace a period that already has visit logs. */
export async function importPipelinesRequest(actorNip: string, file: File, confirm: boolean): Promise<ApiResult<ImportSummary>> {
  const form = new FormData()
  form.set("actorNip", actorNip)
  form.set("file", file)
  form.set("confirm", confirm ? "true" : "false")
  const response = await fetch("/api/pipelines/import", { method: "POST", body: form })
  return readResult<ImportSummary>(response)
}

export async function updatePipelineRequest(id: string, payload: Record<string, unknown>): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  return readResult(response)
}

export async function addVisitRequest(id: string, form: FormData): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}/visits`, { method: "POST", body: form })
  return readResult(response)
}

/** Deletes one visit and its photo. */
export async function deleteVisitRequest(pipelineId: string, visitId: string, actorNip: string): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${pipelineId}/visits/${visitId}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actorNip }),
  })
  return readResult(response)
}
