import { NextRequest, NextResponse } from "next/server"

import { getPipeline, updatePipelineFields } from "@/src/db/pipeline"
import { branchStaffActor } from "@/src/data/pipeline-actor"
import { canEditPipeline, validatePipelineUpdate } from "@/src/domain/pipeline"

type Params = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  return NextResponse.json({ pipeline })
}

/** Kacab and branch staff of the pipeline's branch update the cycle, reason, value, account, and next visit. */
export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params
  const body = (await request.json()) as Record<string, unknown>
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  if (!canEditPipeline(pipeline, branchStaffActor(String(body.actorNip ?? "")))) {
    return NextResponse.json({ error: "Hanya staf cabang pemilik pipeline yang dapat mengubah data ini." }, { status: 403 })
  }
  const validated = validatePipelineUpdate(body)
  if (!validated.success) {
    return NextResponse.json({ error: "Data tidak valid", fieldErrors: validated.fieldErrors }, { status: 400 })
  }
  await updatePipelineFields(id, validated.data)
  return NextResponse.json({ ok: true })
}
