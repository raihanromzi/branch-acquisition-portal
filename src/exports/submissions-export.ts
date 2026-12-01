import * as XLSX from "xlsx-js-style"

import { TYPE_LABEL } from "@/components/intake/status"
import { branches } from "@/src/data/seed/branches"
import type { AcquisitionSubmission } from "@/src/types/entities"

type ExportRow = Record<string, string | number>

const HEADER_FILL = { fgColor: { rgb: "0067B1" } }
const BORDER = { top: { style: "thin", color: { rgb: "B9C5D4" } }, bottom: { style: "thin", color: { rgb: "B9C5D4" } }, left: { style: "thin", color: { rgb: "B9C5D4" } }, right: { style: "thin", color: { rgb: "B9C5D4" } } }
const HEADER_FONT = { bold: true, color: { rgb: "FFFFFF" } }
const EVEN_FILL = { fgColor: { rgb: "EDF5FB" } }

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
  const headers = Object.keys(rows[0])
  const sheet = XLSX.utils.json_to_sheet(rows)
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1")
  for (let row = range.s.r; row <= range.e.r; row += 1) {
    for (let col = range.s.c; col <= range.e.c; col += 1) {
      const cellRef = XLSX.utils.encode_cell({ r: row, c: col })
      const cell = sheet[cellRef]
      if (!cell) continue
      cell.s = { border: BORDER, alignment: { vertical: "top" } }
      if (row === 0) {
        cell.s = { ...cell.s, fill: HEADER_FILL, font: HEADER_FONT }
      } else if (row % 2 === 0) {
        cell.s = { ...cell.s, fill: EVEN_FILL }
      }
    }
  }
  sheet["!cols"] = [
    { wch: 20 }, { wch: 18 }, { wch: 24 }, { wch: 14 }, { wch: 28 },
    { wch: 18 }, { wch: 30 }, { wch: 20 }, { wch: 16 }, { wch: 28 },
    { wch: 24 }, { wch: 18 }, { wch: 18 }, { wch: 16 },
  ]
  sheet["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: headers.length - 1, r: rows.length } }) }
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
  const page = window.open("", "_blank")
  if (!page) return
  page.document.write("<!doctype html><html><head><title>Mandiri Submissions</title><style>@page{size:landscape;margin:10mm}body{font-family:Arial,sans-serif;margin:0;color:#172033}h1{font-size:18px;margin:0 0 4px}p{font-size:11px;color:#536174;margin:0 0 16px}table{border-collapse:collapse;width:100%;font-size:8px}th,td{border:1px solid #b9c5d4;padding:6px;text-align:left;vertical-align:top}th{background:#0067b1;color:#fff;font-weight:700}tbody tr:nth-child(even){background:#edf5fb}tbody tr{break-inside:avoid}@media print{body{margin:0}}</style></head><body><h1>Data Submissions</h1><p>Bank Mandiri Area Gentengkali</p><table><thead><tr>" + headers.map((header) => "<th>" + escape(header) + "</th>").join("") + "</tr></thead><tbody>" + table + "</tbody></table><script>window.onload=()=>setTimeout(()=>window.print(),100)<\/script></body></html>")
  page.document.close()
}
