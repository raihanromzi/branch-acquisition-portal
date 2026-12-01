import * as XLSX from "xlsx-js-style"

import { PIPELINE_SOURCE_LABEL, PIPELINE_STATUS_LABEL } from "@/src/domain/pipeline"
import type { BranchPipeline } from "@/src/types/entities"

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = name
  anchor.click()
  URL.revokeObjectURL(url)
}

/** Two sheets: one row per pipeline, and one row per visit with its photo link. */
export function exportPipelinesExcel(pipelines: BranchPipeline[], branchLabel: string, today: string) {
  const pipelineRows = pipelines.map((pipeline) => ({
    "Kode Pipeline": pipeline.id,
    "Nama Nasabah": pipeline.customerName,
    "Sumber Pipeline": PIPELINE_SOURCE_LABEL[pipeline.source],
    Status: PIPELINE_STATUS_LABEL[pipeline.status],
    "Nilai Potensi (Rp)": pipeline.potentialValue ?? "",
    "Nomor Rekening": pipeline.accountNumber ?? "",
    "Alasan Tidak Berminat": pipeline.reasonNotInterested ?? "",
    "Dibuat Oleh": pipeline.creatorName,
    "NIP Pembuat": pipeline.creatorNip,
    "Kunjungan Berikutnya": pipeline.nextVisitDate ?? "",
    "Jumlah Kunjungan": pipeline.visits.length,
    "Tugas Selesai": `${pipeline.tasks.filter((task) => task.done).length}/${pipeline.tasks.length}`,
  }))

  const visitRows = pipelines.flatMap((pipeline) =>
    pipeline.visits.map((visit) => ({
      "Kode Pipeline": pipeline.id,
      "Nama Nasabah": pipeline.customerName,
      "Tanggal Kunjungan": visit.visitDate,
      "Hasil Follow Up": visit.followUpResult,
      Catatan: visit.note ?? "",
      "Link Bukti Foto": visit.photoUrl ?? "",
      "NIP Pengunjung": visit.visitorNip,
    })),
  )

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(pipelineRows), "Pipeline")
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(visitRows), "Log Kunjungan")
  const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer
  const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
  download(blob, `pipeline-${branchLabel.replace(/\s+/g, "-")}-${today}.xlsx`)
}
