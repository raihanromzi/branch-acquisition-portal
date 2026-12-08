"use client"

import { useState } from "react"
import { CheckIcon, ImageIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { STATUS_BADGE_VARIANT } from "@/components/pipeline/status"
import { PipelineEditDialog } from "@/components/pipeline/pipeline-edit-dialog"
import { VisitFormDialog } from "@/components/pipeline/visit-form-dialog"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { deleteVisitRequest, updatePipelineRequest } from "@/src/data/pipeline-client"
import { formatRupiah } from "@/src/domain/currency"
import { PIPELINE_STATUS_LABEL } from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type BranchPipeline, type PipelineStatus } from "@/src/types/entities"

interface PipelineDetailProps {
  pipeline: BranchPipeline
  actorNip: string
  canEdit: boolean
  branchName: string
  staffNames: Record<string, string>
  onChanged: () => void
}

export function PipelineDetail({ pipeline, actorNip, canEdit, branchName, staffNames, onChanged }: PipelineDetailProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [visitOpen, setVisitOpen] = useState(false)
  const [declineDraft, setDeclineDraft] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [pendingStatus, setPendingStatus] = useState<PipelineStatus | null>(null)
  const [visitToDelete, setVisitToDelete] = useState<string | null>(null)

  async function changeStatus(status: PipelineStatus, reason?: string) {
    setBusy(true)
    setPendingStatus(status)
    setError(null)
    const result = await updatePipelineRequest(pipeline.id, {
      actorNip,
      status,
      reasonNotInterested: reason ?? "",
      potentialValue: pipeline.potentialValue ?? "",
      accountNumber: pipeline.accountNumber ?? "",
      nextVisitDate: pipeline.nextVisitDate ?? "",
    })
    setBusy(false)
    setPendingStatus(null)
    if (!result.ok) return setError(result.error)
    setDeclineDraft(null)
    onChanged()
  }

  async function removeVisit(visitId: string) {
    setBusy(true)
    setError(null)
    const result = await deleteVisitRequest(pipeline.id, visitId, actorNip)
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setVisitToDelete(null)
    onChanged()
  }

  function pickStatus(status: PipelineStatus) {
    if (status === pipeline.status) return
    if (status === "DECLINED") return setDeclineDraft(pipeline.reasonNotInterested ?? "")
    void changeStatus(status)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-semibold tracking-tight">{pipeline.customerName}</h2>
            <span className="text-xs text-muted-foreground">{pipeline.id}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={STATUS_BADGE_VARIANT[pipeline.status]}>{PIPELINE_STATUS_LABEL[pipeline.status]}</Badge>
            {pipeline.category ? <Badge variant="info-light">{pipeline.category}</Badge> : null}
            <span className="text-xs text-muted-foreground">{branchName}</span>
          </div>
        </div>

        {canEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              Ubah data
            </Button>
            <Button type="button" size="sm" onClick={() => setVisitOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Catat kunjungan
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Hanya staf cabang pemilik pipeline yang dapat mengubah data ini.</p>
        )}
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <Frame>
        <FrameHeader>
          <FrameTitle>Cycle</FrameTitle>
          <p className="text-xs text-muted-foreground">Pilih cycle terbaru. Cycle juga tercatat di setiap kunjungan.</p>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-4">
          <ol className="grid gap-2 sm:grid-cols-4">
            {PIPELINE_STATUSES.map((status) => {
              const active = status === pipeline.status
              return (
                <li key={status}>
                  <button
                    type="button"
                    disabled={!canEdit || busy}
                    aria-pressed={active}
                    onClick={() => pickStatus(status)}
                    className={`flex w-full flex-col gap-1 rounded-lg border p-3 text-left text-xs transition-colors disabled:cursor-default ${
                      active ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"
                    }`}
                  >
                    <span className="flex items-center gap-1.5 font-medium">
                      {busy && pendingStatus === status ? (
                        <Spinner className="size-3.5 text-primary" />
                      ) : active ? (
                        <CheckIcon className="size-3.5 text-primary" />
                      ) : null}
                      {PIPELINE_STATUS_LABEL[status]}
                    </span>
                  </button>
                </li>
              )
            })}
          </ol>

          {declineDraft !== null ? (
            <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 p-3">
              <label htmlFor="decline-reason" className="text-xs font-medium">
                Alasan tidak berminat (wajib)
              </label>
              <Textarea id="decline-reason" rows={2} value={declineDraft} onChange={(event) => setDeclineDraft(event.target.value)} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setDeclineDraft(null)}>
                  Batal
                </Button>
                <Button type="button" size="sm" disabled={!declineDraft.trim() || busy} onClick={() => changeStatus("DECLINED", declineDraft.trim())}>
                  {busy && pendingStatus === "DECLINED" ? <Spinner data-icon="inline-start" /> : null}
                  Tetapkan Decline
                </Button>
              </div>
            </div>
          ) : null}
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>Data nasabah</FrameTitle>
        </FrameHeader>
        <FramePanel className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div>
            <p className="text-muted-foreground">Nomor rekening</p>
            <p className="font-medium tabular-nums">{pipeline.accountNumber ?? "Belum ada"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Nilai potensi</p>
            <p className="font-medium tabular-nums">{pipeline.potentialValue === null ? "Belum ada" : formatRupiah(pipeline.potentialValue)}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Kunjungan berikutnya</p>
            <p className="font-medium">{pipeline.nextVisitDate ?? "Belum dijadwalkan"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Alasan tidak berminat</p>
            <p className="font-medium">{pipeline.reasonNotInterested ?? "—"}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Periode</p>
            <p className="font-medium">
              {pipeline.period ? `${pipeline.period.startDate} s.d. ${pipeline.period.endDate}` : "Belum diimpor dari HQ"}
            </p>
          </div>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <FrameTitle>Log kunjungan</FrameTitle>
          <p className="text-xs text-muted-foreground">{pipeline.visits.length} kunjungan tercatat</p>
        </FrameHeader>
        <FramePanel className="flex flex-col divide-y">
          {pipeline.visits.length === 0 ? <p className="py-2 text-xs text-muted-foreground">Belum ada kunjungan.</p> : null}
          {pipeline.visits.map((visit) => (
            <div key={visit.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-4">
              <div className="flex min-w-0 flex-col gap-0.5">
                <p className="text-sm font-medium">{PIPELINE_STATUS_LABEL[visit.status]}</p>
                <p className="text-xs text-muted-foreground">
                  {visit.visitDate} · {staffNames[visit.visitorNip] ?? visit.visitorNip}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {visit.photoUrl ? (
                  <a href={visit.photoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs text-primary underline-offset-4 hover:underline">
                    <ImageIcon className="size-3.5" />
                    Lihat bukti foto
                  </a>
                ) : (
                  <span className="text-xs text-muted-foreground">Tanpa foto</span>
                )}
                {canEdit ? (
                  <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => setVisitToDelete(visit.id)} aria-label="Hapus kunjungan">
                    {busy && visitToDelete === visit.id ? <Spinner /> : <Trash2Icon className="size-3.5" />}
                    Hapus
                  </Button>
                ) : null}
              </div>
            </div>
          ))}
        </FramePanel>
      </Frame>

      <AlertDialog open={visitToDelete !== null} onOpenChange={(open) => !open && !busy && setVisitToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kunjungan ini?</AlertDialogTitle>
            <AlertDialogDescription>
              Kunjungan dan foto buktinya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Batal</AlertDialogCancel>
            <Button type="button" variant="destructive" disabled={busy} onClick={() => visitToDelete && removeVisit(visitToDelete)}>
              {busy ? <Spinner data-icon="inline-start" /> : null}
              Hapus
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {canEdit ? (
        <>
          <PipelineEditDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            pipeline={pipeline}
            actorNip={actorNip}
            onSaved={() => onChanged()}
          />
          <VisitFormDialog
            open={visitOpen}
            onOpenChange={setVisitOpen}
            pipeline={pipeline}
            actorNip={actorNip}
            onSaved={() => onChanged()}
          />
        </>
      ) : null}
    </div>
  )
}
