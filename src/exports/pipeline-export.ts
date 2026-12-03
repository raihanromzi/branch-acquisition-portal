import * as XLSX from "xlsx-js-style"

import { PIPELINE_STATUS_LABEL, computePipelineMetrics } from "@/src/domain/pipeline"
import type { Branch, BranchPipeline } from "@/src/types/entities"

const SUMMARY_SHEET = "Detail Pipeline"
const UNCATEGORIZED = "Tanpa Kategori"
const SHEET_NAME_MAX = 31

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

/** Excel sheet names: at most 31 characters, and no []:*?/\ characters. Makes each name unique. */
export function uniqueSheetName(raw: string, taken: Set<string>): string {
  const base = raw.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, SHEET_NAME_MAX) || "Sheet"
  let name = base
  let suffix = 2
  while (taken.has(name.toLowerCase())) {
    const tail = ` ${suffix}`
    name = `${base.slice(0, SHEET_NAME_MAX - tail.length)}${tail}`
    suffix += 1
  }
  taken.add(name.toLowerCase())
  return name
}

/**
 * HQ-layout workbook: a Detail Pipeline summary (one row per branch), then one sheet per category.
 * Amounts and counts are numeric cells. Percentages are numbers from 0 to 100.
 */
export function buildPipelineWorkbook(pipelines: BranchPipeline[], branches: Branch[]): XLSX.WorkBook {
  const workbook = XLSX.utils.book_new()
  const taken = new Set<string>([SUMMARY_SHEET.toLowerCase()])
  const branchById = new Map(branches.map((branch) => [branch.id, branch]))

  const byBranch = new Map<string, BranchPipeline[]>()
  for (const pipeline of pipelines) {
    const list = byBranch.get(pipeline.branchId) ?? []
    list.push(pipeline)
    byBranch.set(pipeline.branchId, list)
  }
  const summaryRows = [...byBranch.entries()]
    .sort(([a], [b]) => (branchById.get(a)?.code ?? a).localeCompare(branchById.get(b)?.code ?? b))
    .map(([branchId, list]) => {
      const metrics = computePipelineMetrics(list)
      const branch = branchById.get(branchId)
      return {
        "Kode Cabang": branch?.code ?? branchId,
        Cabang: branch?.name ?? branchId,
        "Total Pipeline": metrics.totalPipeline,
        "Total Activity": metrics.totalActivity,
        "%FU": metrics.fuPercent,
        Berminat: metrics.berminat,
        "Tidak Berminat": metrics.tidakBerminat,
        "Belum FU": metrics.belumFu,
      }
    })
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summaryRows), SUMMARY_SHEET)

  const byCategory = new Map<string, BranchPipeline[]>()
  for (const pipeline of pipelines) {
    const key = pipeline.category ?? UNCATEGORIZED
    const list = byCategory.get(key) ?? []
    list.push(pipeline)
    byCategory.set(key, list)
  }
  for (const category of [...byCategory.keys()].sort((a, b) => a.localeCompare(b))) {
    const rows = (byCategory.get(category) ?? []).map((pipeline) => {
      const branch = branchById.get(pipeline.branchId)
      const lastVisit = pipeline.visits[0]?.visitDate ?? ""
      return {
        "Kode Cabang": branch?.code ?? pipeline.branchId,
        Cabang: branch?.name ?? pipeline.branchId,
        "Nama Nasabah": pipeline.customerName,
        "Nomor Rekening": pipeline.accountNumber ?? "",
        "Nilai Potensi (Rp)": pipeline.potentialValue ?? "",
        Status: PIPELINE_STATUS_LABEL[pipeline.status],
        "Alasan Tidak Berminat": pipeline.reasonNotInterested ?? "",
        "Jumlah Kunjungan": pipeline.visits.length,
        "Kunjungan Terakhir": lastVisit,
        "Periode Mulai": pipeline.period?.startDate ?? "",
        "Periode Selesai": pipeline.period?.endDate ?? "",
      }
    })
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), uniqueSheetName(category, taken))
  }
  return workbook
}

export function exportPipelinesWorkbook(pipelines: BranchPipeline[], branches: Branch[], scopeLabel: string, today: string) {
  const workbook = buildPipelineWorkbook(pipelines, branches)
  const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
  download(blob, `pipeline-${scopeLabel.replace(/\s+/g, "-")}-${today}.xlsx`)
}
