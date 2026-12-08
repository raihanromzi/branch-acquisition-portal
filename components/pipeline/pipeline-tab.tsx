"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2Icon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, SearchIcon, UploadIcon } from "lucide-react"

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
import { fetchAllPipelines, fetchPipelinePage, fetchPipelineSummary } from "@/src/data/pipeline-client"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import { exportPipelinesWorkbook } from "@/src/exports/pipeline-export"
import {
  PIPELINE_PAGE_SIZE,
  PIPELINE_STATUS_LABEL,
  canEditPipeline,
  toIsoDay,
  type PipelinePage,
  type PipelineSummary,
} from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type PipelineStatus } from "@/src/types/entities"

const ALL = "ALL"
const ALL_FILTER = "__all__"
const SEARCH_DEBOUNCE_MS = 300

export function PipelineTab() {
  const { selectedBranchId } = useStore()
  const { branches, staff } = getCatalog()
  const branchId = selectedBranchId || ALL
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState(ALL_FILTER)
  const [statusFilter, setStatusFilter] = useState<PipelineStatus | typeof ALL_FILTER>(ALL_FILTER)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const category = categoryFilter === ALL_FILTER ? "" : categoryFilter
  const status = statusFilter === ALL_FILTER ? "" : statusFilter
  // A page only applies to the scope it was set in, so changing the branch or a filter returns to page 1.
  const scopeKey = `${branchId}|${search}|${category}|${status}`
  const [paging, setPaging] = useState<{ scopeKey: string; page: number }>({ scopeKey: "", page: 1 })
  const page = paging.scopeKey === scopeKey ? paging.page : 1
  const setPage = (next: number) => setPaging({ scopeKey, page: next })

  // The list keeps its rows while the same page refreshes. Loading means a different page is on its way.
  const queryKey = `${scopeKey}|${page}`
  const [listState, setListState] = useState<{ key: string; data: PipelinePage | null } | null>(null)
  const loading = listState?.key !== queryKey
  const listData = listState?.data ?? null
  const rows = listData?.pipelines ?? []
  const total = listData?.total ?? 0

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    fetchPipelinePage({ branchId, page, pageSize: PIPELINE_PAGE_SIZE, search, category, status })
      .then((data) => {
        if (!cancelled) setListState({ key: queryKey, data })
      })
      .catch(() => {
        if (!cancelled) setListState({ key: queryKey, data: null })
      })
    return () => {
      cancelled = true
    }
  }, [queryKey, refreshKey, branchId, page, search, category, status])

  const [summaryState, setSummaryState] = useState<{ branchId: string; data: PipelineSummary } | null>(null)
  useEffect(() => {
    let cancelled = false
    fetchPipelineSummary(branchId).then((data) => {
      if (!cancelled) setSummaryState({ branchId, data })
    })
    return () => {
      cancelled = true
    }
  }, [branchId, refreshKey])
  const summary = summaryState?.branchId === branchId ? summaryState.data : null

  const branchNames = useMemo(() => Object.fromEntries(branches.map((b) => [b.id, `${b.code} - ${b.name}`])), [branches])
  const staffNames = useMemo(() => Object.fromEntries(staff.map((s) => [s.nip, s.name])), [staff])
  const actingOptions = useMemo(
    () => (branchId === ALL ? staff : staff.filter((member) => member.branchId === branchId)),
    [branchId, staff],
  )
  const [actingPick, setActingPick] = useState<string | null>(null)
  const actorNip = actingOptions.find((member) => member.nip === actingPick)?.nip ?? actingOptions[0]?.nip ?? ""
  const branchLabel = branchNames[branchId] ?? "Semua Cabang"

  const refresh = () => setRefreshKey((key) => key + 1)

  const selected = rows.find((pipeline) => pipeline.id === selectedId) ?? rows[0] ?? null
  const actor = branchStaffActor(actorNip)
  const scopeLabel = `${branchLabel} · ${(summary?.totalPipeline ?? 0).toLocaleString("id-ID")} pipeline`
  const totalPages = Math.max(1, Math.ceil(total / PIPELINE_PAGE_SIZE))
  const firstRow = total === 0 ? 0 : (page - 1) * PIPELINE_PAGE_SIZE + 1
  const lastRow = Math.min(page * PIPELINE_PAGE_SIZE, total)

  async function handleExport() {
    setExporting(true)
    try {
      const all = await fetchAllPipelines(branchId)
      exportPipelinesWorkbook(all, branches, branchLabel.replace(/\s*-\s*/, "-"), toIsoDay(new Date()))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Cari nasabah..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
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
              {(summary?.categories ?? []).map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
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
              {PIPELINE_STATUSES.map((item) => (
                <SelectItem key={item} value={item}>
                  {PIPELINE_STATUS_LABEL[item]}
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
                  disabled={exporting || !summary || summary.totalPipeline === 0}
                  onClick={handleExport}
                >
                  {exporting ? <Spinner /> : <DownloadIcon />}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>Export Excel</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <PipelineMetrics summary={summary} scopeLabel={scopeLabel} />

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <Frame>
          <FrameHeader>
            <FrameTitle>Daftar Pipeline</FrameTitle>
            <p className="text-xs text-muted-foreground tabular-nums">{total.toLocaleString("id-ID")} pipeline</p>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-3">
            {loading ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : listData === null ? (
              <p className="p-4 text-center text-xs text-destructive">Gagal memuat pipeline. Coba muat ulang halaman.</p>
            ) : (
              <PipelineList pipelines={rows} selectedId={selected?.id ?? null} branchNames={branchNames} onSelect={setSelectedId} />
            )}
            {!loading && listData !== null && total > 0 ? (
              <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs">
                <span className="tabular-nums text-muted-foreground">
                  {firstRow.toLocaleString("id-ID")}–{lastRow.toLocaleString("id-ID")} dari {total.toLocaleString("id-ID")}
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label="Halaman sebelumnya"
                    disabled={page <= 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeftIcon />
                  </Button>
                  <span className="min-w-14 text-center tabular-nums">
                    {page} / {totalPages}
                  </span>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    aria-label="Halaman berikutnya"
                    disabled={page >= totalPages}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRightIcon />
                  </Button>
                </div>
              </div>
            ) : null}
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
                {loading ? (
                  <Spinner />
                ) : total === 0 && !search && !category && !status ? (
                  "Belum ada pipeline. Impor berkas Excel dari HQ untuk memulai."
                ) : (
                  "Pilih pipeline untuk melihat detail."
                )}
              </div>
            )}
          </FramePanel>
        </Frame>
      </div>

      <PipelineImportDialog open={importOpen} onOpenChange={setImportOpen} actorNip={actorNip} onImported={refresh} />
    </div>
  )
}
