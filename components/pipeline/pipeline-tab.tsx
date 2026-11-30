"use client"

import { useEffect, useMemo, useState } from "react"
import { SearchIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { BatchClosingPanel } from "@/components/pipeline/batch-closing-panel"
import { PipelineTimeline } from "@/components/pipeline/pipeline-timeline"
import { StageInspector } from "@/components/pipeline/stage-inspector"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { PipelineStage } from "@/src/types/entities"

export function PipelineTab() {
  const { pipeline, selectedBranchId } = useStore()
  const { branches, staff } = getCatalog()
  const [view, setView] = useState<"workflow" | "batch">("workflow")
  const [branchId, setBranchId] = useState(selectedBranchId || "ALL")
  const [picNip, setPicNip] = useState("ALL")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(pipeline[0]?.id ?? null)
  const [selectedStage, setSelectedStage] = useState<PipelineStage | null>(null)

  useEffect(() => {
    if (selectedBranchId) {
      setBranchId(selectedBranchId)
    }
  }, [selectedBranchId])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return pipeline.filter((entry) => {
      const matchBranch = branchId === "ALL" || entry.branchId === branchId
      const matchPic = picNip === "ALL" || entry.picNip === picNip
      const matchSearch = !term || entry.customerName.toLowerCase().includes(term)
      return matchBranch && matchPic && matchSearch
    })
  }, [pipeline, branchId, picNip, search])

  const selectedEntry = useMemo(() => {
    return pipeline.find((item) => item.id === selectedId) ?? filtered[0] ?? null
  }, [pipeline, selectedId, filtered])

  const effectiveStage: PipelineStage = selectedStage ?? selectedEntry?.stage ?? "PROSPECTING"

  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Filter nasabah..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>
          <Select value={branchId} onValueChange={setBranchId}>
            <SelectTrigger className="h-8 w-56 text-xs">
              <SelectValue placeholder="Semua Cabang" />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              <SelectItem value="ALL" className="font-semibold text-primary">
                Semua Cabang (Area 141)
              </SelectItem>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B1 (Kelas B.1)
                </SelectLabel>
                {b1.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.code} - {branch.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B2 (Kelas B.2)
                </SelectLabel>
                {b2.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.code} - {branch.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B3 (Kelas B.3)
                </SelectLabel>
                {b3.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.code} - {branch.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B4 (Kelas B.4)
                </SelectLabel>
                {b4.map((branch) => (
                  <SelectItem key={branch.id} value={branch.id}>
                    {branch.code} - {branch.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select value={picNip} onValueChange={setPicNip}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <SelectValue placeholder="Pilih PIC" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="ALL">Semua PIC</SelectItem>
                {staff.map((member) => (
                  <SelectItem key={member.nip} value={member.nip}>
                    {member.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="sm"
            variant={view === "workflow" ? "default" : "outline"}
            onClick={() => setView("workflow")}
          >
            Workflow Pipeline
          </Button>
          <Button
            type="button"
            size="sm"
            variant={view === "batch" ? "default" : "outline"}
            onClick={() => setView("batch")}
          >
            Night Batch Closing
          </Button>
        </div>
      </div>

      {view === "batch" ? (
        <Frame>
          <FrameHeader>
            <FrameTitle>Night batch visit closing</FrameTitle>
            <p className="text-xs text-muted-foreground">
              Penutupan kunjungan harian kolektif untuk cabang aktif.
            </p>
          </FrameHeader>
          <FramePanel>
            <BatchClosingPanel entries={filtered} />
          </FramePanel>
        </Frame>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_320px]">
          <Frame>
            <FrameHeader>
              <FrameTitle>Daftar Pipeline Nasabah</FrameTitle>
              <p className="text-xs text-muted-foreground tabular-nums">{filtered.length} pipeline dalam cabang terpilih</p>
            </FrameHeader>
            <FramePanel className="flex max-h-[70vh] flex-col gap-1.5 overflow-y-auto">
              {filtered.map((entry) => {
                const active = entry.id === selectedEntry?.id
                const branch = branches.find((item) => item.id === entry.branchId)
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(entry.id)
                      setSelectedStage(entry.stage)
                    }}
                    className={`rounded-lg border p-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "border-primary bg-muted/60 font-medium"
                        : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate font-semibold">{entry.customerName}</p>
                      <Badge variant="outline" className="text-[10px]">
                        {entry.category}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground font-medium">
                      🏢 {branch?.code} - {branch?.name}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="font-semibold text-primary">{entry.stage}</span>
                      <span>Kunjungan: {entry.scheduledDate}</span>
                    </div>
                  </button>
                )
              })}
              {filtered.length === 0 ? (
                <p className="p-4 text-center text-xs text-muted-foreground">
                  Tidak ada pipeline untuk cabang / filter ini.
                </p>
              ) : null}
            </FramePanel>
          </Frame>

          {selectedEntry ? (
            <>
              <PipelineTimeline
                entry={selectedEntry}
                selectedStage={effectiveStage}
                onSelectStage={(stage) => setSelectedStage(stage)}
              />
              <StageInspector
                entry={selectedEntry}
                selectedStage={effectiveStage}
              />
            </>
          ) : (
            <div className="col-span-2 flex min-h-64 items-center justify-center rounded-lg border border-dashed text-xs text-muted-foreground">
              Pilih pipeline untuk melihat detail dan checklist pengerjaan.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
