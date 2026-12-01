"use client"

import { useMemo, useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { closeBatchRequest } from "@/src/data/pipeline-client"
import { selectBatchClosable, toIsoDay } from "@/src/domain/pipeline"
import type { BranchPipeline } from "@/src/types/entities"

interface BatchClosingPanelProps {
  pipelines: BranchPipeline[]
  branchId: string
  actorNip: string
  onDone: () => void
}

/** Lists today's scheduled visits in the branch and marks the selected ones as closed. */
export function BatchClosingPanel({ pipelines, branchId, actorNip, onDone }: BatchClosingPanelProps) {
  const today = useMemo(() => toIsoDay(new Date()), [])
  const due = useMemo(() => selectBatchClosable(pipelines, today), [pipelines, today])
  const [selected, setSelected] = useState<string[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  function toggle(id: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, id] : current.filter((item) => item !== id)))
  }

  async function closeSelected() {
    setBusy(true)
    setMessage(null)
    const result = await closeBatchRequest(branchId, actorNip, selected, today)
    setBusy(false)
    if (!result.ok) return setMessage(result.error)
    setSelected([])
    setMessage(`${result.closed} kunjungan ditutup.`)
    onDone()
  }

  if (due.length === 0) {
    return <p className="py-6 text-center text-xs text-muted-foreground">Tidak ada kunjungan terjadwal hari ini yang perlu ditutup.</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col divide-y">
        {due.map((pipeline) => (
          <label key={pipeline.id} className="flex items-center gap-3 py-2.5 text-xs">
            <Checkbox checked={selected.includes(pipeline.id)} onCheckedChange={(checked) => toggle(pipeline.id, checked === true)} />
            <span className="font-medium">{pipeline.customerName}</span>
            <span className="text-muted-foreground">{pipeline.creatorName}</span>
          </label>
        ))}
      </div>
      <div className="flex items-center justify-end gap-3">
        {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
        <Button type="button" size="sm" disabled={selected.length === 0 || busy} onClick={closeSelected}>
          Tandai kunjungan selesai ({selected.length})
        </Button>
      </div>
    </div>
  )
}
