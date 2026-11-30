import { branches } from "@/src/data/seed/branches"
import { TYPE_LABEL } from "@/components/intake/status"
import type { AcquisitionSubmission } from "@/src/types/entities"

/**
 * Escapes a cell value according to RFC-4180.
 * If value contains commas, quotes, or newlines, wrap in quotes and escape internal quotes.
 */
function escapeCsvCell(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '""'
  const str = String(val)
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return `"${str}"`
}

/**
 * Exports submissions list to a formatted CSV file and triggers browser download.
 * Adds UTF-8 BOM (﻿) so Microsoft Excel opens accented and text characters cleanly.
 */
export function exportSubmissionsToCsv(
  submissions: AcquisitionSubmission[],
  filenamePrefix = "Mandiri_Acquisitions",
) {
  const headers = [
    "ID Pengajuan",
    "Waktu Submit",
    "NIP Sales",
    "Nama Sales Officer",
    "Kode Cabang",
    "Nama Cabang",
    "Kelas Cabang",
    "Kategori",
    "Nama Nasabah / Perusahaan",
    "Nomor Rekening",
    "Kode Produk",
    "Nama Produk",
    "Nominal / AUM / Sales (Rp)",
    "Estimasi Karyawan",
    "Tipe EDC",
    "Tanggal Kunjungan",
    "Status",
  ]

  const rows = submissions.map((sub) => {
    const branch = branches.find((b) => b.id === sub.branchId)
    const nominal = sub.amount ?? sub.estimatedAum ?? sub.estimatedSalesVolume ?? ""
    const acc = sub.accountNumber ?? sub.cif ?? ""
    const category = TYPE_LABEL[sub.acquisitionType] ?? sub.acquisitionType

    return [
      escapeCsvCell(sub.id),
      escapeCsvCell(sub.submittedAt ? new Date(sub.submittedAt).toLocaleString("id-ID") : ""),
      // Prefix with tab so Excel treats 10-digit NIP as text and preserves leading zeros
      escapeCsvCell(`\t${sub.nip}`),
      escapeCsvCell(sub.staffName),
      escapeCsvCell(branch ? branch.code : sub.branchId),
      escapeCsvCell(branch ? branch.name : "-"),
      escapeCsvCell(branch?.class ? `Kelas ${branch.class}` : "-"),
      escapeCsvCell(category),
      escapeCsvCell(sub.customerName),
      // Prefix with tab so Excel treats 13-digit account number as text and doesn't convert to scientific notation (e.g. 1.41E+12)
      escapeCsvCell(acc ? `\t${acc}` : ""),
      escapeCsvCell(sub.productCode),
      escapeCsvCell(sub.productName),
      escapeCsvCell(nominal !== "" ? nominal : ""),
      escapeCsvCell(sub.estimatedEmployees ?? ""),
      escapeCsvCell(sub.edcType ?? ""),
      escapeCsvCell(sub.visitDate),
      escapeCsvCell(sub.status ?? "SUBMITTED"),
    ].join(",")
  })

  const csvContent = "﻿" + [headers.map((h) => `"${h}"`).join(","), ...rows].join("\r\n")

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  const dateStr = new Date().toISOString().slice(0, 10)
  link.setAttribute("href", url)
  link.setAttribute("download", `${filenamePrefix}_${dateStr}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
