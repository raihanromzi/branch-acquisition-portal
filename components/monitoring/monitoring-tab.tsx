"use client"

import { useEffect, useMemo, useState } from "react"
import { RefreshCwIcon } from "lucide-react"

import { EdcCsvUploader } from "@/components/monitoring/edc-csv-uploader"
import { EdcMerchantCard } from "@/components/monitoring/edc-merchant-card"
import { EdcMerchantList } from "@/components/monitoring/edc-merchant-list"
import { EdcVisitModal } from "@/components/monitoring/edc-visit-modal"
import type { MapPoint } from "@/components/monitoring/merchant-map"
import { MerchantMapLazy } from "@/components/monitoring/merchant-map-lazy"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
  const [branchId, setBranchId] = useState(selectedBranchId && selectedBranchId !== "ALL" ? selectedBranchId : branches[0]?.id ?? "")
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

  async function loadEdc() {
    if (!branchId) return
    setLoading(true)
    try {
      const params = new URLSearchParams({ branchId, status, product, search })
      const response = await fetch(`/api/edc/merchants?${params}`)
      const body = (await response.json()) as EdcMerchantListResponse & { error?: string }
      if (!response.ok) throw new Error(body.error ?? "Gagal memuat merchant EDC.")
      setData(body)
      setError(null)
      setSelected((current) => body.merchants.find((item) => item.id === current?.id) ?? null)
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Gagal memuat merchant EDC.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadEdc()
    // loadEdc intentionally derives its query from the current filter values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  function handleBranchChange(nextBranchId: string) {
    setBranchId(nextBranchId)
    setSelected(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex w-72 flex-col gap-1.5">
          <Label className="text-xs">Cabang</Label>
          <Select value={branchId} onValueChange={handleBranchChange}>
            <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {branches.map((item) => <SelectItem key={item.id} value={item.id}>{item.code} - {item.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>
            <RefreshCwIcon className={loading ? "animate-spin" : undefined} data-icon="inline-start" />
            Refresh
          </Button>
          <EdcCsvUploader branchId={branchId} onUploaded={() => setRefreshKey((key) => key + 1)} />
        </div>
      </div>

      {data ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="mr-2 text-muted-foreground"><span className="font-semibold tabular-nums text-foreground">{data.summary.total}</span> merchant</span>
          <Badge variant="destructive-light">{data.summary.redCount} perlu kunjungan</Badge>
          <Badge variant="warning-light">{data.summary.yellowCount} perlu dipantau</Badge>
          <Badge variant="success-light">{data.summary.greenCount} sehat</Badge>
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)_320px]">
        <Frame className="h-[640px] min-h-0" spacing="sm">
          <FrameHeader><FrameTitle>Merchant</FrameTitle></FrameHeader>
          <FramePanel className="min-h-0">
            {data ? (
              <EdcMerchantList
                merchants={data.merchants}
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
              onSelect={(id) => setSelected(data?.merchants.find((item) => item.id === id) ?? null)}
              heightClassName="h-full min-h-[580px]"
            />
          </FramePanel>
        </Frame>

        <Frame className="h-[640px] min-h-0" spacing="sm">
          <FrameHeader><FrameTitle>Detail merchant</FrameTitle></FrameHeader>
          <FramePanel className="min-h-0 overflow-y-auto">
            {selected ? (
              <EdcMerchantCard merchant={selected} refreshKey={refreshKey} onClose={() => setSelected(null)} onLogVisit={() => setVisitOpen(true)} />
            ) : <p className="py-8 text-center text-xs text-muted-foreground">Pilih merchant untuk melihat detail.</p>}
          </FramePanel>
        </Frame>
      </div>

      <EdcVisitModal merchant={selected} branchId={branchId} open={visitOpen} onOpenChange={setVisitOpen} onSaved={() => setRefreshKey((key) => key + 1)} />
    </div>
  )
}
