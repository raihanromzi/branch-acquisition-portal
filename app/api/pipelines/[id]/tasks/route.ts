import { NextResponse } from "next/server"

import { addTask, getPipeline, setTaskDone } from "@/src/db/pipeline"
import { canEditPipeline, validateTaskTitle } from "@/src/domain/pipeline"

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  const { id } = await params
  const body = (await request.json()) as Record<string, unknown>
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  if (!canEditPipeline(pipeline, String(body.actorNip ?? ""))) {
    return NextResponse.json({ error: "Hanya pembuat pipeline yang dapat mengubah tugas." }, { status: 403 })
  }
  const title = validateTaskTitle(body.title)
  if (!title.success) return NextResponse.json({ error: "Data tidak valid", fieldErrors: title.fieldErrors }, { status: 400 })
  await addTask(id, title.data)
  return NextResponse.json({ ok: true }, { status: 201 })
}

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params
  const body = (await request.json()) as Record<string, unknown>
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  if (!canEditPipeline(pipeline, String(body.actorNip ?? ""))) {
    return NextResponse.json({ error: "Hanya pembuat pipeline yang dapat mengubah tugas." }, { status: 403 })
  }
  await setTaskDone(String(body.taskId ?? ""), id, Boolean(body.done))
  return NextResponse.json({ ok: true })
}
