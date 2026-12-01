"use client"

import { useMemo, useState } from "react"
import { type ColumnDef, useTable } from "@tanstack/react-table"
import {
  Building2Icon,
  CheckIcon,
  ChevronDownIcon,
  DownloadIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  RefreshCwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { getCatalog, syncRemoteSubmissions } from "@/src/data/store"
import { formatRupiah } from "@/src/domain/currency"
import { exportSubmissionsCsv, exportSubmissionsExcel, printSubmissions } from "@/src/exports/submissions-export"
import { useStore } from "@/src/data/use-store"
import type { AcquisitionSubmission, BranchClass } from "@/src/types/entities"

const CLASS_GROUPS: { label: string; class: BranchClass }[] = [
  { label: "Kelas B.1", class: "B.1" },
  { label: "Kelas B.2", class: "B.2" },
  { label: "Kelas B.3", class: "B.3" },
  { label: "Kelas B.4", class: "B.4" },
]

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
  const [branchPickerOpen, setBranchPickerOpen] = useState(false)
  const [branchQuery, setBranchQuery] = useState("")
  const [query, setQuery] = useState("")
  const [syncing, setSyncing] = useState(false)

  async function handleSync() {
    setSyncing(true)
    await syncRemoteSubmissions()
    setSyncing(false)
  }

  const visibleBranches = useMemo(() => {
    const term = branchQuery.trim().toLocaleLowerCase("id-ID")
    if (!term) return branches
    return branches.filter(
      (branch) =>
        branch.code.toLocaleLowerCase("id-ID").includes(term) ||
        branch.name.toLocaleLowerCase("id-ID").includes(term) ||
        branch.class.toLocaleLowerCase("id-ID").includes(term),
    )
  }, [branchQuery, branches])

  const selectedBranch = branches.find((branch) => branch.id === branchId)
  const isAllBranch = branchId === "ALL"

  function selectBranch(nextBranchId: string) {
    setBranchId(nextBranchId)
    setBranchPickerOpen(false)
    setBranchQuery("")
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
            <Label className="text-xs">Cabang</Label>
            <Popover open={branchPickerOpen} onOpenChange={setBranchPickerOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-expanded={branchPickerOpen}
                  className="flex h-8 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-2.5 text-xs transition-colors hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <span className="flex min-w-0 items-center gap-2 truncate">
                    <Building2Icon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate text-left font-medium">
                      {selectedBranch ? `${selectedBranch.code} - ${selectedBranch.name}` : "Semua cabang"}
                    </span>
                  </span>
                  <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" sideOffset={6} className="w-[300px] p-2">
                <div className="relative mb-2">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Cari kode atau nama cabang..."
                    value={branchQuery}
                    onChange={(event) => setBranchQuery(event.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-muted/40 pr-8 pl-8 text-xs placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                  {branchQuery ? (
                    <button
                      type="button"
                      onClick={() => setBranchQuery("")}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  ) : null}
                </div>
                <div className="max-h-[260px] overflow-y-auto pr-1">
                  {!branchQuery.trim() ||
                  "semua cabang".includes(branchQuery.toLowerCase()) ||
                  "area 141".includes(branchQuery.toLowerCase()) ? (
                    <button
                      type="button"
                      onClick={() => selectBranch("ALL")}
                      className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                        isAllBranch
                          ? "bg-primary/10 text-primary font-semibold"
                          : "hover:bg-accent hover:text-accent-foreground text-foreground"
                      }`}
                    >
                      <div className="flex flex-col">
                        <span className="font-semibold">Semua Cabang (Area 141)</span>
                        <span className="text-[10px] text-muted-foreground">Konsolidasi {branches.length} Cabang</span>
                      </div>
                      {isAllBranch ? <CheckIcon className="size-3.5 text-primary" /> : null}
                    </button>
                  ) : null}
                  <div className="mt-1 space-y-1">
                    {CLASS_GROUPS.map((grp) => {
                      const groupBranches = visibleBranches.filter((b) => b.class === grp.class)
                      if (groupBranches.length === 0) return null
                      return (
                        <div key={grp.class}>
                          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 bg-muted/30 rounded-md">
                            {grp.label} - {groupBranches.length} Cabang
                          </div>
                          <div className="mt-0.5 space-y-0.5">
                            {groupBranches.map((branch) => {
                              const isSelected = branchId === branch.id
                              return (
                                <button
                                  key={branch.id}
                                  type="button"
                                  onClick={() => selectBranch(branch.id)}
                                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
                                    isSelected
                                      ? "bg-primary/10 text-primary font-semibold"
                                      : "hover:bg-accent hover:text-accent-foreground text-foreground"
                                  }`}
                                >
                                  <span className="flex min-w-0 items-center gap-2 truncate">
                                    <span className="text-[11px] font-mono text-muted-foreground shrink-0">{branch.code}</span>
                                    <span className="truncate">{branch.name}</span>
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                    <Badge variant="outline" className="text-[9px] h-4 px-1 py-0 font-medium">
                                      {branch.class}
                                    </Badge>
                                    {isSelected ? <CheckIcon className="size-3.5 text-primary" /> : null}
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {visibleBranches.length === 0 ? (
                    <div className="py-6 text-center text-muted-foreground">
                      <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <SearchIcon className="size-4" />
                      </div>
                      <p className="text-xs font-semibold text-foreground">Cabang Tidak Ditemukan</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Tidak ada cabang dengan kata kunci &quot;{branchQuery}&quot;.
                      </p>
                    </div>
                  ) : null}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
            <RefreshCwIcon className={syncing ? "animate-spin" : undefined} data-icon="inline-start" />
            Sync data
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="sm" disabled={rows.length === 0}>
                <DownloadIcon data-icon="inline-start" />
                Export
                <ChevronDownIcon data-icon="inline-end" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => exportSubmissionsExcel(rows)}>
                <FileSpreadsheetIcon className="size-4 text-emerald-600" />
                <span>Excel (.xlsx)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => exportSubmissionsCsv(rows)}>
                <DownloadIcon className="size-4 text-blue-600" />
                <span>CSV (.csv)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => printSubmissions(rows)}>
                <FileTextIcon className="size-4 text-rose-600" />
                <span>PDF / Cetak</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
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
