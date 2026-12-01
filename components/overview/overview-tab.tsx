"use client"

import { useEffect, useMemo, useState } from "react"
import { Area, AreaChart, Bar, BarChart, Cell, CartesianGrid, Pie, PieChart, XAxis } from "recharts"
import { CalendarDaysIcon } from "lucide-react"

import { TYPE_LABEL } from "@/components/intake/status"
import { Badge } from "@/components/reui/badge"
import { Alert, AlertDescription } from "@/components/reui/alert"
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
import { Skeleton } from "@/components/ui/skeleton"
import { formatRupiah } from "@/src/domain/currency"
import { ALL_SCOPE_ID, salesChangePercent } from "@/src/domain/dashboard-summary"
import { STAGE_LABEL, STAGE_ORDER } from "@/src/domain/pipeline"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { EdcDashboardSummary } from "@/src/types/edc"
import type { PipelineCategory } from "@/src/types/entities"

const CATEGORIES: PipelineCategory[] = ["PAYROLL", "PRIORITY", "BUSINESS", "MERCHANT"]

const trendConfig = {
  submissions: { label: "Submissions", color: "var(--primary)" },
} satisfies ChartConfig

const mixConfig = {
  edc: { label: "EDC", color: "var(--primary)" },
  lvm: { label: "LVM", color: "var(--chart-2)" },
} satisfies ChartConfig

const stageConfig = {
  PAYROLL: { label: "Payroll", color: "var(--primary)" },
  PRIORITY: { label: "Priority", color: "var(--chart-2)" },
  BUSINESS: { label: "Business", color: "var(--chart-3)" },
  MERCHANT: { label: "Merchant", color: "var(--chart-4)" },
} satisfies ChartConfig

function KpiTile({ label, value, note }: { label: string; value?: string; note?: string }) {
  return (
    <Frame>
      <FramePanel className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {value === undefined ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
        )}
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
  const { branches } = getCatalog()

  const isAll = !selectedBranchId || selectedBranchId === ALL_SCOPE_ID
  const scopeId = isAll ? ALL_SCOPE_ID : selectedBranchId
  const currentBranch = branches.find((b) => b.id === selectedBranchId)
  const branchById = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches])

  const [summary, setSummary] = useState<EdcDashboardSummary | null>(null)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/edc/summary?branchId=${encodeURIComponent(scopeId)}`)
      .then(async (response) => {
        const body = (await response.json()) as EdcDashboardSummary & { error?: string }
        if (!response.ok) throw new Error(body.error ?? "Gagal memuat ringkasan EDC.")
        return body
      })
      .then((body) => {
        if (cancelled) return
        setSummary(body)
        setSummaryError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setSummaryError(error instanceof Error ? error.message : "Gagal memuat ringkasan EDC.")
      })
    return () => {
      cancelled = true
    }
  }, [scopeId])

  // Ignore a summary left over from the previous scope while the new one loads.
  const current = summary?.scopeId === scopeId ? summary : null
  const mixData = [
    { name: "edc", label: "EDC", value: current?.totals.edcActive ?? 0, fill: "var(--color-edc)" },
    { name: "lvm", label: "LVM", value: current?.totals.lvmActive ?? 0, fill: "var(--color-lvm)" },
  ]
  const mixTotal = mixData.reduce((sum, item) => sum + item.value, 0)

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

  const submissionsByType = useMemo(
    () =>
      (["PAYROLL", "BUSINESS", "PRIORITY", "INDIVIDUAL"] as const)
        .map((type) => ({ type, count: filteredSubmissions.filter((item) => item.acquisitionType === type).length }))
        .filter((item) => item.count > 0),
    [filteredSubmissions],
  )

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

  const scopeName = isAll ? "Area 141" : `${currentBranch?.code} · ${currentBranch?.name}`
  const salesChange = current
    ? salesChangePercent(current.totals.salesVolumeCurrent, current.totals.salesVolumePrevious)
    : 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <p className="text-sm font-semibold text-foreground">
            {isAll
              ? "🏢 Konsolidasi Area 141 Surabaya Gentengkali (31 Cabang)"
              : `🏢 ${currentBranch?.code} - ${currentBranch?.name} (${currentBranch?.class})`}
          </p>
          <p className="text-xs text-muted-foreground">Ringkasan EDC & LVM · Pipeline · Pengajuan</p>
        </div>
        <Button type="button" variant="outline" size="sm">
          <CalendarDaysIcon data-icon="inline-start" />
          Bulan Berjalan
        </Button>
      </div>

      {summaryError ? (
        <Alert variant="destructive">
          <AlertDescription>{summaryError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiTile
          label="Total EDC aktif"
          value={current ? String(current.totals.edcActive) : undefined}
          note={current ? `${current.totals.edcInactive} tidak aktif` : undefined}
        />
        <KpiTile
          label="Total LVM aktif"
          value={current ? String(current.totals.lvmActive) : undefined}
          note={current ? `${current.totals.lvmInactive} tidak aktif` : undefined}
        />
        <KpiTile
          label="Merchant bermasalah"
          value={current ? String(current.totals.redCount) : undefined}
          note={current ? `${current.totals.yellowCount} perlu dipantau` : undefined}
        />
        <KpiTile
          label="Volume penjualan bulanan"
          value={current ? formatRupiah(current.totals.salesVolumeCurrent) : undefined}
          note={current ? `${salesChange > 0 ? "+" : ""}${salesChange}% vs periode sebelumnya` : undefined}
        />
        <KpiTile
          label="Total data masuk"
          value={String(filteredSubmissions.length)}
          note="Pengajuan tersimpan di database"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Frame className="min-w-0">
          <FrameHeader>
            <FrameTitle>Komposisi EDC & LVM</FrameTitle>
            <p className="text-xs text-muted-foreground">
              {currentBranch?.code} · {currentBranch?.name}
            </p>
          </FrameHeader>
          <FramePanel>
            {current ? (
              mixTotal > 0 ? (
                <ChartContainer config={mixConfig} className="mx-auto h-64 w-full">
                  <PieChart accessibilityLayer>
                    <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="name" />} />
                    <Pie data={mixData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={96} strokeWidth={2}>
                      {mixData.map((item) => (
                        <Cell key={item.name} fill={item.fill} />
                      ))}
                    </Pie>
                    <ChartLegend content={<ChartLegendContent nameKey="name" />} />
                  </PieChart>
                </ChartContainer>
              ) : (
                <p className="flex h-64 items-center justify-center text-xs text-muted-foreground">
                  Belum ada EDC atau LVM aktif di cabang ini.
                </p>
              )
            ) : (
              <Skeleton className="mx-auto h-64 w-full" />
            )}
          </FramePanel>
        </Frame>

        <Frame className="min-w-0">
          <FrameHeader>
            <FrameTitle>Merchant Bermasalah</FrameTitle>
            <p className="text-xs text-muted-foreground">
              {scopeName} · status EDC merah, penjualan terendah
            </p>
          </FrameHeader>
          <FramePanel>
            {current ? (
              current.problems.length > 0 ? (
                <ul className="flex flex-col divide-y">
                  {current.problems.map((merchant) => {
                    const drop = merchant.dropPercentage
                    return (
                      <li key={merchant.id} className="flex items-start justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <p className="truncate text-sm font-medium">{merchant.merchantName}</p>
                          <p className="text-xs text-muted-foreground">
                            {branchById.get(merchant.branchId)?.name ?? merchant.branchId} ·{" "}
                            {formatRupiah(merchant.salesVolumeCurrent)}
                          </p>
                        </div>
                        <Badge variant="destructive-light" className="shrink-0 tabular-nums">
                          {drop > 0 ? "-" : "+"}
                          {Math.abs(drop)}%
                        </Badge>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">Tidak ada merchant bermasalah di cakupan ini.</p>
              )
            ) : (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            )}
          </FramePanel>
        </Frame>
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
            <FrameTitle>Komposisi Kategori Akuisisi</FrameTitle>
            <p className="text-xs text-muted-foreground">{filteredSubmissions.length} pengajuan</p>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            {submissionsByType.length === 0 ? (
              <p className="text-xs text-muted-foreground">Belum ada data pengajuan.</p>
            ) : (
              submissionsByType.map(({ type, count }) => {
                const share = filteredSubmissions.length > 0 ? Math.round((count / filteredSubmissions.length) * 100) : 0
                return (
                  <div key={type} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <Badge variant="info-light">{TYPE_LABEL[type]}</Badge>
                      <span className="text-sm font-medium tabular-nums">{count}</span>
                    </div>
                    <Progress value={share} aria-label={`${TYPE_LABEL[type]} share`} />
                  </div>
                )
              })
            )}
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
