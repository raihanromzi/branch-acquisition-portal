"use client"

import { useMemo } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis } from "recharts"
import { CalendarDaysIcon } from "lucide-react"

import { STATUS_LABEL } from "@/components/intake/status"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { formatRupiah } from "@/src/domain/currency"
import { STAGE_LABEL, STAGE_ORDER } from "@/src/domain/pipeline"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { AcquisitionStatus, BranchKpi, PipelineCategory } from "@/src/types/entities"

/** Target achievement at or above this share counts as on track. */
const ON_TRACK_TARGET_PERCENT = 90

const CATEGORIES: PipelineCategory[] = ["PAYROLL", "PRIORITY", "BUSINESS", "MERCHANT"]

const trendConfig = {
  submissions: { label: "Submissions", color: "var(--primary)" },
} satisfies ChartConfig

const stageConfig = {
  PAYROLL: { label: "Payroll", color: "var(--primary)" },
  PRIORITY: { label: "Priority", color: "var(--chart-2)" },
  BUSINESS: { label: "Business", color: "var(--chart-3)" },
  MERCHANT: { label: "Merchant", color: "var(--chart-4)" },
} satisfies ChartConfig

const STATUS_BADGE: Record<AcquisitionStatus, BadgeProps["variant"]> = {
  WAITING_APPROVAL: "info-light",
  ACCEPTED_GMM: "success-light",
  REJECTED: "destructive-light",
  COMPLETED: "success-light",
}

function KpiTile({
  label,
  value,
  note,
  badge,
}: {
  label: string
  value: string
  note?: string
  badge?: { label: string; variant: BadgeProps["variant"] }
}) {
  return (
    <Frame>
      <FramePanel className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
          {badge ? <Badge variant={badge.variant}>{badge.label}</Badge> : null}
        </div>
        {note ? <p className="text-xs text-muted-foreground">{note}</p> : null}
      </FramePanel>
    </Frame>
  )
}

function formatDay(isoDay: string) {
  return new Date(`${isoDay}T00:00:00Z`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
}

export function OverviewTab() {
  const { submissions, pipeline, selectedBranchId } = useStore()
  const { branches, kpi } = getCatalog()

  const isAll = !selectedBranchId || selectedBranchId === "ALL"
  const currentBranch = branches.find((b) => b.id === selectedBranchId)

  // Submissions filtered by branch
  const filteredSubmissions = useMemo(
    () => (isAll ? submissions : submissions.filter((item) => item.branchId === selectedBranchId)),
    [submissions, isAll, selectedBranchId],
  )

  // Pipeline filtered by branch
  const filteredPipeline = useMemo(
    () => (isAll ? pipeline : pipeline.filter((item) => item.branchId === selectedBranchId)),
    [pipeline, isAll, selectedBranchId],
  )

  // KPI for current branch or aggregate Area 141
  const effectiveKpi = useMemo<BranchKpi>(() => {
    if (!isAll && selectedBranchId) {
      const match = kpi.find((row) => row.branchId === selectedBranchId)
      if (match) return match
    }
    // Aggregate Area 141 across all 31 branches
    const totalSavings = kpi.reduce((acc, row) => acc + row.savingsPortfolio, 0)
    const totalWholesale = kpi.reduce((acc, row) => acc + row.wholesaleUnits, 0)
    const avgGrowth = Number((kpi.reduce((acc, row) => acc + row.merchantGrowthPercent, 0) / (kpi.length || 1)).toFixed(1))
    const totalLivin = kpi.reduce((acc, row) => acc + row.livinMerchantActivity, 0)
    const avgEdc = Number((kpi.reduce((acc, row) => acc + row.edcPenetrationPercent, 0) / (kpi.length || 1)).toFixed(1))
    const avgTarget = Math.round(kpi.reduce((acc, row) => acc + row.targetAchievementPercent, 0) / (kpi.length || 1))

    return {
      branchId: "ALL",
      period: "2026-11",
      wholesaleUnits: totalWholesale,
      savingsPortfolio: totalSavings,
      merchantGrowthPercent: avgGrowth,
      livinMerchantActivity: totalLivin,
      edcPenetrationPercent: avgEdc,
      targetAchievementPercent: avgTarget,
    }
  }, [isAll, selectedBranchId, kpi])

  const pending = filteredSubmissions.filter((item) => item.status === "WAITING_APPROVAL").length

  const submissionsPerDay = useMemo(() => {
    return Object.entries(
      filteredSubmissions.reduce<Record<string, number>>((days, item) => {
        const day = item.submittedAt.slice(0, 10)
        days[day] = (days[day] ?? 0) + 1
        return days
      }, {}),
    )
      .sort(([a], [b]) => a.localeCompare(b))
      .reduce<{ day: string; submissions: number }[]>((rows, [day, count]) => {
        const total = (rows.at(-1)?.submissions ?? 0) + count
        return [...rows, { day: formatDay(day), submissions: total }]
      }, [])
  }, [filteredSubmissions])

  const stageData = useMemo(() => {
    return STAGE_ORDER.map((stage) => {
      const row: Record<string, string | number> = { stage: STAGE_LABEL[stage] }
      for (const category of CATEGORIES) {
        row[category] = filteredPipeline.filter((entry) => entry.stage === stage && entry.category === category).length
      }
      return row
    })
  }, [filteredPipeline])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-foreground">
            {isAll
              ? "🏢 Konsolidasi Area 141 Surabaya Gentengkali (31 Cabang)"
              : `🏢 ${currentBranch?.code} - ${currentBranch?.name} (${currentBranch?.class})`}
          </p>
          <p className="text-xs text-muted-foreground">Periode Real-time {effectiveKpi.period} · Monitoring DPK & Pipeline</p>
        </div>
        <Button type="button" variant="outline" size="sm">
          <CalendarDaysIcon data-icon="inline-start" />
          Bulan Berjalan
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          label={isAll ? "Total Portofolio DPK Area 141" : "Portofolio Tabungan & DPK"}
          value={formatRupiah(effectiveKpi.savingsPortfolio)}
          badge={
            effectiveKpi.targetAchievementPercent >= ON_TRACK_TARGET_PERCENT
              ? { label: `${effectiveKpi.targetAchievementPercent}% on track`, variant: "success-light" }
              : { label: `${effectiveKpi.targetAchievementPercent}% of target`, variant: "warning-light" }
          }
        />
        <KpiTile
          label="Pertumbuhan Merchant (LVM)"
          value={`${effectiveKpi.merchantGrowthPercent}%`}
          note={`${effectiveKpi.livinMerchantActivity} merchant Livin' aktif`}
        />
        <KpiTile
          label="Penetrasi Mesin EDC"
          value={`${effectiveKpi.edcPenetrationPercent}%`}
          note={`${effectiveKpi.wholesaleUnits} unit Wholesale CB`}
        />
        <KpiTile
          label="Menunggu Approval"
          value={String(pending)}
          badge={pending > 0 ? { label: "Perlu Review", variant: "warning-light" } : undefined}
          note={`${filteredSubmissions.length} total pengajuan tercatat`}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Frame className="min-w-0">
          <FrameHeader>
            <FrameTitle>Kumulatif Perolehan (Submissions)</FrameTitle>
            <p className="text-xs text-muted-foreground">
              {isAll ? "Seluruh 31 cabang Area 141" : `Khusus Cabang ${currentBranch?.name}`}
            </p>
          </FrameHeader>
          <FramePanel>
            {submissionsPerDay.length > 0 ? (
              <ChartContainer config={trendConfig} className="h-64 w-full">
                <AreaChart accessibilityLayer data={submissionsPerDay} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tickMargin={8} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                  <Area
                    dataKey="submissions"
                    type="monotone"
                    fill="var(--color-submissions)"
                    fillOpacity={0.1}
                    stroke="var(--color-submissions)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            ) : (
              <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
                Belum ada data perolehan untuk cabang ini.
              </div>
            )}
          </FramePanel>
        </Frame>

        <Frame className="min-w-0">
          <FrameHeader>
            <FrameTitle>Ringkasan Status Approval</FrameTitle>
            <p className="text-xs text-muted-foreground">{filteredSubmissions.length} pengajuan</p>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            {(Object.keys(STATUS_LABEL) as AcquisitionStatus[]).map((status) => {
              const count = filteredSubmissions.filter((item) => item.status === status).length
              const share = filteredSubmissions.length > 0 ? Math.round((count / filteredSubmissions.length) * 100) : 0
              return (
                <div key={status} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <Badge variant={STATUS_BADGE[status]}>{STATUS_LABEL[status]}</Badge>
                    <span className="text-sm font-medium tabular-nums">{count}</span>
                  </div>
                  <Progress value={share} aria-label={`${STATUS_LABEL[status]} share`} />
                </div>
              )
            })}
          </FramePanel>
        </Frame>
      </div>

      <Frame className="min-w-0">
        <FrameHeader>
          <FrameTitle>Distribusi Pipeline per Tahap</FrameTitle>
          <p className="text-xs text-muted-foreground">
            {isAll ? "Total seluruh pipeline Area 141" : `Pipeline aktif Cabang ${currentBranch?.name}`} ({filteredPipeline.length} pipeline)
          </p>
        </FrameHeader>
        <FramePanel>
          <ChartContainer config={stageConfig} className="h-72 w-full">
            <BarChart accessibilityLayer data={stageData}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="stage" tickLine={false} axisLine={false} tickMargin={8} interval={0} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
              <ChartLegend content={<ChartLegendContent />} />
              {CATEGORIES.map((category) => (
                <Bar key={category} dataKey={category} stackId="stage" fill={`var(--color-${category})`} />
              ))}
            </BarChart>
          </ChartContainer>
        </FramePanel>
      </Frame>
    </div>
  )
}
