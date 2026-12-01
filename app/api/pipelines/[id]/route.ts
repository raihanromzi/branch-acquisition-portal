import { NextRequest, NextResponse } from "next/server"

import { deletePipeline, getPipeline, updatePipeline } from "@/src/db/pipeline"
import { canEditPipeline, validatePipelineInput } from "@/src/domain/pipeline"

type Params = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, { params }: Params) {
  const { id } = await params
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  return NextResponse.json({ pipeline })
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params
  const body = (await request.json()) as Record<string, unknown>
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  if (!canEditPipeline(pipeline, String(body.actorNip ?? ""))) {
    return NextResponse.json({ error: "Hanya pembuat pipeline yang dapat mengubah data ini." }, { status: 403 })
  }
  const validated = validatePipelineInput(body)
  if (!validated.success) {
    return NextResponse.json({ error: "Data tidak valid", fieldErrors: validated.fieldErrors }, { status: 400 })
  }
  // A changed visit date reopens the visit for batch closing.
  const visitClosed = pipeline.nextVisitDate === validated.data.nextVisitDate ? pipeline.visitClosed : false
  await updatePipeline(id, validated.data, visitClosed)
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { id } = await params
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  if (!canEditPipeline(pipeline, request.nextUrl.searchParams.get("actorNip") ?? "")) {
    return NextResponse.json({ error: "Hanya pembuat pipeline yang dapat menghapus." }, { status: 403 })
  }
  await deletePipeline(id)
  return NextResponse.json({ ok: true })
}
