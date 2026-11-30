import { NextRequest, NextResponse } from "next/server"

import { fetchEdcMerchants } from "@/src/db/edc"

const HEALTH = new Set(["ALL", "RED", "YELLOW", "GREEN"])
const PRODUCT = new Set(["ALL", "EDC", "LIVIN_MERCHANT", "BOTH"])

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const branchId = params.get("branchId")
  const status = (params.get("status") ?? "ALL").toUpperCase()
  const product = (params.get("product") ?? "ALL").toUpperCase()

  if (!branchId) return NextResponse.json({ error: "branchId wajib diisi" }, { status: 400 })
  if (!HEALTH.has(status) || !PRODUCT.has(product)) {
    return NextResponse.json({ error: "Filter tidak valid" }, { status: 400 })
  }

  try {
    return NextResponse.json(await fetchEdcMerchants({
      branchId,
      status: status as "ALL" | "RED" | "YELLOW" | "GREEN",
      product: product as "ALL" | "EDC" | "LIVIN_MERCHANT" | "BOTH",
      search: params.get("search") ?? "",
    }))
  } catch (error) {
    console.error("Failed to fetch EDC merchants", error)
    return NextResponse.json({ error: "Gagal memuat data EDC" }, { status: 500 })
  }
}
