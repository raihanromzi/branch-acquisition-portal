"use client"

import { useEffect, useState } from "react"

import { KpiCards } from "@/components/monitoring/kpi-cards"
import { MerchantDrawer } from "@/components/monitoring/merchant-drawer"
import { MerchantMapLazy } from "@/components/monitoring/merchant-map-lazy"
import { RoutePanel } from "@/components/monitoring/route-panel"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { Merchant } from "@/src/types/entities"

export function MonitoringTab() {
  const { selectedBranchId } = useStore()
  const { branches, kpi, merchants } = getCatalog()
  const [branchId, setBranchId] = useState(
    selectedBranchId && selectedBranchId !== "ALL" ? selectedBranchId : branches[0]?.id ?? "",
  )
  const [selected, setSelected] = useState<Merchant | null>(null)

  useEffect(() => {
    if (selectedBranchId && selectedBranchId !== "ALL") {
      setBranchId(selectedBranchId)
    }
  }, [selectedBranchId])

  const branch = branches.find((item) => item.id === branchId) ?? branches[0]
  const branchKpi = kpi.find((row) => row.branchId === branch?.id)
  const branchMerchants = merchants.filter((merchant) => merchant.branchId === branch?.id)

  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")

  return (
    <div className="flex flex-col gap-4">
      <div className="flex max-w-sm flex-col gap-2">
        <Label className="text-xs">Pilih Cabang untuk Pemetaan GIS & EDC</Label>
        <Select value={branchId} onValueChange={setBranchId}>
          <SelectTrigger className="w-full text-xs h-9">
            <SelectValue placeholder="Pilih Cabang" />
          </SelectTrigger>
          <SelectContent className="max-h-[320px]">
            <SelectGroup>
              <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                Total B1 (Kelas B.1)
              </SelectLabel>
              {b1.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.code} - {item.name}
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectGroup>
              <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                Total B2 (Kelas B.2)
              </SelectLabel>
              {b2.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.code} - {item.name}
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectGroup>
              <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                Total B3 (Kelas B.3)
              </SelectLabel>
              {b3.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.code} - {item.name}
                </SelectItem>
              ))}
            </SelectGroup>
            <SelectGroup>
              <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                Total B4 (Kelas B.4)
              </SelectLabel>
              {b4.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.code} - {item.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {branchKpi ? <KpiCards kpi={branchKpi} /> : null}

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Frame>
          <FrameHeader>
            <FrameTitle>Peta Sebaran Merchant & Alert EDC ({branch?.name})</FrameTitle>
            <p className="text-xs text-muted-foreground">
              Marker merah menunjukkan merchant dengan EDC aktif namun sales volume rendah (&lt; Rp 5 Juta/bln).
            </p>
          </FrameHeader>
          <FramePanel>
            <MerchantMapLazy merchants={branchMerchants} onSelect={setSelected} />
          </FramePanel>
        </Frame>
        <Frame>
          <FrameHeader>
            <FrameTitle>Rekomendasi Rute Kunjungan Intervensi</FrameTitle>
            <p className="text-xs text-muted-foreground">
              Rute terpendek dari kantor {branch?.name} ke merchant low volume.
            </p>
          </FrameHeader>
          <FramePanel>{branch ? <RoutePanel branch={branch} merchants={branchMerchants} /> : null}</FramePanel>
        </Frame>
      </div>
      <MerchantDrawer
        merchant={selected}
        onClose={() => setSelected(null)}
        onScheduleVisit={(merchant) => {
          setSelected(null)
          window.alert(`Jadwal intervensi kunjungan ditambahkan untuk ${merchant.storeName}.`)
        }}
      />
    </div>
  )
}
