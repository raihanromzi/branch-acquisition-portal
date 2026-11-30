"use client"

import { useState } from "react"
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  LockIcon,
  MessageCircleIcon,
  ShieldCheckIcon,
  SmartphoneIcon,
} from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { getCatalog } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"

export function IntakeTab() {
  const { selectedBranchId, submissions } = useStore()
  const { branches } = getCatalog()
  const activeBranch = branches.find((b) => b.id === selectedBranchId) || branches[0]
  const targetBranchId = activeBranch?.id ?? "14143"

  const [copied, setCopied] = useState(false)

  // Submissions for this specific branch
  const branchSubmissions = submissions.filter((s) => s.branchId === targetBranchId)
  const pendingCount = branchSubmissions.filter((s) => s.status === "WAITING_APPROVAL").length
  const acceptedCount = branchSubmissions.filter((s) => s.status === "ACCEPTED_GMM" || s.status === "COMPLETED").length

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

  function shareWhatsApp() {
    const url = getSubmitUrl()
    const text = encodeURIComponent(
      `*Portal Akuisisi Sales - Bank Mandiri Area Gentengkali*\nCabang: ${activeBranch.code} - ${activeBranch.name} (${activeBranch.class})\n\nSilakan input perolehan nasabah hari ini (Individu, Pebisnis, Payroll, Prioritas, Merchant) melalui form resmi berikut:\n${url}`,
    )
    window.open(`https://wa.me/?text=${text}`, "_blank")
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Main Hub: Field Sales Link */}
      <Frame>
        <FrameHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <FrameTitle>Link Formulir Akuisisi Lapangan (Field Sales Form)</FrameTitle>
              <FrameDescription>
                Seluruh penginputan data perolehan dilakukan secara mandiri oleh tim sales di luar dashboard. Form terkunci otomatis ke cabang ini.
              </FrameDescription>
            </div>
            {activeBranch ? (
              <Badge
                variant="outline"
                className="flex items-center gap-1.5 px-3 py-1 text-xs border-primary/30 bg-primary/10 text-primary font-semibold"
              >
                <LockIcon className="size-3 text-primary" />
                <span>Terkunci ke: {activeBranch.code} - {activeBranch.name} ({activeBranch.class})</span>
              </Badge>
            ) : null}
          </div>
        </FrameHeader>
        <FramePanel className="flex flex-col gap-5">
          {/* URL Box Display */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-input bg-muted/40 p-3 sm:px-4 sm:py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <SmartphoneIcon className="size-4 text-primary shrink-0" />
              <span className="font-mono text-xs text-foreground truncate select-all">
                {getSubmitUrl()}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button type="button" size="sm" variant="outline" onClick={copyLink}>
                {copied ? <CheckIcon className="size-3.5 text-emerald-600" /> : <CopyIcon className="size-3.5" />}
                <span>{copied ? "Link Tersalin!" : "Salin Link"}</span>
              </Button>
              <Button type="button" size="sm" onClick={openForm}>
                <ExternalLinkIcon className="size-3.5" />
                <span>Buka Form Lapangan</span>
              </Button>
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border/50">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <ShieldCheckIcon className="size-4 text-emerald-600 shrink-0" />
              <span>Validasi NIP 10 digit aktif & validasi Nomor Rekening 13 digit otomatis saat sales mengisi form.</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={shareWhatsApp}
              className="text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <MessageCircleIcon className="size-3.5 text-emerald-600" />
              <span>Bagikan ke Grup WhatsApp Sales</span>
            </Button>
          </div>
        </FramePanel>
      </Frame>

      {/* Workflow & Policy Guidance */}
      <div className="grid gap-4 md:grid-cols-3">
        <Frame>
          <FramePanel className="flex flex-col gap-2">
            <div className="flex items-center gap-2 font-semibold text-xs text-foreground">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">1</span>
              <span>Input di Luar Dashboard</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Sales officer membuka link dari smartphone atau tablet di lapangan tanpa perlu akun atau login dashboard operasional cabang.
            </p>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col gap-2">
            <div className="flex items-center gap-2 font-semibold text-xs text-foreground">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">2</span>
              <span>Cabang Terkunci Sejak Awal</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Kode cabang {activeBranch.code} terkunci otomatis. Sales tidak dapat memilih cabang lain, menjamin data tepat sasaran.
            </p>
          </FramePanel>
        </Frame>

        <Frame>
          <FramePanel className="flex flex-col gap-2">
            <div className="flex items-center gap-2 font-semibold text-xs text-foreground">
              <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">3</span>
              <span>Sinkronisasi Otomatis</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Data yang dikirim langsung masuk ke antrean Approval cabang ini untuk diverifikasi NIP & status GMM NBDS.
            </p>
          </FramePanel>
        </Frame>
      </div>

      {/* Current Branch Submission Overview */}
      <Frame>
        <FrameHeader>
          <FrameTitle>Status Pengajuan Masuk Cabang {activeBranch.name}</FrameTitle>
          <FrameDescription>
            Rekap pengajuan yang telah dikirim tim sales lapangan khusus untuk cabang ini.
          </FrameDescription>
        </FrameHeader>
        <FramePanel>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl bg-muted/40 p-4 border border-border/50">
              <p className="text-xs text-muted-foreground">Total Pengajuan Masuk</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{branchSubmissions.length}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Dari seluruh sales</p>
            </div>
            <div className="rounded-xl bg-amber-500/10 p-4 border border-amber-500/20">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-400">Menunggu Approval</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-amber-700 dark:text-amber-400">{pendingCount}</p>
              <p className="mt-0.5 text-[11px] text-amber-600/80 dark:text-amber-400/80">Perlu review supervisor</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-4 border border-emerald-500/20">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Diterima & Selesai</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-emerald-700 dark:text-emerald-400">{acceptedCount}</p>
              <p className="mt-0.5 text-[11px] text-emerald-600/80 dark:text-emerald-400/80">Eligible GMM & Closing</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-4 border border-border/50">
              <p className="text-xs text-muted-foreground">Kode Cabang Mandiri</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{activeBranch.code}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Kelas {activeBranch.class} · Area 141</p>
            </div>
          </div>
        </FramePanel>
      </Frame>
    </div>
  )
}
