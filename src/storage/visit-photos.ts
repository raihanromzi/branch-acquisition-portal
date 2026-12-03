import { del, put } from "@vercel/blob"

/** Uploads a visit photo to Vercel Blob. Throws when the Blob store is not connected. */
export async function uploadVisitPhoto(pipelineId: string, file: File): Promise<string> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new PhotoStorageNotConfiguredError()
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "foto"
  const blob = await put(`pipeline-visits/${pipelineId}/${Date.now()}-${safeName}`, file, {
    access: "public",
    contentType: file.type,
  })
  return blob.url
}

/** Removes a visit photo from Vercel Blob. Does nothing when the URL is missing. */
export async function deleteVisitPhoto(photoUrl: string | null): Promise<void> {
  if (!photoUrl) return
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new PhotoStorageNotConfiguredError()
  await del(photoUrl)
}

export class PhotoStorageNotConfiguredError extends Error {
  constructor() {
    super("Penyimpanan foto belum dikonfigurasi. Hubungkan Vercel Blob ke proyek ini.")
  }
}
