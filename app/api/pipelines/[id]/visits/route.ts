import { NextResponse } from "next/server"

import { addVisit, getPipeline } from "@/src/db/pipeline"
import { branchStaffActor } from "@/src/data/pipeline-actor"
import { canEditPipeline, validateVisitInput, validateVisitPhoto } from "@/src/domain/pipeline"
import { PhotoStorageNotConfiguredError, uploadVisitPhoto } from "@/src/storage/visit-photos"

type Params = { params: Promise<{ id: string }> }

/** Records a visit with its cycle and a required photo. Sets the pipeline's current cycle. */
export async function POST(request: Request, { params }: Params) {
  const { id } = await params
  const form = await request.formData()
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })

  const actorNip = String(form.get("actorNip") ?? "")
  const actor = branchStaffActor(actorNip)
  if (!canEditPipeline(pipeline, actor)) {
    return NextResponse.json({ error: "Hanya staf cabang pemilik pipeline yang dapat mencatat kunjungan." }, { status: 403 })
  }

  const validated = validateVisitInput({
    visitDate: form.get("visitDate"),
    status: form.get("status"),
    reasonNotInterested: form.get("reasonNotInterested"),
  })
  if (!validated.success) {
    return NextResponse.json({ error: "Data tidak valid", fieldErrors: validated.fieldErrors }, { status: 400 })
  }

  const photo = form.get("photo")
  const photoError = validateVisitPhoto(photo)
  if (photoError || !(photo instanceof File)) {
    return NextResponse.json({ error: photoError, fieldErrors: { photo: photoError } }, { status: 400 })
  }

  let photoUrl: string
  try {
    photoUrl = await uploadVisitPhoto(id, photo)
  } catch (error) {
    if (error instanceof PhotoStorageNotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    throw error
  }

  await addVisit(id, actorNip, validated.data, photoUrl)
  return NextResponse.json({ ok: true }, { status: 201 })
}
