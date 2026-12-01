"use client"

import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { addVisitRequest } from "@/src/data/pipeline-client"
import { toIsoDay } from "@/src/domain/pipeline"

interface VisitFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pipelineId: string
  actorNip: string
  onSaved: () => void
}

export function VisitFormDialog({ open, onOpenChange, pipelineId, actorNip, onSaved }: VisitFormDialogProps) {
  const [visitDate, setVisitDate] = useState(toIsoDay(new Date()))
  const [followUpResult, setFollowUpResult] = useState("")
  const [note, setNote] = useState("")
  const [photo, setPhoto] = useState<File | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    const form = new FormData()
    form.set("actorNip", actorNip)
    form.set("visitDate", visitDate)
    form.set("followUpResult", followUpResult)
    form.set("note", note)
    if (photo) form.set("photo", photo)
    const result = await addVisitRequest(pipelineId, form)
    setSaving(false)
    if (!result.ok) {
      setErrors({ ...(result.fieldErrors ?? {}), form: result.error })
      return
    }
    setFollowUpResult("")
    setNote("")
    setPhoto(null)
    onSaved()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat kunjungan</DialogTitle>
          <DialogDescription>Catat hasil kunjungan, dan lampirkan foto bukti jika ada.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-date">Tanggal kunjungan</Label>
            <Input id="visit-date" type="date" value={visitDate} onChange={(event) => setVisitDate(event.target.value)} />
            {errors.visitDate ? <p className="text-xs text-destructive">{errors.visitDate}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-result">Hasil follow up</Label>
            <Input id="visit-result" value={followUpResult} onChange={(event) => setFollowUpResult(event.target.value)} />
            {errors.followUpResult ? <p className="text-xs text-destructive">{errors.followUpResult}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-note">Catatan</Label>
            <Textarea id="visit-note" rows={3} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-photo">Foto bukti kunjungan (opsional)</Label>
            <Input
              id="visit-photo"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
            />
            {errors.photo ? <p className="text-xs text-destructive">{errors.photo}</p> : null}
          </div>
          {errors.form ? <p className="text-xs text-destructive">{errors.form}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan kunjungan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
