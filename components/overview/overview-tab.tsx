"use client"

import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { Area, AreaChart, Bar, BarChart, Cell, CartesianGrid, Pie, PieChart, XAxis } from "recharts"
import { CalendarDaysIcon } from "lucide-react"

import { TYPE_LABEL } from "@/components/intake/status"
import { Alert, AlertDescription } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchPipelineSummary } from "@/src/data/pipeline-client"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import { formatRupiah } from "@/src/domain/currency"
import { ALL_SCOPE_ID, salesChangePercent } from "@/src/domain/dashboard-summary"
import { monthLabel, recentMonths } from "@/src/domain/month"
import { PIPELINE_STATUS_LABEL, type PipelineSummary } from "@/src/domain/pipeline"
import type { EdcDashboardSummary } from "@/src/types/edc"
import { PIPELINE_STATUSES } from "@/src/types/entities"

const trendConfig = {
  submissions: { label: "Submissions", color: "var(--primary)" },
} satisfies ChartConfig

const mixConfig = {
  edc: { label: "EDC", color: "var(--primary)" },
  lvm: { label: "LVM", color: "var(--chart-2)" },
} satisfies ChartConfig

const statusConfig = {
  count: { label: "Pipeline", color: "var(--primary)" },
} satisfies ChartConfig

function KpiTile({ label, value, note }: { label: string; value?: string | null; note?: string }) {
  return (
    <Frame>
      <FramePanel className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">{label}</p>
        {value == null ? (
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

/** Every dashboard block renders from one load: nothing shows until the EDC and pipeline numbers are both in. */
export function OverviewTab() {
  const { submissions, selectedBranchId } = useStore()
  const { branches } = getCatalog()

  const isAll = !selectedBranchId || selectedBranchId === ALL_SCOPE_ID
  const scopeId = isAll ? ALL_SCOPE_ID : selectedBranchId
  const currentBranch = branches.find((b) => b.id === selectedBranchId)
  const branchById = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches])

  // Current month by default, read on the client only (the server render has no clock). The month filters
  // submissions and pipelines; the EDC snapshot has no history.
  const currentMonth = useSyncExternalStore(
    () => () => {},
    () => recentMonths(new Date(), 1)[0],
    () => null,
  )
  const [pickedMonth, setPickedMonth] = useState<string | null>(null)
  const month = pickedMonth ?? currentMonth
  const monthOptions = useMemo(
    () => (currentMonth ? recentMonths(new Date(`${currentMonth}-01T00:00:00Z`), 12) : []),
    [currentMonth],
  )

  const [edcState, setEdcState] = useState<{ scopeId: string; data: EdcDashboardSummary } | null>(null)
  const [pipelineState, setPipelineState] = useState<{ key: string; data: PipelineSummary } | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/edc/summary?branchId=${encodeURIComponent(scopeId)}`)
      .then(async (response) => {
        const body = (await response.json()) as EdcDashboardSummary & { error?: string }
        if (!response.ok) throw new Error(body.error ?? "Gagal memuat ringkasan EDC.")
        return body
      })
      .then((data) => {
        if (cancelled) return
        setEdcState({ scopeId, data })
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoadError(error instanceof Error ? error.message : "Gagal memuat ringkasan EDC.")
      })
    return () => {
      cancelled = true
    }
  }, [scopeId])

  useEffect(() => {
    if (!month) return
    let cancelled = false
    fetchPipelineSummary(scopeId, month)
      .then((data) => {
        if (cancelled) return
        setPipelineState({ key: `${scopeId}|${month}`, data })
        setLoadError(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoadError(error instanceof Error ? error.message : "Gagal memuat ringkasan pipeline.")
      })
    return () => {
      cancelled = true
    }
  }, [scopeId, month])

  // Data left over from the previous scope or month is ignored while the new one loads.
  const edcData = edcState?.scopeId === scopeId ? edcState.data : null
  const pipelineData = month && pipelineState?.key === `${scopeId}|${month}` ? pipelineState.data : null
  const ready = edcData !== null && pipelineData !== null

  // Submissions filtered by branch
  const filteredSubmissions = useMemo(
    () =>
      submissions.filter(
        (item) =>
          (isAll || item.branchId === selectedBranchId) && item.submittedAt.slice(0, 7) === month,
      ),
    [submissions, isAll, selectedBranchId, month],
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

  const scopeName = isAll ? "Area 141" : `${currentBranch?.code} · ${currentBranch?.name}`

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-semibold text-foreground">
          {isAll
            ? "🏢 Konsolidasi Area 141 Surabaya Gentengkali (31 Cabang)"
            : `🏢 ${currentBranch?.code} - ${currentBranch?.name} (${currentBranch?.class})`}
        </p>
        <p className="text-xs text-muted-foreground">Ringkasan EDC & LVM · Pipeline · Pengajuan</p>
      </div>
      <Select value={month ?? undefined} onValueChange={setPickedMonth}>
        <SelectTrigger size="sm" className="h-8 w-44 text-xs" aria-label="Bulan">
          <CalendarDaysIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {monthOptions.map((option) => (
            <SelectItem key={option} value={option}>
              {monthLabel(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )

  // All blocks share one load, so they show their skeletons together and fill in together.
  const current = edcData
  const pipeline = pipelineData
  const mixData = current
    ? [
        { name: "edc", label: "EDC", value: current.totals.edcActive, fill: "var(--color-edc)" },
        { name: "lvm", label: "LVM", value: current.totals.lvmActive, fill: "var(--color-lvm)" },
      ]
    : []
  const mixTotal = mixData.reduce((sum, item) => sum + item.value, 0)
  const statusData = pipeline
    ? PIPELINE_STATUSES.map((status) => ({ status: PIPELINE_STATUS_LABEL[status], count: pipeline.statusCounts[status] }))
    : []
  const salesChange = current ? salesChangePercent(current.totals.salesVolumeCurrent, current.totals.salesVolumePrevious) : 0

  return (
    <div className="flex flex-col gap-4">
      {header}

      {loadError ? (
        <Alert variant="destructive">
          <AlertDescription>{loadError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiTile
          label="Total EDC aktif"
          value={current && String(current.totals.edcActive)}
          note={current ? `${current.totals.edcInactive} tidak aktif` : undefined}
        />
        <KpiTile
          label="Total LVM aktif"
          value={current && String(current.totals.lvmActive)}
          note={current ? `${current.totals.lvmInactive} tidak aktif` : undefined}
        />
        <KpiTile
          label="Merchant bermasalah"
          value={current && String(current.totals.redCount)}
          note={current ? `${current.totals.yellowCount} perlu dipantau` : undefined}
        />
        <KpiTile
          label="Volume penjualan bulanan"
          value={current && formatRupiah(current.totals.salesVolumeCurrent)}
          note={current ? `${salesChange > 0 ? "+" : ""}${salesChange}% vs periode sebelumnya` : undefined}
        />
        <KpiTile
          label="Total data masuk"
          value={ready ? String(filteredSubmissions.length) : undefined}
          note="Pengajuan tersimpan di database"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Frame className="min-w-0">
          <FrameHeader>
            <FrameTitle>Komposisi EDC & LVM</FrameTitle>
            <p className="text-xs text-muted-foreground">
              {currentBranch?.code} · {currentBranch?.name}
            </p>
          </FrameHeader>
          <FramePanel>
            {!current ? (
              <Skeleton className="mx-auto h-64 w-full" />
            ) : mixTotal > 0 ? (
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
            {!current ? (
              <div className="flex flex-col gap-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : current.problems.length > 0 ? (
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
            )}
          </FramePanel>
        </Frame>

        <Frame className="min-w-0">
          <FrameHeader>
            <FrameTitle>Komposisi Kategori Akuisisi</FrameTitle>
            <p className="text-xs text-muted-foreground">{filteredSubmissions.length} pengajuan</p>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            {!ready ? (
              <div className="flex flex-col gap-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : submissionsByType.length === 0 ? (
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
          <FrameTitle>Kumulatif Perolehan (Submissions)</FrameTitle>
          <p className="text-xs text-muted-foreground">
            {isAll ? "Seluruh 31 cabang Area 141" : `Khusus Cabang ${currentBranch?.name}`}
          </p>
        </FrameHeader>
        <FramePanel>
          {!ready ? (
            <Skeleton className="h-80 w-full" />
          ) : submissionsPerDay.length > 0 ? (
            <ChartContainer config={trendConfig} className="h-80 w-full">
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
          <FrameTitle>Distribusi Status Pipeline</FrameTitle>
          <p className="text-xs text-muted-foreground">
            {isAll ? "Total seluruh pipeline Area 141" : `Pipeline Cabang ${currentBranch?.name}`} ({pipeline ? `${pipeline.totalPipeline} pipeline` : "memuat…"})
          </p>
        </FrameHeader>
        <FramePanel>
          {pipeline ? (
            <ChartContainer config={statusConfig} className="h-72 w-full">
              <BarChart accessibilityLayer data={statusData}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="status" tickLine={false} axisLine={false} tickMargin={8} interval={0} />
                <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={4} />
              </BarChart>
            </ChartContainer>
          ) : (
            <Skeleton className="h-72 w-full" />
          )}
        </FramePanel>
      </Frame>
    </div>
  )
}
