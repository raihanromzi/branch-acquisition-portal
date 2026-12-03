import { NextRequest, NextResponse } from "next/server"

import { listPipelines } from "@/src/db/pipeline"
import { branches } from "@/src/data/seed/branches"

const ALL = "ALL"

export async function GET(request: NextRequest) {
  const branchId = request.nextUrl.searchParams.get("branchId") ?? ALL
  if (branchId !== ALL && !branches.some((branch) => branch.id === branchId)) {
    return NextResponse.json({ error: "Cabang tidak valid" }, { status: 400 })
  }
  try {
    return NextResponse.json({ pipelines: await listPipelines(branchId === ALL ? null : branchId) })
  } catch (error) {
    console.error("Failed to list pipelines", error)
    return NextResponse.json({ error: "Gagal memuat pipeline" }, { status: 500 })
  }
}
