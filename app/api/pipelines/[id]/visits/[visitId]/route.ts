import { NextResponse } from "next/server"

import { deleteVisit, getPipeline } from "@/src/db/pipeline"
import { branchStaffActor } from "@/src/data/pipeline-actor"
import { canEditPipeline } from "@/src/domain/pipeline"
import { PhotoStorageNotConfiguredError, deleteVisitPhoto } from "@/src/storage/visit-photos"

type Params = { params: Promise<{ id: string; visitId: string }> }

/** Deletes one visit and its photo. Only staff of the pipeline's branch may delete. */
export async function DELETE(request: Request, { params }: Params) {
  const { id, visitId } = await params
  const body = (await request.json().catch(() => ({}))) as { actorNip?: unknown }
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })
  if (!canEditPipeline(pipeline, branchStaffActor(String(body.actorNip ?? "")))) {
    return NextResponse.json({ error: "Hanya staf cabang pemilik pipeline yang dapat menghapus kunjungan." }, { status: 403 })
  }

  const removed = await deleteVisit(id, visitId)
  if (!removed.found) return NextResponse.json({ error: "Kunjungan tidak ditemukan" }, { status: 404 })

  try {
    await deleteVisitPhoto(removed.photoUrl)
  } catch (error) {
    // The visit is already gone; a leftover photo is reported, not hidden.
    if (error instanceof PhotoStorageNotConfiguredError) {
      return NextResponse.json({ ok: true, photoDeleted: false, warning: error.message })
    }
    throw error
  }
  return NextResponse.json({ ok: true, photoDeleted: removed.photoUrl !== null })
}
