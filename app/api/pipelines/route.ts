import { NextRequest, NextResponse } from "next/server"
import { randomUUID } from "node:crypto"

import { createPipeline, listPipelines } from "@/src/db/pipeline"
import { branches } from "@/src/data/seed/branches"
import { staff } from "@/src/data/seed/staff"
import { validatePipelineInput } from "@/src/domain/pipeline"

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

export async function POST(request: Request) {
  const body = (await request.json()) as Record<string, unknown>
  const branchId = String(body.branchId ?? "")
  const actorNip = String(body.actorNip ?? "")
  const actor = staff.find((member) => member.nip === actorNip)
  if (!actor) return NextResponse.json({ error: "Pengguna tidak dikenal" }, { status: 403 })
  if (!branches.some((branch) => branch.id === branchId)) {
    return NextResponse.json({ error: "Cabang tidak valid" }, { status: 400 })
  }
  const validated = validatePipelineInput(body)
  if (!validated.success) {
    return NextResponse.json({ error: "Data tidak valid", fieldErrors: validated.fieldErrors }, { status: 400 })
  }
  try {
    const id = `PPL-${randomUUID().slice(0, 8).toUpperCase()}`
    await createPipeline(id, branchId, actor.nip, actor.name, validated.data)
    return NextResponse.json({ id }, { status: 201 })
  } catch (error) {
    console.error("Failed to create pipeline", error)
    return NextResponse.json({ error: "Gagal menyimpan pipeline" }, { status: 500 })
  }
}
