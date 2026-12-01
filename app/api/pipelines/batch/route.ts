import { NextResponse } from "next/server"

import { closeTodaysVisits } from "@/src/db/pipeline"
import { branches } from "@/src/data/seed/branches"
import { staff } from "@/src/data/seed/staff"
import { isIsoDay } from "@/src/domain/pipeline"

/** Supervisor batch closing. Any branch staff can close today's visits in their branch. */
export async function POST(request: Request) {
  const body = (await request.json()) as Record<string, unknown>
  const branchId = String(body.branchId ?? "")
  const actorNip = String(body.actorNip ?? "")
  const today = String(body.today ?? "")
  const pipelineIds = Array.isArray(body.pipelineIds) ? body.pipelineIds.map(String) : []

  if (!staff.some((member) => member.nip === actorNip && member.branchId === branchId)) {
    return NextResponse.json({ error: "Hanya staf cabang ini yang dapat menutup kunjungan." }, { status: 403 })
  }
  if (!branches.some((branch) => branch.id === branchId) || !isIsoDay(today)) {
    return NextResponse.json({ error: "Data tidak valid" }, { status: 400 })
  }
  const closed = await closeTodaysVisits(branchId, pipelineIds, today)
  return NextResponse.json({ closed })
}
