import { NextRequest, NextResponse } from "next/server"

import { parseEdcCsv } from "@/src/domain/edc-csv"
import { bulkUpsertEdcMerchants } from "@/src/db/edc"

export async function POST(request: NextRequest) {
  const branchId = request.nextUrl.searchParams.get("branchId")
  if (!branchId) return NextResponse.json({ error: "branchId query param wajib diisi" }, { status: 400 })

  const contentType = request.headers.get("content-type") ?? ""
  let text = ""
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData().catch(() => null)
    const file = formData?.get("file")
    if (file instanceof File) text = await file.text()
  } else {
    const body = (await request.json().catch(() => null)) as { csv?: string } | null
    if (typeof body?.csv === "string") text = body.csv
  }

  if (!text.trim()) return NextResponse.json({ error: "File CSV tidak ditemukan atau kosong" }, { status: 400 })

  const parsed = parseEdcCsv(text)
  if (!parsed.success) return NextResponse.json({ error: "Validasi CSV gagal", details: parsed.errors }, { status: 422 })

  try {
    const result = await bulkUpsertEdcMerchants(branchId, parsed.rows)
    return NextResponse.json({ ok: true, count: parsed.rows.length, ...result })
  } catch (error) {
    console.error("Failed to upload EDC CSV", error)
    return NextResponse.json({ error: "Gagal memproses unggahan CSV" }, { status: 500 })
  }
}
