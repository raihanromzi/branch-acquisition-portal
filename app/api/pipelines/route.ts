import { NextRequest, NextResponse } from "next/server"

import { listPipelinePage } from "@/src/db/pipeline"
import { branches } from "@/src/data/seed/branches"
import { PIPELINE_PAGE_SIZE, PIPELINE_PAGE_SIZE_MAX } from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type PipelineStatus } from "@/src/types/entities"

const ALL = "ALL"
const SEARCH_MAX_LENGTH = 100

function positiveInt(raw: string | null, fallback: number, max: number): number {
  const value = Number.parseInt(raw ?? "", 10)
  if (!Number.isFinite(value) || value < 1) return fallback
  return Math.min(value, max)
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const branchId = params.get("branchId") ?? ALL
  if (branchId !== ALL && !branches.some((branch) => branch.id === branchId)) {
    return NextResponse.json({ error: "Cabang tidak valid" }, { status: 400 })
  }
  const statusParam = params.get("status")
  const status = PIPELINE_STATUSES.find((value: PipelineStatus) => value === statusParam) ?? null
  try {
    const page = await listPipelinePage({
      branchId: branchId === ALL ? null : branchId,
      page: positiveInt(params.get("page"), 1, Number.MAX_SAFE_INTEGER),
      pageSize: positiveInt(params.get("pageSize"), PIPELINE_PAGE_SIZE, PIPELINE_PAGE_SIZE_MAX),
      search: (params.get("q") ?? "").trim().slice(0, SEARCH_MAX_LENGTH),
      category: params.get("category") || null,
      status,
    })
    return NextResponse.json(page)
  } catch (error) {
    console.error("Failed to list pipelines", error)
    return NextResponse.json({ error: "Gagal memuat pipeline" }, { status: 500 })
  }
}
