"use client"

import { Badge } from "@/components/reui/badge"
import { STATUS_BADGE_VARIANT } from "@/components/pipeline/status"
import { PIPELINE_STATUS_LABEL } from "@/src/domain/pipeline"
import type { BranchPipeline } from "@/src/types/entities"

interface PipelineListProps {
  pipelines: BranchPipeline[]
  selectedId: string | null
  branchNames: Record<string, string>
  onSelect: (id: string) => void
}

export function PipelineList({ pipelines, selectedId, branchNames, onSelect }: PipelineListProps) {
  return (
    <div className="flex max-h-[70vh] flex-col gap-1.5 overflow-y-auto">
      {pipelines.map((pipeline) => {
        const active = pipeline.id === selectedId
        return (
          <button
            key={pipeline.id}
            type="button"
            onClick={() => onSelect(pipeline.id)}
            aria-pressed={active}
            className={`rounded-lg border p-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              active ? "border-primary bg-muted/60" : "border-border hover:bg-muted/40"
            }`}
          >
            <p className="truncate font-semibold">{pipeline.customerName}</p>
            <p className="mt-1 truncate text-muted-foreground">
              {pipeline.category ?? "Tanpa kategori"} · {branchNames[pipeline.branchId] ?? pipeline.branchId}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Badge variant={STATUS_BADGE_VARIANT[pipeline.status]} className="text-[10px]">
                {PIPELINE_STATUS_LABEL[pipeline.status]}
              </Badge>
              <span className="text-[11px] text-muted-foreground">
                {pipeline.nextVisitDate ? `Kunjungan: ${pipeline.nextVisitDate}` : `${pipeline.visits.length} kunjungan`}
              </span>
            </div>
          </button>
        )
      })}
      {pipelines.length === 0 ? (
        <p className="p-4 text-center text-xs text-muted-foreground">Belum ada pipeline untuk cabang ini.</p>
      ) : null}
    </div>
  )
}
