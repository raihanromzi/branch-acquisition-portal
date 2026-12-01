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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { createPipelineRequest, updatePipelineRequest } from "@/src/data/pipeline-client"
import { PIPELINE_SOURCE_LABEL, PIPELINE_STATUS_LABEL } from "@/src/domain/pipeline"
import { PIPELINE_SOURCES, PIPELINE_STATUSES, type BranchPipeline, type PipelineSource, type PipelineStatus } from "@/src/types/entities"

interface PipelineFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  branchId: string
  actorNip: string
  initial?: BranchPipeline
  onSaved: (id: string) => void
}

type FieldErrors = Record<string, string>

export function PipelineFormDialog({ open, onOpenChange, branchId, actorNip, initial, onSaved }: PipelineFormDialogProps) {
  const [customerName, setCustomerName] = useState(initial?.customerName ?? "")
  const [source, setSource] = useState<PipelineSource>(initial?.source ?? "REFERRAL")
  const [status, setStatus] = useState<PipelineStatus>(initial?.status ?? "VISIT_CALL")
  const [potentialValue, setPotentialValue] = useState(initial?.potentialValue?.toString() ?? "")
  const [accountNumber, setAccountNumber] = useState(initial?.accountNumber ?? "")
  const [reason, setReason] = useState(initial?.reasonNotInterested ?? "")
  const [nextVisitDate, setNextVisitDate] = useState(initial?.nextVisitDate ?? "")
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    const payload = {
      actorNip,
      branchId,
      customerName,
      source,
      status,
      potentialValue: potentialValue === "" ? null : Number(potentialValue),
      accountNumber: accountNumber.trim() || null,
      reasonNotInterested: reason.trim() || null,
      nextVisitDate: nextVisitDate || null,
    }
    const result = initial
      ? await updatePipelineRequest(initial.id, payload)
      : await createPipelineRequest(payload)
    setSaving(false)
    if (!result.ok) {
      setErrors(result.fieldErrors ?? {})
      setFormError(result.error)
      return
    }
    onSaved(initial ? initial.id : (result as { id: string }).id)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Ubah data pipeline" : "Pipeline baru"}</DialogTitle>
          <DialogDescription>Satu pipeline mewakili satu nasabah yang sedang diakuisisi cabang.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pipeline-customer">Nama nasabah</Label>
            <Input id="pipeline-customer" value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
            {errors.customerName ? <p className="text-xs text-destructive">{errors.customerName}</p> : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Sumber pipeline</Label>
              <Select value={source} onValueChange={(value) => setSource(value as PipelineSource)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PIPELINE_SOURCES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {PIPELINE_SOURCE_LABEL[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Status</Label>
              <Select value={status} onValueChange={(value) => setStatus(value as PipelineStatus)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PIPELINE_STATUSES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {PIPELINE_STATUS_LABEL[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pipeline-value">Nilai potensi (Rp)</Label>
              <Input
                id="pipeline-value"
                inputMode="numeric"
                placeholder="Opsional"
                value={potentialValue}
                onChange={(event) => setPotentialValue(event.target.value.replace(/\D/g, ""))}
              />
              {errors.potentialValue ? <p className="text-xs text-destructive">{errors.potentialValue}</p> : null}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pipeline-account">Nomor rekening</Label>
              <Input
                id="pipeline-account"
                inputMode="numeric"
                placeholder="Opsional, angka saja"
                value={accountNumber}
                onChange={(event) => setAccountNumber(event.target.value.replace(/\D/g, ""))}
              />
              {errors.accountNumber ? <p className="text-xs text-destructive">{errors.accountNumber}</p> : null}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pipeline-next-visit">Kunjungan berikutnya</Label>
            <Input id="pipeline-next-visit" type="date" value={nextVisitDate} onChange={(event) => setNextVisitDate(event.target.value)} />
            {errors.nextVisitDate ? <p className="text-xs text-destructive">{errors.nextVisitDate}</p> : null}
          </div>

          {status === "DECLINED" ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pipeline-reason">Alasan tidak berminat</Label>
              <Textarea id="pipeline-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
              {errors.reasonNotInterested ? <p className="text-xs text-destructive">{errors.reasonNotInterested}</p> : null}
            </div>
          ) : null}

          {formError && Object.keys(errors).length === 0 ? <p className="text-xs text-destructive">{formError}</p> : null}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
