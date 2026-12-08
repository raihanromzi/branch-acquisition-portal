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
import { importPipelinesRequest, type ImportSummary } from "@/src/data/pipeline-client"
import type { PipelinePeriod } from "@/src/types/entities"

interface PipelineImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  actorNip: string
  onImported: () => void
}

interface Conflict {
  period: PipelinePeriod
  existing: { pipelines: number; visits: number }
}

const REIMPORT_WARNING =
  "Impor ulang periode yang sama akan menghapus semua pipeline dan log kunjungan periode itu. Pastikan cabang sudah menyimpan datanya."

/** Imports the HQ workbook. A period that already has visit logs needs a second confirmation. */
export function PipelineImportDialog({ open, onOpenChange, actorNip, onImported }: PipelineImportDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [conflict, setConflict] = useState<Conflict | null>(null)
  const [summary, setSummary] = useState<ImportSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function reset() {
    setFile(null)
    setConflict(null)
    setSummary(null)
    setError(null)
  }

  function close(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  async function submit(confirm: boolean) {
    if (!file) return
    setBusy(true)
    setError(null)
    const result = await importPipelinesRequest(actorNip, file, confirm)
    setBusy(false)
    if (result.ok) {
      setConflict(null)
      setSummary(result)
      onImported()
      return
    }
    if (result.requiresConfirmation && result.period && result.existing) {
      setConflict({ period: result.period, existing: result.existing })
      return
    }
    setError(result.error)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void submit(false)
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Impor pipeline dari HQ</DialogTitle>
          <DialogDescription>Unggah berkas Excel periode dari HQ. Setiap baris menjadi satu pipeline.</DialogDescription>
        </DialogHeader>

        {summary ? (
          <div className="flex flex-col gap-3 text-sm">
            <p>
              {summary.imported.toLocaleString("id-ID")} pipeline diimpor untuk periode {summary.period.startDate} s.d.{" "}
              {summary.period.endDate}.
            </p>
            <p className="text-xs text-muted-foreground">
              Sheet terbaca: {summary.importedSheets.map((sheet) => `${sheet.name} (${sheet.count})`).join(", ") || "tidak ada"}.
            </p>
            {summary.skippedCount > 0 ? (
              <p className="text-xs text-muted-foreground">
                {summary.skippedCount.toLocaleString("id-ID")} baris dilewati. Contoh: {summary.skipped[0]?.sheet} baris{" "}
                {summary.skipped[0]?.row} ({summary.skipped[0]?.reason}).
              </p>
            ) : null}
            {summary.warnings.length > 0 ? <p className="text-xs text-muted-foreground">{summary.warnings[0]}</p> : null}
            <DialogFooter>
              <Button type="button" onClick={() => close(false)}>
                Tutup
              </Button>
            </DialogFooter>
          </div>
        ) : conflict ? (
          <div className="flex flex-col gap-3 text-sm">
            <p className="rounded-lg border border-destructive/40 p-3 text-destructive">
              Periode {conflict.period.startDate} s.d. {conflict.period.endDate} sudah ada: {conflict.existing.pipelines} pipeline dan{" "}
              {conflict.existing.visits} log kunjungan akan dihapus.
            </p>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConflict(null)} disabled={busy}>
                Batal
              </Button>
              <Button type="button" variant="destructive" onClick={() => submit(true)} disabled={busy}>
                {busy ? <Spinner data-icon="inline-start" /> : null}
                {busy ? "Mengimpor..." : "Ya, ganti periode ini"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="import-file">Berkas Excel dari HQ (.xlsx)</Label>
              <Input
                id="import-file"
                type="file"
                accept=".xlsx"
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setError(null)
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{REIMPORT_WARNING}</p>
            {error ? <p className="text-xs text-destructive">{error}</p> : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => close(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={!file || busy}>
                {busy ? <Spinner data-icon="inline-start" /> : null}
                {busy ? "Mengimpor..." : "Impor"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
