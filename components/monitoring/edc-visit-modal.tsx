"use client"

import { useState } from "react"
import { MapPinIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { formatRupiah } from "@/src/domain/currency"
import { branches } from "@/src/data/seed/branches"
import type { EdcMerchantDto, RootCause } from "@/src/types/edc"

const ROOT_CAUSES: { value: RootCause; label: string }[] = [
  { value: "PAPER_OUT", label: "Kertas thermal habis" },
  { value: "SIM_SIGNAL_DEAD", label: "SIM atau sinyal bermasalah" },
  { value: "CASHIER_UNTRAINED", label: "Kasir belum terlatih" },
  { value: "COMPETITOR_PROMO", label: "Promo kompetitor" },
  { value: "STORE_CLOSED", label: "Merchant tutup atau pindah" },
  { value: "OTHER", label: "Lainnya" },
]

export function EdcVisitModal({
  merchant,
  branchId,
  open,
  onOpenChange,
  onSaved,
}: {
  merchant: EdcMerchantDto | null
  branchId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved: () => void
}) {
  const [rootCause, setRootCause] = useState<RootCause | "">("")
  const [notes, setNotes] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const selectedMerchant = merchant
  if (!selectedMerchant) return null

  const branch = branches.find((item) => item.id === branchId)
  const latitude = selectedMerchant.latitude ?? branch?.latitude ?? null
  const longitude = selectedMerchant.longitude ?? branch?.longitude ?? null

  async function handleSubmit() {
    if (!selectedMerchant || !rootCause) {
      setError("Pilih root cause kunjungan.")
      return
    }
    setError(null)
    setSubmitting(true)

    try {
      const response = await fetch("/api/edc/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: selectedMerchant.id,
          visitorName: "Branch Officer",
          rootCause,
          actionTaken: notes.trim() || `Tindak lanjut ${rootCause}`,
          notes: notes.trim() || undefined,
        }),
      })

      const body = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(body.error ?? "Gagal menyimpan kunjungan.")

      setRootCause("")
      setNotes("")
      onOpenChange(false)
      onSaved()
    } catch (error_) {
      setError(error_ instanceof Error ? error_.message : "Gagal menyimpan kunjungan.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Input Kunjungan Merchant</DialogTitle>
          <DialogDescription className="text-xs">
            {selectedMerchant.merchantName} · {formatRupiah(selectedMerchant.salesVolumeCurrent)} · {selectedMerchant.mid}
          </DialogDescription>
        </DialogHeader>

        {latitude !== null && longitude !== null ? (
          <a
            href={`https://www.google.com/maps?q=${latitude},${longitude}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
          >
            <MapPinIcon className="size-3.5" />
            Lihat di Google Maps
          </a>
        ) : null}

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-xs">Root Cause</Label>
            <RadioGroup value={rootCause} onValueChange={(value) => setRootCause(value as RootCause)}>
              {ROOT_CAUSES.map((cause) => (
                <div key={cause.value} className="flex items-center gap-2">
                  <RadioGroupItem value={cause.value} id={cause.value} />
                  <Label htmlFor={cause.value} className="text-xs font-normal">
                    {cause.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="visit-notes" className="text-xs">
              Catatan
            </Label>
            <Textarea
              id="visit-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Catatan tambahan dari kunjungan"
              className="min-h-[80px] text-xs"
            />
          </div>

          {error ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} disabled={submitting}>
            Batal
          </Button>
          <Button size="sm" onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Menyimpan..." : "Simpan Kunjungan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
