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
import { updatePipelineRequest } from "@/src/data/pipeline-client"
import type { BranchPipeline } from "@/src/types/entities"

interface PipelineEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  pipeline: BranchPipeline
  actorNip: string
  onSaved: () => void
}

/** Edits the branch-maintained fields: account number, potential value, and next visit date. */
export function PipelineEditDialog({ open, onOpenChange, pipeline, actorNip, onSaved }: PipelineEditDialogProps) {
  const [potentialValue, setPotentialValue] = useState(pipeline.potentialValue?.toString() ?? "")
  const [accountNumber, setAccountNumber] = useState(pipeline.accountNumber ?? "")
  const [nextVisitDate, setNextVisitDate] = useState(pipeline.nextVisitDate ?? "")
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    const result = await updatePipelineRequest(pipeline.id, {
      actorNip,
      status: pipeline.status,
      reasonNotInterested: pipeline.reasonNotInterested ?? "",
      potentialValue,
      accountNumber,
      nextVisitDate,
    })
    setSaving(false)
    if (!result.ok) {
      setErrors({ ...(result.fieldErrors ?? {}), form: result.error })
      return
    }
    onSaved()
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ubah data nasabah</DialogTitle>
          <DialogDescription>{pipeline.customerName}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-account">Nomor rekening (jika deal)</Label>
            <Input id="edit-account" inputMode="numeric" value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} />
            {errors.accountNumber ? <p className="text-xs text-destructive">{errors.accountNumber}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-potential">Nilai potensi (Rp)</Label>
            <Input id="edit-potential" inputMode="numeric" value={potentialValue} onChange={(event) => setPotentialValue(event.target.value)} />
            {errors.potentialValue ? <p className="text-xs text-destructive">{errors.potentialValue}</p> : null}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="edit-next-visit">Kunjungan berikutnya (opsional)</Label>
            <Input id="edit-next-visit" type="date" value={nextVisitDate} onChange={(event) => setNextVisitDate(event.target.value)} />
            {errors.nextVisitDate ? <p className="text-xs text-destructive">{errors.nextVisitDate}</p> : null}
          </div>
          {errors.form ? <p className="text-xs text-destructive">{errors.form}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? <Spinner data-icon="inline-start" /> : null}
              {saving ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
