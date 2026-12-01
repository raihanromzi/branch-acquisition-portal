import type { BranchPipeline } from "@/src/types/entities"

export interface ApiFailure {
  ok: false
  error: string
  fieldErrors?: Record<string, string>
}

export type ApiResult<T = void> = ({ ok: true } & T) | ApiFailure

async function readResult<T>(response: Response): Promise<ApiResult<T>> {
  const body = (await response.json().catch(() => ({}))) as { error?: string; fieldErrors?: Record<string, string> } & T
  if (!response.ok) {
    return { ok: false, error: body.error ?? "Permintaan gagal.", fieldErrors: body.fieldErrors }
  }
  return { ok: true, ...body }
}

export async function fetchPipelines(branchId: string): Promise<BranchPipeline[]> {
  const response = await fetch(`/api/pipelines?branchId=${encodeURIComponent(branchId)}`)
  const body = (await response.json()) as { pipelines?: BranchPipeline[] }
  return body.pipelines ?? []
}

export async function createPipelineRequest(payload: Record<string, unknown>): Promise<ApiResult<{ id: string }>> {
  const response = await fetch("/api/pipelines", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  return readResult<{ id: string }>(response)
}

export async function updatePipelineRequest(id: string, payload: Record<string, unknown>): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  return readResult(response)
}

export async function deletePipelineRequest(id: string, actorNip: string): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}?actorNip=${encodeURIComponent(actorNip)}`, { method: "DELETE" })
  return readResult(response)
}

export async function addVisitRequest(id: string, form: FormData): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}/visits`, { method: "POST", body: form })
  return readResult(response)
}

export async function addTaskRequest(id: string, actorNip: string, title: string): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actorNip, title }),
  })
  return readResult(response)
}

export async function setTaskDoneRequest(id: string, actorNip: string, taskId: string, done: boolean): Promise<ApiResult> {
  const response = await fetch(`/api/pipelines/${id}/tasks`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ actorNip, taskId, done }),
  })
  return readResult(response)
}

export async function closeBatchRequest(branchId: string, actorNip: string, pipelineIds: string[], today: string): Promise<ApiResult<{ closed: number }>> {
  const response = await fetch("/api/pipelines/batch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ branchId, actorNip, pipelineIds, today }),
  })
  return readResult<{ closed: number }>(response)
}
