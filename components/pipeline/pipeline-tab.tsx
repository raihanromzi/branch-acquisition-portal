"use client"

import { useEffect, useMemo, useState } from "react"
import { DownloadIcon, PlusIcon, SearchIcon } from "lucide-react"

import { BatchClosingPanel } from "@/components/pipeline/batch-closing-panel"
import { BranchSearchPicker } from "@/components/pipeline/branch-search-picker"
import { PipelineDetail } from "@/components/pipeline/pipeline-detail"
import { PipelineFormDialog } from "@/components/pipeline/pipeline-form-dialog"
import { PipelineList } from "@/components/pipeline/pipeline-list"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatRupiah } from "@/src/domain/currency"
import { fetchPipelines } from "@/src/data/pipeline-client"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import { exportPipelinesExcel } from "@/src/exports/pipeline-export"
import { PIPELINE_STATUS_LABEL, potentialByStatus, toIsoDay } from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type BranchPipeline } from "@/src/types/entities"

const ALL = "ALL"
const STATUS_SEGMENT: Record<(typeof PIPELINE_STATUSES)[number], string> = {
  VISIT_CALL: "bg-(--chart-3)",
  ON_PROGRESS: "bg-primary",
  WON: "bg-(--chart-2)",
  DECLINED: "bg-muted-foreground/40",
}

export function PipelineTab() {
  const { selectedBranchId } = useStore()
  const { branches, staff } = getCatalog()
  const [branchOverride, setBranchOverride] = useState<string | null>(null)
  const branchId = branchOverride ?? (selectedBranchId || ALL)
  const [view, setView] = useState<"pipeline" | "batch">("pipeline")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [pipelines, setPipelines] = useState<BranchPipeline[]>([])
  const [refreshKey, setRefreshKey] = useState(0)

  const branchNames = useMemo(() => Object.fromEntries(branches.map((b) => [b.id, `${b.code} - ${b.name}`])), [branches])
  const staffNames = useMemo(() => Object.fromEntries(staff.map((s) => [s.nip, s.name])), [staff])
  const actingOptions = useMemo(
    () => (branchId === ALL ? staff : staff.filter((member) => member.branchId === branchId)),
    [branchId, staff],
  )
  const [actingPick, setActingPick] = useState<string | null>(null)
  const actorNip = actingOptions.find((member) => member.nip === actingPick)?.nip ?? actingOptions[0]?.nip ?? ""
  const branchLabel = branchNames[branchId] ?? "Semua Cabang"

  useEffect(() => {
    let cancelled = false
    fetchPipelines(branchId).then((list) => {
      if (!cancelled) setPipelines(list)
    })
    return () => {
      cancelled = true
    }
  }, [branchId, refreshKey])

  const refresh = () => setRefreshKey((key) => key + 1)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return pipelines.filter((pipeline) => !term || pipeline.customerName.toLowerCase().includes(term))
  }, [pipelines, search])

  const selected = filtered.find((pipeline) => pipeline.id === selectedId) ?? filtered[0] ?? null
  const totals = useMemo(() => potentialByStatus(pipelines), [pipelines])
  const grandTotal = PIPELINE_STATUSES.reduce((sum, status) => sum + totals[status], 0)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Cari nasabah..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>
          <BranchSearchPicker branches={branches} value={branchId} onChange={setBranchOverride} />
          <Select value={actorNip} onValueChange={setActingPick}>
            <SelectTrigger size="sm" className="h-8 w-48 text-xs" aria-label="Bertindak sebagai">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {actingOptions.map((member) => (
                <SelectItem key={member.nip} value={member.nip}>
                  {member.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant={view === "pipeline" ? "default" : "outline"} onClick={() => setView("pipeline")}>
            Pipeline
          </Button>
          <Button type="button" size="sm" variant={view === "batch" ? "default" : "outline"} onClick={() => setView("batch")}>
            Batch Closing
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pipelines.length === 0}
            onClick={() => exportPipelinesExcel(pipelines, branchLabel, toIsoDay(new Date()))}
          >
            <DownloadIcon data-icon="inline-start" />
            Export Excel
          </Button>
          <Button type="button" size="sm" disabled={branchId === ALL || !actorNip} onClick={() => setCreateOpen(true)}>
            <PlusIcon data-icon="inline-start" />
            Pipeline baru
          </Button>
        </div>
      </div>

      <Frame>
        <FrameHeader>
          <FrameTitle>Potensi nilai per status</FrameTitle>
          <p className="text-xs text-muted-foreground tabular-nums">
            {branchLabel} · {pipelines.length} pipeline · total {formatRupiah(grandTotal)}
          </p>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-3">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
            {PIPELINE_STATUSES.map((status) =>
              totals[status] > 0 ? (
                <span
                  key={status}
                  className={`h-full ${STATUS_SEGMENT[status]}`}
                  style={{ width: `${(totals[status] / grandTotal) * 100}%` }}
                />
              ) : null,
            )}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            {PIPELINE_STATUSES.map((status) => (
              <span key={status} className="flex items-center gap-1.5">
                <span className={`size-2.5 rounded-sm ${STATUS_SEGMENT[status]}`} aria-hidden />
                {PIPELINE_STATUS_LABEL[status]} <span className="font-medium text-foreground tabular-nums">{formatRupiah(totals[status])}</span>
              </span>
            ))}
          </div>
        </FramePanel>
      </Frame>

      {view === "batch" ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>Batch closing kunjungan hari ini</FrameTitle>
            <p className="text-xs text-muted-foreground">Tandai kunjungan yang sudah selesai dikerjakan hari ini.</p>
          </FrameHeader>
          <FramePanel>
            {branchId === ALL ? (
              <p className="py-6 text-center text-xs text-muted-foreground">Pilih satu cabang untuk menutup kunjungan.</p>
            ) : (
              <BatchClosingPanel pipelines={pipelines} branchId={branchId} actorNip={actorNip} onDone={refresh} />
            )}
          </FramePanel>
        </Frame>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <Frame>
            <FrameHeader>
              <FrameTitle>Daftar Pipeline</FrameTitle>
              <p className="text-xs text-muted-foreground tabular-nums">{filtered.length} pipeline</p>
            </FrameHeader>
            <FramePanel>
              <PipelineList
                pipelines={filtered}
                selectedId={selected?.id ?? null}
                branchNames={branchNames}
                onSelect={setSelectedId}
              />
            </FramePanel>
          </Frame>

          <Frame>
            <FramePanel className="min-h-80">
              {selected ? (
                <PipelineDetail
                  key={selected.id}
                  pipeline={selected}
                  actorNip={actorNip}
                  branchName={branchNames[selected.branchId] ?? selected.branchId}
                  staffNames={staffNames}
                  onChanged={refresh}
                  onDeleted={() => {
                    setSelectedId(null)
                    refresh()
                  }}
                />
              ) : (
                <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
                  Pilih pipeline untuk melihat detail, atau buat pipeline baru.
                </div>
              )}
            </FramePanel>
          </Frame>
        </div>
      )}

      {createOpen && branchId !== ALL ? (
        <PipelineFormDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          branchId={branchId}
          actorNip={actorNip}
          onSaved={(id) => {
            setSelectedId(id)
            refresh()
          }}
        />
      ) : null}
    </div>
  )
}
