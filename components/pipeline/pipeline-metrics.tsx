"use client"

import { useMemo } from "react"

import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { computePipelineMetrics } from "@/src/domain/pipeline"
import type { BranchPipeline } from "@/src/types/entities"

interface PipelineMetricsProps {
  pipelines: BranchPipeline[]
  scopeLabel: string
}

/** Dashboard metrics from the Excel "Detail Pipeline" sheet, computed from the entries and visit logs. */
export function PipelineMetrics({ pipelines, scopeLabel }: PipelineMetricsProps) {
  const metrics = useMemo(() => computePipelineMetrics(pipelines), [pipelines])
  const tiles = [
    { label: "Total pipeline", value: metrics.totalPipeline.toLocaleString("id-ID") },
    { label: "Total activity", value: metrics.totalActivity.toLocaleString("id-ID") },
    { label: "%FU", value: `${metrics.fuPercent.toLocaleString("id-ID")}%` },
    { label: "Berminat", value: metrics.berminat.toLocaleString("id-ID") },
    { label: "Tidak berminat", value: metrics.tidakBerminat.toLocaleString("id-ID") },
    { label: "Belum FU", value: metrics.belumFu.toLocaleString("id-ID") },
  ]

  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>Ringkasan pipeline</FrameTitle>
        <p className="text-xs text-muted-foreground">{scopeLabel}</p>
      </FrameHeader>
      <FramePanel>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {tiles.map((tile) => (
            <div key={tile.label} className="flex flex-col gap-1 rounded-lg border border-border p-3">
              <dt className="text-xs text-muted-foreground">{tile.label}</dt>
              <dd className="text-lg font-semibold tabular-nums">{tile.value}</dd>
            </div>
          ))}
        </dl>
      </FramePanel>
    </Frame>
  )
}
