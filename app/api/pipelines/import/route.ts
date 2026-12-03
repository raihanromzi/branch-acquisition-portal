import { NextResponse } from "next/server"
import { randomUUID } from "node:crypto"
import * as XLSX from "xlsx"

import { branches } from "@/src/data/seed/branches"
import { branchStaffActor } from "@/src/data/pipeline-actor"
import { mapImportWorkbook, type ImportSheet } from "@/src/domain/pipeline-import"
import { previewPeriodReplacement, replacePeriodWithImport } from "@/src/db/pipeline"

const MAX_IMPORT_BYTES = 25 * 1024 * 1024
const REPORT_LIMIT = 50

/**
 * Imports the HQ workbook. This replaces every pipeline in the workbook's period. When the period already
 * has visit logs, the first request returns 409 with the counts, and the client resubmits with confirm=true.
 */
export async function POST(request: Request) {
  const form = await request.formData()
  const actor = branchStaffActor(String(form.get("actorNip") ?? ""))
  if (!actor) return NextResponse.json({ error: "Pengguna tidak dikenal" }, { status: 403 })

  const file = form.get("file")
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Unggah berkas Excel (.xlsx) dari HQ." }, { status: 400 })
  }
  if (file.size > MAX_IMPORT_BYTES) {
    return NextResponse.json({ error: "Ukuran berkas maksimal 25 MB." }, { status: 400 })
  }

  let sheets: ImportSheet[]
  try {
    const workbook = XLSX.read(Buffer.from(await file.arrayBuffer()), { type: "buffer" })
    sheets = workbook.SheetNames.map((name) => ({
      name,
      rows: XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, blankrows: true, defval: "" }),
    }))
  } catch {
    return NextResponse.json({ error: "Berkas tidak bisa dibaca sebagai Excel." }, { status: 400 })
  }

  const result = mapImportWorkbook(sheets, new Set(branches.map((branch) => branch.id)))
  if (!result.period) {
    return NextResponse.json({ error: "Periode tidak ditemukan. Pastikan sheet Detail Pipeline memuat Start Date dan End Date." }, { status: 400 })
  }
  if (result.pipelines.length === 0) {
    return NextResponse.json({ error: "Tidak ada baris pipeline yang bisa diimpor dari berkas ini." }, { status: 400 })
  }

  try {
    const existing = await previewPeriodReplacement(result.period)
    const confirmed = form.get("confirm") === "true"
    if (existing.pipelines > 0 && !confirmed) {
      return NextResponse.json(
        {
          error: "Periode ini sudah pernah diimpor. Impor ulang akan menggantikan semua pipeline dan log kunjungan periode tersebut.",
          requiresConfirmation: true,
          period: result.period,
          existing,
        },
        { status: 409 },
      )
    }

    const ids = result.pipelines.map(() => `PPL-${randomUUID().slice(0, 12).toUpperCase()}`)
    const imported = await replacePeriodWithImport(result.period, result.pipelines, ids, actor.nip)
    return NextResponse.json(
      {
        imported,
        period: result.period,
        replaced: existing,
        importedSheets: result.importedSheets,
        ignoredSheets: result.ignoredSheets,
        skippedCount: result.skipped.length,
        skipped: result.skipped.slice(0, REPORT_LIMIT),
        warnings: result.warnings.slice(0, REPORT_LIMIT),
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Failed to import pipelines", error)
    return NextResponse.json({ error: "Gagal menyimpan hasil impor" }, { status: 500 })
  }
}
