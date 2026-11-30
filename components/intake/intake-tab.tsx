"use client"

import { useState } from "react"
import { CheckIcon, CopyIcon, ExternalLinkIcon, LockIcon } from "lucide-react"

import { IntakeForm } from "@/components/intake/intake-form"
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle, FrameDescription } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"

export function IntakeTab() {
  const { selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const activeBranch = branches.find((b) => b.id === selectedBranchId) || branches[0]
  const targetBranchId = activeBranch?.id ?? "14143"

  const [submittedId, setSubmittedId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [showInternalForm, setShowInternalForm] = useState(true)

  function getSubmitUrl() {
    return typeof window !== "undefined"
      ? `${window.location.origin}/submit?branch=${targetBranchId}`
      : `/submit?branch=${targetBranchId}`
  }

  function copyLink() {
    const url = getSubmitUrl()
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  function openForm() {
    window.open(getSubmitUrl(), "_blank")
  }

  return (
    <div className="flex flex-col gap-4">
      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <FrameTitle>Field sales form (Link Lapangan)</FrameTitle>
              <FrameDescription>
                Sales submit dari smartphone tanpa login. Cabang otomatis terkunci sesuai cabang aktif di dashboard.
              </FrameDescription>
            </div>
            {activeBranch ? (
              <Badge variant="outline" className="flex items-center gap-1.5 px-2.5 py-1 text-xs border-primary/30 bg-primary/10 text-primary font-medium">
                <LockIcon className="size-3" />
                <span>Terkunci ke: {activeBranch.code} - {activeBranch.name} ({activeBranch.class})</span>
              </Badge>
            ) : null}
          </div>
        </FrameHeader>
        <FramePanel className="flex flex-wrap gap-2">
          <Button type="button" onClick={openForm}>
            <ExternalLinkIcon data-icon="inline-start" />
            Buka Form Lapangan Cabang Ini
          </Button>
          <Button type="button" variant="outline" onClick={copyLink}>
            {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
            {copied ? "Link Tersalin!" : "Salin Link untuk Tim Sales"}
          </Button>
        </FramePanel>
      </Frame>

      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <FrameTitle>Input Langsung di Cabang</FrameTitle>
              <FrameDescription>Digunakan saat staf atau admin cabang memasukkan perolehan langsung di komputer meja.</FrameDescription>
            </div>
            {activeBranch ? (
              <Badge variant="outline" className="flex items-center gap-1.5 text-xs">
                <LockIcon className="size-3 text-muted-foreground" />
                <span>{activeBranch.code} - {activeBranch.name}</span>
              </Badge>
            ) : null}
          </div>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-4">
          <div>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowInternalForm(!showInternalForm)}>
              {showInternalForm ? "Sembunyikan form" : "Buka form cabang"}
            </Button>
          </div>
          {showInternalForm ? (
            <>
              {submittedId ? (
                <Alert variant="success">
                  <AlertTitle>Pengajuan Tersimpan</AlertTitle>
                  <AlertDescription>{submittedId} berhasil masuk ke antrean approval cabang ini.</AlertDescription>
                </Alert>
              ) : null}
              <IntakeForm onSubmitted={setSubmittedId} />
            </>
          ) : null}
        </FramePanel>
      </Frame>
    </div>
  )
}
