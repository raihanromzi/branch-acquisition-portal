import * as XLSX from "xlsx"

import { TYPE_LABEL } from "@/components/intake/status"
import { branches } from "@/src/data/seed/branches"
import type { AcquisitionSubmission } from "@/src/types/entities"

type ExportRow = Record<string, string | number>

function valueOf(submission: AcquisitionSubmission): string | number {
  return submission.amount ?? submission.estimatedAum ?? submission.estimatedSalesVolume ?? submission.estimatedEmployees ?? ""
}

function rowsForExport(submissions: AcquisitionSubmission[]): ExportRow[] {
  return submissions.map((submission) => {
    const branch = branches.find((item) => item.id === submission.branchId)
    return {
      "Waktu Submit": new Date(submission.submittedAt).toLocaleString("id-ID"),
      "NIP Sales Officer": submission.nip,
      "Nama Sales Officer": submission.staffName,
      "Kode Cabang": branch?.code ?? submission.branchId,
      "Nama Cabang": branch?.name ?? "",
      "Kategori Akuisisi": TYPE_LABEL[submission.acquisitionType] ?? submission.acquisitionType,
      "Nama Nasabah / Perusahaan": submission.customerName,
      "Nomor Rekening": submission.accountNumber ?? submission.cif ?? "",
      "Kode Produk": submission.productCode,
      "Nama Produk": submission.productName,
      "Nominal / AUM / Sales": valueOf(submission),
      "Estimasi Karyawan": submission.estimatedEmployees ?? "",
      "Tipe EDC": submission.edcType ?? "",
      "Tanggal Kunjungan": submission.visitDate,
    }
  })
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

function filename(extension: string) {
  return "Mandiri_Submissions_" + new Date().toISOString().slice(0, 10) + "." + extension
}

function csvCell(value: string | number): string {
  return "\"" + String(value).replaceAll("\"", "\"\"") + "\""
}

export function exportSubmissionsCsv(submissions: AcquisitionSubmission[]) {
  const rows = rowsForExport(submissions)
  if (rows.length === 0) return
  const headers = Object.keys(rows[0])
  const records = rows.map((row) => headers.map((header) => csvCell(row[header])).join(","))
  const data = "﻿" + [headers.map(csvCell).join(","), ...records].join("\r\n")
  download(new Blob([data], { type: "text/csv;charset=utf-8" }), filename("csv"))
}

export function exportSubmissionsExcel(submissions: AcquisitionSubmission[]) {
  const rows = rowsForExport(submissions)
  if (rows.length === 0) return
  const sheet = XLSX.utils.json_to_sheet(rows)
  sheet["!cols"] = [
    { wch: 20 }, { wch: 18 }, { wch: 24 }, { wch: 14 }, { wch: 28 },
    { wch: 18 }, { wch: 30 }, { wch: 20 }, { wch: 16 }, { wch: 28 },
    { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 16 },
  ]
  sheet["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: 13, r: rows.length } }) }
  sheet["!freeze"] = { xSplit: 0, ySplit: 1 }
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, "Submissions")
  XLSX.writeFile(workbook, filename("xlsx"), { compression: true })
}

export function printSubmissions(submissions: AcquisitionSubmission[]) {
  const rows = rowsForExport(submissions)
  if (rows.length === 0) return
  const headers = Object.keys(rows[0])
  const escape = (value: string | number) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  const table = rows.map((row) => "<tr>" + headers.map((header) => "<td>" + escape(row[header]) + "</td>").join("") + "</tr>").join("")
  const page = window.open("", "_blank", "noopener,noreferrer")
  if (!page) return
  page.document.write("<!doctype html><html><head><title>Mandiri Submissions</title><style>body{font-family:Arial,sans-serif;margin:24px;color:#111}h1{font-size:18px}p{font-size:12px;color:#555}table{border-collapse:collapse;width:100%;font-size:9px}th,td{border:1px solid #ddd;padding:6px;text-align:left}th{background:#f3f3f3;font-weight:600}@media print{body{margin:12px}}</style></head><body><h1>Data Submissions</h1><p>Bank Mandiri Area Gentengkali</p><table><thead><tr>" + headers.map((header) => "<th>" + escape(header) + "</th>").join("") + "</tr></thead><tbody>" + table + "</tbody></table></body></html>")
  page.document.close()
  page.focus()
  page.print()
}
