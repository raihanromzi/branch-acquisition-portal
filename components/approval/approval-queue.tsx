"use client"

import { useEffect, useMemo, useState } from "react"
import { type ColumnDef, useTable } from "@tanstack/react-table"
import { Building2Icon, RefreshCwIcon } from "lucide-react"

import { NbdsLog } from "@/components/approval/nbds-log"
import { StatusActions } from "@/components/approval/status-actions"
import { STATUS_LABEL } from "@/components/intake/status"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getCatalog, syncRemoteSubmissions } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { AcquisitionStatus, AcquisitionSubmission } from "@/src/types/entities"

/** Status tokens from DESIGN.md: success, warning, danger. Text label always shown. */
const STATUS_BADGE: Record<AcquisitionStatus, BadgeProps["variant"]> = {
  WAITING_APPROVAL: "info-light",
  ACCEPTED_GMM: "success-light",
  REJECTED: "destructive-light",
  COMPLETED: "success-light",
}

export function ApprovalQueue() {
  const { submissions, selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const [status, setStatus] = useState<AcquisitionStatus | "ALL">("ALL")
  const [branchId, setBranchId] = useState(selectedBranchId || "ALL")
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    if (selectedBranchId) {
      setBranchId(selectedBranchId)
    }
  }, [selectedBranchId])

  async function handleSync() {
    setSyncing(true)
    await syncRemoteSubmissions()
    setSyncing(false)
  }

  const columns: ColumnDef<DataGridFeatures, AcquisitionSubmission>[] = useMemo(
    () => [
      {
        accessorKey: "customerName",
        header: "Nasabah",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-semibold">{row.original.customerName}</span>
            <span className="text-[11px] text-muted-foreground">{row.original.productName}</span>
          </div>
        ),
      },
      {
        accessorKey: "branchId",
        header: "Cabang Tujuan",
        cell: ({ row }) => {
          const b = branches.find((item) => item.id === row.original.branchId)
          return (
            <div className="flex flex-col">
              <span className="font-medium text-xs text-foreground">
                {b ? `${b.code} - ${b.name}` : row.original.branchId}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {b?.class ? `Kelas ${b.class}` : "Area 141"}
              </span>
            </div>
          )
        },
      },
      {
        accessorKey: "nip",
        header: "Sales Officer",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="tabular-nums font-mono text-xs">{row.original.nip}</span>
            <span className="text-[11px] text-muted-foreground">{row.original.staffName}</span>
          </div>
        ),
      },
      {
        accessorKey: "nbdsResult",
        header: "NBDS (GMM)",
        cell: ({ row }) => <NbdsLog result={row.original.nbdsResult} />,
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant={STATUS_BADGE[row.original.status]}>{STATUS_LABEL[row.original.status]}</Badge>
        ),
      },
      {
        accessorKey: "note",
        header: "Catatan",
        cell: ({ row }) => row.original.note ?? "—",
      },
      {
        id: "action",
        header: "Aksi Approval",
        cell: ({ row }) => <StatusActions submission={row.original} />,
      },
    ],
    [branches],
  )

  const rows = useMemo(
    () =>
      submissions.filter(
        (item) =>
          (status === "ALL" || item.status === status) &&
          (branchId === "ALL" || item.branchId === branchId),
      ),
    [submissions, status, branchId],
  )

  const table = useTable({
    features: dataGridFeatures,
    data: rows,
    columns,
    getRowId: (row) => row.id,
  })

  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Status Filter */}
          <div className="flex w-44 flex-col gap-1.5">
            <Label className="text-xs">Status Approval</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as AcquisitionStatus | "ALL")}>
              <SelectTrigger className="w-full text-xs h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  {Object.entries(STATUS_LABEL).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {/* Branch Filter */}
          <div className="flex w-64 flex-col gap-1.5">
            <Label className="text-xs">Filter Cabang</Label>
            <Select value={branchId} onValueChange={setBranchId}>
              <SelectTrigger className="w-full text-xs h-8">
                <Building2Icon className="size-3.5 text-primary mr-1" />
                <SelectValue placeholder="Pilih Cabang" />
              </SelectTrigger>
              <SelectContent className="max-h-[300px]">
                <SelectItem value="ALL" className="font-semibold text-primary">
                  Semua Cabang (Area 141)
                </SelectItem>
                <SelectGroup>
                  <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                    Total B1 (Kelas B.1)
                  </SelectLabel>
                  {b1.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                    Total B2 (Kelas B.2)
                  </SelectLabel>
                  {b2.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                    Total B3 (Kelas B.3)
                  </SelectLabel>
                  {b3.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                    Total B4 (Kelas B.4)
                  </SelectLabel>
                  {b4.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={syncing}
          onClick={handleSync}
        >
          <RefreshCwIcon className={syncing ? "animate-spin" : undefined} data-icon="inline-start" />
          Sync Live Submissions
        </Button>
      </div>

      <DataGrid
        table={table}
        recordCount={rows.length}
        emptyMessage="Tidak ada pengajuan untuk cabang dan status ini."
      >
        <DataGridContainer>
          <DataGridTable />
        </DataGridContainer>
      </DataGrid>
    </div>
  )
}
