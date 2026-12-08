"use client"

import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Spinner } from "@/components/ui/spinner"
import type { PipelineSummary } from "@/src/domain/pipeline"

interface PipelineMetricsProps {
  summary: PipelineSummary | null
  scopeLabel: string
}

/** Dashboard metrics from the Excel "Detail Pipeline" sheet, computed on the server from all pipelines in scope. */
export function PipelineMetrics({ summary, scopeLabel }: PipelineMetricsProps) {
  const tiles = summary
    ? [
        { label: "Total pipeline", value: summary.totalPipeline.toLocaleString("id-ID") },
        { label: "Total activity", value: summary.totalActivity.toLocaleString("id-ID") },
        { label: "%FU", value: `${summary.fuPercent.toLocaleString("id-ID")}%` },
        { label: "Berminat", value: summary.berminat.toLocaleString("id-ID") },
        { label: "Tidak berminat", value: summary.tidakBerminat.toLocaleString("id-ID") },
        { label: "Belum FU", value: summary.belumFu.toLocaleString("id-ID") },
      ]
    : null

  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>Ringkasan pipeline</FrameTitle>
        <p className="text-xs text-muted-foreground">{scopeLabel}</p>
      </FrameHeader>
      <FramePanel>
        {tiles ? (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {tiles.map((tile) => (
              <div key={tile.label} className="flex flex-col gap-1 rounded-lg border border-border p-3">
                <dt className="text-xs text-muted-foreground">{tile.label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{tile.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        )}
      </FramePanel>
    </Frame>
  )
}
