"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2Icon, DownloadIcon, SearchIcon, UploadIcon } from "lucide-react"

import { PipelineDetail } from "@/components/pipeline/pipeline-detail"
import { PipelineImportDialog } from "@/components/pipeline/pipeline-import-dialog"
import { PipelineList } from "@/components/pipeline/pipeline-list"
import { PipelineMetrics } from "@/components/pipeline/pipeline-metrics"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { branchStaffActor } from "@/src/data/pipeline-actor"
import { fetchPipelines } from "@/src/data/pipeline-client"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import { exportPipelinesWorkbook } from "@/src/exports/pipeline-export"
import { PIPELINE_STATUS_LABEL, canEditPipeline, toIsoDay } from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type BranchPipeline, type PipelineStatus } from "@/src/types/entities"

const ALL = "ALL"
const ALL_FILTER = "__all__"

export function PipelineTab() {
  const { selectedBranchId } = useStore()
  const { branches, staff } = getCatalog()
  const branchId = selectedBranchId || ALL
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState(ALL_FILTER)
  const [statusFilter, setStatusFilter] = useState<PipelineStatus | typeof ALL_FILTER>(ALL_FILTER)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  // Loaded rows are tagged with the request they answer, so "loading" is simply "not answered yet".
  const [loaded, setLoaded] = useState<{ key: string; list: BranchPipeline[] } | null>(null)
  const requestKey = `${branchId}#${refreshKey}`
  const pipelines = useMemo(() => (loaded?.key === requestKey ? loaded.list : []), [loaded, requestKey])
  const loading = loaded?.key !== requestKey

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
      if (!cancelled) setLoaded({ key: `${branchId}#${refreshKey}`, list })
    })
    return () => {
      cancelled = true
    }
  }, [branchId, refreshKey])

  const refresh = () => setRefreshKey((key) => key + 1)

  const categories = useMemo(
    () => [...new Set(pipelines.map((pipeline) => pipeline.category).filter((value): value is string => value !== null))].sort(),
    [pipelines],
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return pipelines.filter(
      (pipeline) =>
        (!term || pipeline.customerName.toLowerCase().includes(term)) &&
        (categoryFilter === ALL_FILTER || pipeline.category === categoryFilter) &&
        (statusFilter === ALL_FILTER || pipeline.status === statusFilter),
    )
  }, [pipelines, search, categoryFilter, statusFilter])

  const selected = filtered.find((pipeline) => pipeline.id === selectedId) ?? filtered[0] ?? null
  const actor = branchStaffActor(actorNip)
  const scopeLabel = `${branchLabel} · ${pipelines.length.toLocaleString("id-ID")} pipeline`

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
          <div
            className="flex h-8 max-w-64 items-center gap-2 rounded-md border border-input bg-muted/40 px-2.5 text-xs"
            title="Pilih cabang di sidebar untuk mengubah"
          >
            <Building2Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{branchLabel}</span>
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger size="sm" className="h-8 w-44 text-xs" aria-label="Kategori">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FILTER}>Semua kategori</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as PipelineStatus | typeof ALL_FILTER)}>
            <SelectTrigger size="sm" className="h-8 w-44 text-xs" aria-label="Cycle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_FILTER}>Semua cycle</SelectItem>
              {PIPELINE_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {PIPELINE_STATUS_LABEL[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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

        <div className="ml-auto flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button type="button" size="icon" variant="outline" aria-label="Impor dari HQ" onClick={() => setImportOpen(true)}>
                <UploadIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Impor dari HQ</TooltipContent>
          </Tooltip>
          <Tooltip>
            {/* Wrapper keeps the tooltip working while the button is disabled. */}
            <TooltipTrigger asChild>
              <span className="inline-flex">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                 
                  aria-label="Export Excel"
                  disabled={pipelines.length === 0}
                  onClick={() => exportPipelinesWorkbook(pipelines, branches, branchLabel.replace(/\s*-\s*/, "-"), toIsoDay(new Date()))}
                >
                  <DownloadIcon />
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Export Excel</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <PipelineMetrics pipelines={pipelines} scopeLabel={scopeLabel} />

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Frame>
          <FrameHeader>
            <FrameTitle>Daftar Pipeline</FrameTitle>
            <p className="text-xs text-muted-foreground tabular-nums">{filtered.length} pipeline</p>
          </FrameHeader>
          <FramePanel>
            {loading ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : (
              <PipelineList pipelines={filtered} selectedId={selected?.id ?? null} branchNames={branchNames} onSelect={setSelectedId} />
            )}
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="min-h-80">
            {selected ? (
              <PipelineDetail
                key={selected.id}
                pipeline={selected}
                actorNip={actorNip}
                canEdit={canEditPipeline(selected, actor)}
                branchName={branchNames[selected.branchId] ?? selected.branchId}
                staffNames={staffNames}
                onChanged={refresh}
              />
            ) : (
              <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
                {loading ? <Spinner /> : pipelines.length === 0
                  ? "Belum ada pipeline. Impor berkas Excel dari HQ untuk memulai."
                  : "Pilih pipeline untuk melihat detail."}
              </div>
            )}
          </FramePanel>
        </Frame>
      </div>

      <PipelineImportDialog open={importOpen} onOpenChange={setImportOpen} actorNip={actorNip} onImported={refresh} />
    </div>
  )
}
