"use client"

import { useState, type FormEvent } from "react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { addVisitRequest } from "@/src/data/pipeline-client"
import { PIPELINE_STATUS_LABEL, VISIT_PHOTO_TYPES, toIsoDay } from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type BranchPipeline, type PipelineStatus } from "@/src/types/entities"

interface VisitFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pipeline: BranchPipeline
  actorNip: string
  onSaved: () => void
}

/** Records one visit: date, the cycle reached, a reason when declined, and the required photo. */
export function VisitFormDialog({ open, onOpenChange, pipeline, actorNip, onSaved }: VisitFormDialogProps) {
  const [visitDate, setVisitDate] = useState(toIsoDay(new Date()))
  const [status, setStatus] = useState<PipelineStatus>(pipeline.status)
  const [reason, setReason] = useState(pipeline.reasonNotInterested ?? "")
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
    form.set("status", status)
    form.set("reasonNotInterested", reason)
    if (photo) form.set("photo", photo)
    const result = await addVisitRequest(pipeline.id, form)
    setSaving(false)
    if (!result.ok) {
      setErrors({ ...(result.fieldErrors ?? {}), form: result.error })
      return
    }
    setPhoto(null)
    onSaved()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Catat kunjungan</DialogTitle>
          <DialogDescription>{pipeline.customerName}. Foto bukti kunjungan wajib diunggah.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-date">Tanggal kunjungan</Label>
            <Input id="visit-date" type="date" value={visitDate} onChange={(event) => setVisitDate(event.target.value)} />
            {errors.visitDate ? <p className="text-xs text-destructive">{errors.visitDate}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-status">Cycle</Label>
            <Select value={status} onValueChange={(value) => setStatus(value as PipelineStatus)}>
              <SelectTrigger id="visit-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PIPELINE_STATUSES.map((value) => (
                  <SelectItem key={value} value={value}>
                    {PIPELINE_STATUS_LABEL[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.status ? <p className="text-xs text-destructive">{errors.status}</p> : null}
          </div>
          {status === "DECLINED" ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="visit-reason">Alasan tidak berminat</Label>
              <Textarea id="visit-reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
              {errors.reasonNotInterested ? <p className="text-xs text-destructive">{errors.reasonNotInterested}</p> : null}
            </div>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="visit-photo">Foto bukti kunjungan</Label>
            <Input
              id="visit-photo"
              type="file"
              accept={VISIT_PHOTO_TYPES.join(",")}
              onChange={(event) => setPhoto(event.target.files?.[0] ?? null)}
            />
            {errors.photo ? <p className="text-xs text-destructive">{errors.photo}</p> : null}
          </div>
          {errors.form ? <p className="text-xs text-destructive">{errors.form}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving || !photo}>
              {saving ? <Spinner data-icon="inline-start" /> : null}
              {saving ? "Menyimpan..." : "Simpan kunjungan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
