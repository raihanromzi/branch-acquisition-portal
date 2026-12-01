"use client"

import { useState } from "react"
import { CheckIcon, ImageIcon, PlusIcon, Trash2Icon } from "lucide-react"

import { STATUS_BADGE_VARIANT } from "@/components/pipeline/status"
import { VisitFormDialog } from "@/components/pipeline/visit-form-dialog"
import { PipelineFormDialog } from "@/components/pipeline/pipeline-form-dialog"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  addTaskRequest,
  deletePipelineRequest,
  setTaskDoneRequest,
  updatePipelineRequest,
} from "@/src/data/pipeline-client"
import { formatRupiah } from "@/src/domain/currency"
import {
  PIPELINE_SOURCE_LABEL,
  PIPELINE_STATUS_LABEL,
  TERMINAL_PIPELINE_STATUSES,
  canEditPipeline,
  validateTaskTitle,
} from "@/src/domain/pipeline"
import { PIPELINE_STATUSES, type BranchPipeline, type PipelineStatus } from "@/src/types/entities"

interface PipelineDetailProps {
  pipeline: BranchPipeline
  actorNip: string
  branchName: string
  staffNames: Record<string, string>
  onChanged: () => void
  onDeleted: () => void
}

function payloadFrom(pipeline: BranchPipeline, actorNip: string, overrides: Partial<Record<string, unknown>> = {}) {
  return {
    actorNip,
    customerName: pipeline.customerName,
    source: pipeline.source,
    status: pipeline.status,
    potentialValue: pipeline.potentialValue ?? "",
    accountNumber: pipeline.accountNumber ?? "",
    reasonNotInterested: pipeline.reasonNotInterested ?? "",
    nextVisitDate: pipeline.nextVisitDate ?? "",
    ...overrides,
  }
}

export function PipelineDetail({ pipeline, actorNip, branchName, staffNames, onChanged, onDeleted }: PipelineDetailProps) {
  const [editOpen, setEditOpen] = useState(false)
  const [visitOpen, setVisitOpen] = useState(false)
  const [declineDraft, setDeclineDraft] = useState<string | null>(null)
  const [newTask, setNewTask] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const canEdit = canEditPipeline(pipeline, actorNip)
  const isClosed = TERMINAL_PIPELINE_STATUSES.includes(pipeline.status)

  async function changeStatus(status: PipelineStatus, reason?: string) {
    setBusy(true)
    setError(null)
    const result = await updatePipelineRequest(
      pipeline.id,
      payloadFrom(pipeline, actorNip, { status, reasonNotInterested: reason ?? "" }),
    )
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setDeclineDraft(null)
    onChanged()
  }

  function pickStatus(status: PipelineStatus) {
    if (status === pipeline.status) return
    if (status === "DECLINED") return setDeclineDraft(pipeline.reasonNotInterested ?? "")
    void changeStatus(status)
  }

  async function addTask() {
    const title = validateTaskTitle(newTask)
    if (!title.success) return setError(Object.values(title.fieldErrors)[0] ?? "Judul tugas tidak valid.")
    setBusy(true)
    const result = await addTaskRequest(pipeline.id, actorNip, title.data)
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setNewTask("")
    onChanged()
  }

  async function toggleTask(taskId: string, done: boolean) {
    const result = await setTaskDoneRequest(pipeline.id, actorNip, taskId, done)
    if (!result.ok) return setError(result.error)
    onChanged()
  }

  async function remove() {
    const result = await deletePipelineRequest(pipeline.id, actorNip)
    if (!result.ok) return setError(result.error)
    onDeleted()
  }

  const doneTasks = pipeline.tasks.filter((task) => task.done).length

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
            <Badge variant="info-light">{PIPELINE_SOURCE_LABEL[pipeline.source]}</Badge>
            <span className="text-xs text-muted-foreground">
              {branchName} · dibuat oleh {pipeline.creatorName}
            </span>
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
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="ghost" size="sm" aria-label="Hapus pipeline">
                  <Trash2Icon className="size-4" />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Hapus pipeline ini?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Semua log kunjungan dan tugas untuk {pipeline.customerName} ikut terhapus dan tidak bisa dikembalikan.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction onClick={remove}>Hapus</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Hanya pembuat pipeline yang dapat mengubah data ini.</p>
        )}
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <Frame>
        <FrameHeader>
          <FrameTitle>Tahap pipeline</FrameTitle>
          <p className="text-xs text-muted-foreground">
            {isClosed ? "Pipeline ditutup. Pilih status lain untuk membukanya kembali." : "Pilih status untuk memperbarui progres."}
          </p>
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
                      {active ? <CheckIcon className="size-3.5 text-primary" /> : null}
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
                <Button
                  type="button"
                  size="sm"
                  disabled={!declineDraft.trim() || busy}
                  onClick={() => changeStatus("DECLINED", declineDraft.trim())}
                >
                  Tetapkan Decline
                </Button>
              </div>
            </div>
          ) : null}
        </FramePanel>
      </Frame>

      <div className="grid gap-4 md:grid-cols-2">
        <Frame>
          <FrameHeader>
            <FrameTitle>Data nasabah</FrameTitle>
          </FrameHeader>
          <FramePanel className="grid grid-cols-2 gap-3 text-xs">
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
              <p className="font-medium">
                {pipeline.nextVisitDate ?? "Belum dijadwalkan"}
                {pipeline.nextVisitDate ? (pipeline.visitClosed ? " · selesai" : " · belum ditutup") : ""}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Alasan tidak berminat</p>
              <p className="font-medium">{pipeline.reasonNotInterested ?? "—"}</p>
            </div>
          </FramePanel>
        </Frame>

        <Frame>
          <FrameHeader>
            <FrameTitle>Tugas</FrameTitle>
            <p className="text-xs text-muted-foreground tabular-nums">
              {doneTasks}/{pipeline.tasks.length} selesai
            </p>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-2">
            {pipeline.tasks.length === 0 ? <p className="text-xs text-muted-foreground">Belum ada tugas.</p> : null}
            {pipeline.tasks.map((task) => (
              <label key={task.id} className="flex items-center gap-2 text-xs">
                <Checkbox
                  checked={task.done}
                  disabled={!canEdit}
                  onCheckedChange={(checked) => toggleTask(task.id, checked === true)}
                />
                <span className={task.done ? "text-muted-foreground line-through" : ""}>{task.title}</span>
              </label>
            ))}
            {canEdit ? (
              <form
                className="mt-2 flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  void addTask()
                }}
              >
                <Input value={newTask} onChange={(event) => setNewTask(event.target.value)} placeholder="Tambah tugas..." className="h-8 text-xs" />
                <Button type="submit" size="sm" variant="outline" disabled={busy}>
                  Tambah
                </Button>
              </form>
            ) : null}
          </FramePanel>
        </Frame>
      </div>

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
                <p className="text-sm font-medium">{visit.followUpResult}</p>
                {visit.note ? <p className="text-xs text-muted-foreground">{visit.note}</p> : null}
                <p className="text-xs text-muted-foreground">
                  {visit.visitDate} · {staffNames[visit.visitorNip] ?? visit.visitorNip}
                </p>
              </div>
              {visit.photoUrl ? (
                <a href={visit.photoUrl} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1.5 text-xs text-primary underline-offset-4 hover:underline">
                  <ImageIcon className="size-3.5" />
                  Lihat bukti foto
                </a>
              ) : null}
            </div>
          ))}
        </FramePanel>
      </Frame>

      <PipelineFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        branchId={pipeline.branchId}
        actorNip={actorNip}
        initial={pipeline}
        onSaved={() => onChanged()}
      />
      <VisitFormDialog
        open={visitOpen}
        onOpenChange={setVisitOpen}
        pipelineId={pipeline.id}
        actorNip={actorNip}
        onSaved={() => onChanged()}
      />
    </div>
  )
}
