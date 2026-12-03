"use client"

import { useEffect, useMemo, useState } from "react"
import { RefreshCwIcon } from "lucide-react"

import { EdcCsvUploader } from "@/components/monitoring/edc-csv-uploader"
import { EdcMerchantCard } from "@/components/monitoring/edc-merchant-card"
import { EdcMerchantList } from "@/components/monitoring/edc-merchant-list"
import { EdcVisitModal } from "@/components/monitoring/edc-visit-modal"
import type { MapPoint } from "@/components/monitoring/merchant-map"
import { MerchantMapLazy } from "@/components/monitoring/merchant-map-lazy"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { EdcMerchantDto, EdcMerchantListResponse, HealthStatus, ProductType } from "@/src/types/edc"

const MARKER_COLORS: Record<HealthStatus, string> = {
  RED: "var(--destructive)",
  YELLOW: "var(--warning)",
  GREEN: "var(--success)",
}

export function MonitoringTab() {
  const { selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const branchId = selectedBranchId && selectedBranchId !== "ALL" ? selectedBranchId : branches[0]?.id ?? ""
  const [data, setData] = useState<EdcMerchantListResponse | null>(null)
  const [selected, setSelected] = useState<EdcMerchantDto | null>(null)
  const [status, setStatus] = useState<HealthStatus | "ALL">("ALL")
  const [product, setProduct] = useState<ProductType | "ALL">("ALL")
  const [search, setSearch] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [visitOpen, setVisitOpen] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const branch = branches.find((item) => item.id === branchId) ?? branches[0]

  useEffect(() => {
    if (!branchId) return
    let cancelled = false
    const params = new URLSearchParams({ branchId, status, product, search })
    fetch(`/api/edc/merchants?${params}`)
      .then(async (response) => {
        const body = (await response.json()) as EdcMerchantListResponse & { error?: string }
        if (!response.ok) throw new Error(body.error ?? "Gagal memuat merchant EDC.")
        if (cancelled) return
        setData(body)
        setError(null)
        setSelected((current) => body.merchants.find((item) => item.id === current?.id) ?? null)
      })
      .catch((error_: unknown) => {
        if (!cancelled) setError(error_ instanceof Error ? error_.message : "Gagal memuat merchant EDC.")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [branchId, status, product, search, refreshKey])

  const mapPoints = useMemo<MapPoint[]>(
    () => (data?.merchants ?? []).flatMap((merchant) => {
      if (merchant.latitude === null || merchant.longitude === null) return []
      return [{
        id: merchant.id,
        latitude: merchant.latitude,
        longitude: merchant.longitude,
        label: merchant.merchantName,
        color: MARKER_COLORS[merchant.healthStatus],
        emphasis: merchant.healthStatus === "RED",
      }]
    }),
    [data],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="text-sm font-medium text-foreground">
          {branch ? `${branch.code} - ${branch.name}` : "Cabang"}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>
            <RefreshCwIcon className={loading ? "animate-spin" : undefined} data-icon="inline-start" />
            Refresh
          </Button>
          <EdcCsvUploader branchId={branchId} onUploaded={() => setRefreshKey((key) => key + 1)} />
        </div>
      </div>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_320px]">
        <Frame className="h-[640px] min-h-0" spacing="sm">
          <FrameHeader><FrameTitle>Merchant</FrameTitle></FrameHeader>
          <FramePanel className="min-h-0">
            {data ? (
              <EdcMerchantList
                merchants={data.merchants}
                counts={{
                  ALL: data.summary.total,
                  RED: data.summary.redCount,
                  YELLOW: data.summary.yellowCount,
                  GREEN: data.summary.greenCount,
                }}
                selectedId={selected?.id ?? null}
                onSelect={setSelected}
                statusFilter={status}
                onStatusFilter={setStatus}
                productFilter={product}
                onProductFilter={setProduct}
                search={search}
                onSearch={setSearch}
              />
            ) : <p className="text-xs text-muted-foreground">Memuat merchant...</p>}
          </FramePanel>
        </Frame>

        <Frame className="h-[640px] min-h-0" spacing="sm">
          <FrameHeader><FrameTitle>Peta merchant</FrameTitle></FrameHeader>
          <FramePanel className="min-h-0 p-0">
            <MerchantMapLazy
              points={mapPoints}
              activePointId={selected?.id}
              onSelect={(id) => setSelected(data?.merchants.find((item) => item.id === id) ?? null)}
              heightClassName="h-full min-h-[580px]"
            />
          </FramePanel>
        </Frame>

        <Frame className="h-[640px] min-h-0" spacing="sm">
          <FrameHeader><FrameTitle>Detail merchant</FrameTitle></FrameHeader>
          <FramePanel className="min-h-0 overflow-y-auto">
            {selected ? (
              <EdcMerchantCard key={`${selected.id}-${refreshKey}`} merchant={selected} onClose={() => setSelected(null)} onLogVisit={() => setVisitOpen(true)} />
            ) : <p className="py-8 text-center text-xs text-muted-foreground">Pilih merchant untuk melihat detail.</p>}
          </FramePanel>
        </Frame>
      </div>

      <EdcVisitModal merchant={selected} branchId={branchId} open={visitOpen} onOpenChange={setVisitOpen} onSaved={() => setRefreshKey((key) => key + 1)} />
    </div>
  )
}
