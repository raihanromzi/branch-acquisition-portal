import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"

import { fetchEdcVisits, insertEdcVisit } from "@/src/db/edc"

const visitSchema = z.object({
  merchantId: z.string().min(1),
  visitorName: z.string().trim().min(1),
  rootCause: z.enum(["PAPER_OUT", "SIM_SIGNAL_DEAD", "CASHIER_UNTRAINED", "COMPETITOR_PROMO", "STORE_CLOSED", "OTHER"]),
  actionTaken: z.string().trim().min(3),
  notes: z.string().trim().optional(),
})

export async function GET(request: NextRequest) {
  const merchantId = request.nextUrl.searchParams.get("merchantId")
  if (!merchantId) return NextResponse.json({ error: "merchantId wajib diisi" }, { status: 400 })
  try {
    return NextResponse.json(await fetchEdcVisits(merchantId))
  } catch (error) {
    console.error("Failed to fetch EDC visit logs", error)
    return NextResponse.json({ error: "Gagal memuat riwayat kunjungan" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const parsed = visitSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Data kunjungan tidak valid" }, { status: 400 })

  try {
    const id = await insertEdcVisit({ ...parsed.data, notes: parsed.data.notes ?? null })
    if (!id) return NextResponse.json({ error: "Database EDC tidak tersedia" }, { status: 503 })
    return NextResponse.json({ id }, { status: 201 })
  } catch (error) {
    console.error("Failed to log EDC visit", error)
    return NextResponse.json({ error: "Gagal menyimpan kunjungan" }, { status: 500 })
  }
}
