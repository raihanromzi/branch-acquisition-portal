import { NextResponse } from "next/server"

import { addVisit, getPipeline } from "@/src/db/pipeline"
import { canEditPipeline, validateVisitInput, validateVisitPhoto } from "@/src/domain/pipeline"
import { PhotoStorageNotConfiguredError, uploadVisitPhoto } from "@/src/storage/visit-photos"

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  const { id } = await params
  const form = await request.formData()
  const pipeline = await getPipeline(id)
  if (!pipeline) return NextResponse.json({ error: "Pipeline tidak ditemukan" }, { status: 404 })

  const actorNip = String(form.get("actorNip") ?? "")
  if (!canEditPipeline(pipeline, actorNip)) {
    return NextResponse.json({ error: "Hanya pembuat pipeline yang dapat mencatat kunjungan." }, { status: 403 })
  }

  const validated = validateVisitInput({
    visitDate: form.get("visitDate"),
    followUpResult: form.get("followUpResult"),
    note: form.get("note"),
  })
  if (!validated.success) {
    return NextResponse.json({ error: "Data tidak valid", fieldErrors: validated.fieldErrors }, { status: 400 })
  }

  const photo = form.get("photo")
  let photoUrl: string | null = null
  if (photo instanceof File && photo.size > 0) {
    const photoError = validateVisitPhoto(photo)
    if (photoError) return NextResponse.json({ error: photoError, fieldErrors: { photo: photoError } }, { status: 400 })
    try {
      photoUrl = await uploadVisitPhoto(id, photo)
    } catch (error) {
      if (error instanceof PhotoStorageNotConfiguredError) {
        return NextResponse.json({ error: error.message }, { status: 503 })
      }
      throw error
    }
  }

  await addVisit(id, actorNip, validated.data, photoUrl)
  return NextResponse.json({ ok: true }, { status: 201 })
}
