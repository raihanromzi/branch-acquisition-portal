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

export async function fetchPipelines(branchId: string): Promise<BranchPipeline[]> {
  const response = await fetch(`/api/pipelines?branchId=${encodeURIComponent(branchId)}`)
  const body = (await response.json()) as { pipelines?: BranchPipeline[] }
  return body.pipelines ?? []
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
