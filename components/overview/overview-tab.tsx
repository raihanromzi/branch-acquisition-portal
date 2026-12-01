"use client"

import { useEffect, useMemo, useState } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis } from "recharts"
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
import { ALL_SCOPE_ID, rankByReach, salesChangePercent } from "@/src/domain/dashboard-summary"
import { STAGE_LABEL, STAGE_ORDER } from "@/src/domain/pipeline"
import { getCatalog, setSelectedBranch } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { EdcDashboardSummary } from "@/src/types/edc"
import type { PipelineCategory } from "@/src/types/entities"
import { cn } from "@/lib/utils"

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
  // A selected branch shows only its own row; the Area view ranks every branch.
  const rankedBranches = useMemo(() => {
    if (!current) return []
    const ranked = rankByReach(current.branches)
    return isAll ? ranked : ranked.filter((row) => row.branchId === selectedBranchId)
  }, [current, isAll, selectedBranchId])
  const maxReach = Math.max(1, ...rankedBranches.map((row) => row.edcActive + row.lvmActive))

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
            <FrameTitle>{isAll ? "Perbandingan EDC & LVM per Cabang" : "EDC & LVM Cabang"}</FrameTitle>
            <p className="text-xs text-muted-foreground">
              {isAll
                ? "Diurutkan dari jumlah EDC + LVM aktif. Klik cabang untuk memilihnya."
                : `${currentBranch?.code} · ${currentBranch?.name}`}
            </p>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-primary" aria-hidden />
                EDC
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-(--chart-2)" aria-hidden />
                LVM
              </span>
            </div>
          </FrameHeader>
          <FramePanel className="max-h-[520px] overflow-y-auto p-2">
            {current ? (
              <ul className="flex flex-col">
                {rankedBranches.map((row) => {
                  const branch = branchById.get(row.branchId)
                  const isSelected = row.branchId === selectedBranchId
                  return (
                    <li key={row.branchId}>
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => setSelectedBranch(row.branchId)}
                        className={cn(
                          "flex w-full flex-col gap-1.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-muted",
                          isSelected && "bg-muted",
                        )}
                      >
                        <span className="flex items-center justify-between gap-3 text-sm">
                          <span className="truncate font-medium">
                            {branch ? `${branch.code} · ${branch.name}` : row.branchId}
                          </span>
                          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                            EDC {row.edcActive} · LVM {row.lvmActive}
                          </span>
                        </span>
                        <span className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
                          <span className="h-full bg-primary" style={{ width: `${(row.edcActive / maxReach) * 100}%` }} />
                          <span className="h-full bg-(--chart-2)" style={{ width: `${(row.lvmActive / maxReach) * 100}%` }} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="flex flex-col gap-2">
                {Array.from({ length: 6 }, (_, index) => (
                  <Skeleton key={index} className="h-10 w-full" />
                ))}
              </div>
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
