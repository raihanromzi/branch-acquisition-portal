"use client"

import { useEffect, useState } from "react"
import { NavigationIcon, PhoneIcon, XIcon } from "lucide-react"

import { EdcStatusBadge } from "@/components/monitoring/edc-status-badge"
import { EdcVisitHistory } from "@/components/monitoring/edc-visit-history"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatRupiah } from "@/src/domain/currency"
import type { EdcMerchantDto, EdcVisitRecord } from "@/src/types/edc"

function formatDistance(meters: number | null) {
  return meters === null ? "Tanpa koordinat" : `${Math.round(meters)} m`
}

export function EdcMerchantCard({
  merchant,
  onClose,
  onLogVisit,
}: {
  merchant: EdcMerchantDto
  onClose: () => void
  onLogVisit: (merchant: EdcMerchantDto) => void
}) {
  const [visits, setVisits] = useState<EdcVisitRecord[]>([])
  const [loading, setLoading] = useState(true)

  // The parent keys this card by merchant and refresh count, so each load starts with loading=true on mount.
  useEffect(() => {
    let cancelled = false
    fetch(`/api/edc/visits?merchantId=${encodeURIComponent(merchant.id)}`)
      .then((response) => (response.ok ? response.json() : []))
      .then((data: EdcVisitRecord[]) => {
        if (!cancelled) setVisits(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!cancelled) setVisits([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [merchant.id])

  const navUrl = merchant.latitude !== null && merchant.longitude !== null
    ? `https://www.google.com/maps/dir/?api=1&destination=${merchant.latitude},${merchant.longitude}`
    : null

  const dropIsPositive = merchant.dropPercentage > 0

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <EdcStatusBadge status={merchant.healthStatus} />
          <h3 className="mt-1.5 truncate text-sm font-semibold">{merchant.merchantName}</h3>
          <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
            {merchant.productType.replace("_", " ")} · MID {merchant.mid}
          </p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup detail merchant">
          <XIcon data-icon="inline-start" />
        </Button>
      </div>

      <Tabs defaultValue="detail">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="detail" className="text-xs">Detail</TabsTrigger>
          <TabsTrigger value="history" className="text-xs">Riwayat kunjungan</TabsTrigger>
        </TabsList>

        <TabsContent value="detail" className="mt-3">
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-md bg-muted/50 p-2.5">
              <dt className="text-muted-foreground">Volume saat ini</dt>
              <dd className="mt-0.5 font-semibold tabular-nums">{formatRupiah(merchant.salesVolumeCurrent)}</dd>
            </div>
            <div className="rounded-md bg-muted/50 p-2.5">
              <dt className="text-muted-foreground">Volume sebelumnya</dt>
              <dd className="mt-0.5 tabular-nums">{formatRupiah(merchant.salesVolumePrevious)}</dd>
            </div>
            <div className="rounded-md bg-muted/50 p-2.5">
              <dt className="text-muted-foreground">Penurunan</dt>
              <dd className={`mt-0.5 font-semibold tabular-nums ${dropIsPositive ? "text-destructive" : "text-foreground"}`}>
                {merchant.dropPercentage.toFixed(1)}%
              </dd>
            </div>
            <div className="rounded-md bg-muted/50 p-2.5">
              <dt className="text-muted-foreground">Transaksi</dt>
              <dd className="mt-0.5 tabular-nums">
                {merchant.txCountCurrent} / {merchant.txCountPrevious}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Alamat</dt>
              <dd className="mt-0.5 leading-snug">{merchant.businessAddress}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Jarak dari cabang</dt>
              <dd className="mt-0.5 tabular-nums">{formatDistance(merchant.distanceMeters)}</dd>
            </div>
            {merchant.contactPhone ? (
              <div>
                <dt className="text-muted-foreground">Telepon</dt>
                <dd className="mt-0.5 flex items-center gap-1 tabular-nums">
                  <PhoneIcon className="size-3" />
                  {merchant.contactPhone}
                </dd>
              </div>
            ) : null}
            {merchant.lastVisitedAt ? (
              <div className="col-span-2 text-muted-foreground">
                Terakhir dikunjungi {new Date(merchant.lastVisitedAt).toLocaleDateString("id-ID")}
              </div>
            ) : null}
          </dl>
        </TabsContent>

        <TabsContent value="history" className="mt-3">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
              <Spinner />
              Memuat riwayat...
            </div>
          ) : (
            <EdcVisitHistory visits={visits} />
          )}
        </TabsContent>
      </Tabs>

      <Separator />

      <div className="grid grid-cols-2 gap-2">
        {navUrl ? (
          <Button asChild variant="outline" size="sm">
            <a href={navUrl} target="_blank" rel="noreferrer">
              <NavigationIcon data-icon="inline-start" />
              Navigasi
            </a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled>Tanpa koordinat</Button>
        )}
        <Button size="sm" onClick={() => onLogVisit(merchant)}>Catat kunjungan</Button>
      </div>
    </div>
  )
}
