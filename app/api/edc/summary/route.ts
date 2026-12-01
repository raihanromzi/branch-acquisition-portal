import { NextRequest, NextResponse } from "next/server"

import { branches } from "@/src/data/seed/branches"
import { fetchEdcSummaryRows } from "@/src/db/edc"
import { ALL_SCOPE_ID, buildDashboardSummary } from "@/src/domain/dashboard-summary"

export async function GET(request: NextRequest) {
  const scopeId = request.nextUrl.searchParams.get("branchId") ?? ALL_SCOPE_ID
  const isKnownBranch = branches.some((branch) => branch.id === scopeId)
  if (scopeId !== ALL_SCOPE_ID && !isKnownBranch) {
    return NextResponse.json({ error: "Cabang tidak valid" }, { status: 400 })
  }

  try {
    const rows = await fetchEdcSummaryRows()
    return NextResponse.json(buildDashboardSummary(scopeId, rows, branches.map((branch) => branch.id)))
  } catch (error) {
    console.error("Failed to build EDC dashboard summary", error)
    return NextResponse.json({ error: "Gagal memuat ringkasan EDC" }, { status: 500 })
  }
}
