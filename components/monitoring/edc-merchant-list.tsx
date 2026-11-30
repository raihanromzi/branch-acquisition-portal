"use client"

import { useMemo, useState } from "react"
import { SearchIcon } from "lucide-react"

import { EdcStatusBadge } from "@/components/monitoring/edc-status-badge"
import { Badge } from "@/components/reui/badge"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatRupiah } from "@/src/domain/currency"
import type { EdcMerchantDto, HealthStatus, ProductType } from "@/src/types/edc"

const PRODUCT_FILTERS: { key: ProductType | "ALL"; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "EDC", label: "EDC" },
  { key: "LIVIN_MERCHANT", label: "Livin'" },
  { key: "BOTH", label: "Keduanya" },
]

const STATUS_TABS: { key: HealthStatus | "ALL"; label: string }[] = [
  { key: "ALL", label: "Semua" },
  { key: "RED", label: "Needs visit" },
  { key: "YELLOW", label: "Watchlist" },
  { key: "GREEN", label: "Healthy" },
]

function formatDistance(meters: number | null) {
  return meters === null ? "Tanpa koordinat" : `${Math.round(meters)} m`
}

export function EdcMerchantList({
  merchants,
  selectedId,
  onSelect,
  statusFilter,
  onStatusFilter,
  productFilter,
  onProductFilter,
  search,
  onSearch,
}: {
  merchants: EdcMerchantDto[]
  selectedId: string | null
  onSelect: (merchant: EdcMerchantDto) => void
  statusFilter: HealthStatus | "ALL"
  onStatusFilter: (value: HealthStatus | "ALL") => void
  productFilter: ProductType | "ALL"
  onProductFilter: (value: ProductType | "ALL") => void
  search: string
  onSearch: (value: string) => void
}) {
  const [query, setQuery] = useState(search)

  const counts = useMemo(
    () => ({
      ALL: merchants.length,
      RED: merchants.filter((item) => item.healthStatus === "RED").length,
      YELLOW: merchants.filter((item) => item.healthStatus === "YELLOW").length,
      GREEN: merchants.filter((item) => item.healthStatus === "GREEN").length,
    }),
    [merchants],
  )

  function handleSearch(value: string) {
    setQuery(value)
    onSearch(value)
  }

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Cari merchant"
          placeholder="Cari nama, CIF, atau MID"
          value={query}
          onChange={(event) => handleSearch(event.target.value)}
          className="h-9 pl-8 text-xs"
        />
      </div>

      <Tabs value={statusFilter} onValueChange={(value) => onStatusFilter(value as HealthStatus | "ALL")}>
        <TabsList className="grid w-full grid-cols-4">
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.key} value={tab.key} className="text-xs">
              {tab.label} ({counts[tab.key]})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="flex flex-wrap gap-1.5">
        {PRODUCT_FILTERS.map((product) => (
          <button
            key={product.key}
            type="button"
            aria-pressed={productFilter === product.key}
            onClick={() => onProductFilter(product.key)}
            className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
              productFilter === product.key
                ? "border-primary bg-primary/10 font-medium text-primary"
                : "border-border text-muted-foreground hover:bg-muted/50"
            }`}
          >
            {product.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        {merchants.map((merchant) => {
          const isSelected = merchant.id === selectedId
          return (
            <button
              key={merchant.id}
              type="button"
              onClick={() => onSelect(merchant)}
              className={`flex w-full flex-col gap-2 rounded-lg border p-3 text-left transition-colors ${
                isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{merchant.merchantName}</p>
                  <p className="truncate text-xs text-muted-foreground">{merchant.businessAddress}</p>
                </div>
                <span className="shrink-0 text-xs font-medium tabular-nums">{formatRupiah(merchant.salesVolumeCurrent)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <EdcStatusBadge status={merchant.healthStatus} />
                <span className="truncate text-xs text-muted-foreground tabular-nums">
                  {formatDistance(merchant.distanceMeters)} · {merchant.mid}
                </span>
              </div>
            </button>
          )
        })}
        {merchants.length === 0 ? (
          <p className="px-2 py-8 text-center text-xs text-muted-foreground">Tidak ada merchant yang cocok.</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-2 text-xs text-muted-foreground">
        <Badge variant="destructive-light">{counts.RED} needs visit</Badge>
        <span>{counts.YELLOW} watchlist</span>
        <span>{counts.GREEN} healthy</span>
      </div>
    </div>
  )
}
