"use client"

import { useMemo, useState } from "react"
import { type ColumnDef, useTable } from "@tanstack/react-table"
import { Building2Icon, DownloadIcon, RefreshCwIcon, SearchIcon } from "lucide-react"

import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getCatalog, syncRemoteSubmissions } from "@/src/data/store"
import { formatRupiah } from "@/src/domain/currency"
import { exportSubmissionsToCsv } from "@/src/exports/csv"
import { useStore } from "@/src/data/use-store"
import type { AcquisitionSubmission } from "@/src/types/entities"

function valueLabel(submission: AcquisitionSubmission) {
  if (submission.amount !== undefined) return formatRupiah(submission.amount)
  if (submission.estimatedAum !== undefined) return `AUM ${formatRupiah(submission.estimatedAum)}`
  if (submission.estimatedSalesVolume !== undefined) return `Sales ${formatRupiah(submission.estimatedSalesVolume)}`
  if (submission.estimatedEmployees !== undefined) return `${submission.estimatedEmployees} karyawan`
  return "-"
}

export function SubmissionsTable() {
  const { submissions, selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const [branchId, setBranchId] = useState("ALL")
  const [query, setQuery] = useState("")
  const [syncing, setSyncing] = useState(false)

  async function handleSync() {
    setSyncing(true)
    await syncRemoteSubmissions()
    setSyncing(false)
  }

  const columns: ColumnDef<DataGridFeatures, AcquisitionSubmission>[] = useMemo(
    () => [
      {
        accessorKey: "submittedAt",
        header: "Waktu submit",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs tabular-nums">
            {new Date(row.original.submittedAt).toLocaleString("id-ID")}
          </span>
        ),
      },
      {
        accessorKey: "customerName",
        header: "Nasabah",
        cell: ({ row }) => (
          <div className="flex min-w-44 flex-col">
            <span className="font-medium">{row.original.customerName}</span>
            <span className="text-xs text-muted-foreground">{row.original.productName}</span>
          </div>
        ),
      },
      {
        id: "accountNumber",
        header: "Nomor rekening",
        cell: ({ row }) => (
          <span className="font-mono text-xs tabular-nums">{row.original.accountNumber ?? row.original.cif ?? "-"}</span>
        ),
      },
      {
        accessorKey: "branchId",
        header: "Cabang tujuan",
        cell: ({ row }) => {
          const branch = branches.find((item) => item.id === row.original.branchId)
          return <span className="text-xs">{branch ? `${branch.code} - ${branch.name}` : row.original.branchId}</span>
        },
      },
      {
        accessorKey: "nip",
        header: "Sales officer",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-mono text-xs tabular-nums">{row.original.nip}</span>
            <span className="text-xs text-muted-foreground">{row.original.staffName}</span>
          </div>
        ),
      },
      {
        id: "value",
        header: "Nominal / volume",
        cell: ({ row }) => <span className="whitespace-nowrap text-xs tabular-nums">{valueLabel(row.original)}</span>,
      },
    ],
    [branches],
  )

  const rows = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("id-ID")
    return submissions.filter((item) => {
      const effectiveBranchId = branchId === "ALL" ? selectedBranchId || "ALL" : branchId
      if (effectiveBranchId !== "ALL" && item.branchId !== effectiveBranchId) return false
      if (!normalizedQuery) return true
      return [item.customerName, item.staffName, item.nip, item.accountNumber, item.cif, item.productName]
        .filter(Boolean)
        .some((value) => String(value).toLocaleLowerCase("id-ID").includes(normalizedQuery))
    })
  }, [branchId, query, selectedBranchId, submissions])

  const table = useTable({
    features: dataGridFeatures,
    data: rows,
    columns,
    getRowId: (row) => row.id,
  })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex w-64 flex-col gap-1.5">
            <Label htmlFor="submission-search" className="text-xs">Cari data</Label>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-2.5 top-2 size-4 text-muted-foreground" />
              <Input
                id="submission-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nasabah, sales, NIP, rekening"
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>
          <div className="flex w-64 flex-col gap-1.5">
            <Label htmlFor="submission-branch" className="text-xs">Cabang</Label>
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger id="submission-branch" className="h-8 text-xs">
                <Building2Icon className="size-3.5 text-primary" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua cabang</SelectItem>
                {branches.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>{branch.code} - {branch.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
            <RefreshCwIcon className={syncing ? "animate-spin" : undefined} data-icon="inline-start" />
            Sync data
          </Button>
          <Button type="button" size="sm" onClick={() => exportSubmissionsToCsv(rows)} disabled={rows.length === 0}>
            <DownloadIcon data-icon="inline-start" />
            Export CSV
          </Button>
        </div>
      </div>
      <DataGrid table={table} recordCount={rows.length} emptyMessage="Tidak ada data submission yang sesuai.">
        <DataGridContainer>
          <DataGridTable />
        </DataGridContainer>
      </DataGrid>
    </div>
  )
}
