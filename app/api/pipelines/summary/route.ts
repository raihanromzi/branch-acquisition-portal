import { NextRequest, NextResponse } from "next/server"

import { getPipelineSummary } from "@/src/db/pipeline"
import { branches } from "@/src/data/seed/branches"
import { MONTH_PATTERN } from "@/src/domain/month"

const ALL = "ALL"

export async function GET(request: NextRequest) {
  const branchId = request.nextUrl.searchParams.get("branchId") ?? ALL
  if (branchId !== ALL && !branches.some((branch) => branch.id === branchId)) {
    return NextResponse.json({ error: "Cabang tidak valid" }, { status: 400 })
  }
  const monthParam = request.nextUrl.searchParams.get("month")
  if (monthParam !== null && !MONTH_PATTERN.test(monthParam)) {
    return NextResponse.json({ error: "Bulan tidak valid" }, { status: 400 })
  }
  try {
    return NextResponse.json(await getPipelineSummary(branchId === ALL ? null : branchId, monthParam))
  } catch (error) {
    console.error("Failed to summarize pipelines", error)
    return NextResponse.json({ error: "Gagal memuat ringkasan pipeline" }, { status: 500 })
  }
}
