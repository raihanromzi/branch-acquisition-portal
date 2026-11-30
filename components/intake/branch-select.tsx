"use client"

import { LockIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Label } from "@/components/ui/label"
import { getCatalog } from "@/src/data/store"

export function BranchSelect({
  value,
  error,
}: {
  value: string
  onChange?: (value: string) => void
  error?: string
  isLocked?: boolean
}) {
  const { branches } = getCatalog()
  const activeBranch = branches.find((b) => b.id === value) || branches[0]

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="branchId" className="flex items-center gap-1.5 text-sm font-semibold">
        <span>Kode Cabang Tujuan</span>
        <span className="text-destructive">*</span>
      </Label>
      <div className="flex h-10 items-center justify-between rounded-lg border border-input bg-muted/60 px-3.5 text-xs font-medium shadow-xs">
        <div className="flex items-center gap-2 truncate">
          <LockIcon className="size-4 text-primary shrink-0" />
          <span className="font-semibold text-foreground truncate text-xs sm:text-sm">
            {activeBranch ? `${activeBranch.code} - ${activeBranch.name} (${activeBranch.class})` : "Cabang Belum Ditentukan"}
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] h-5 px-2 border-primary/30 bg-primary/10 text-primary font-semibold shrink-0">
          🔒 Terkunci
        </Badge>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Cabang tujuan terkunci otomatis sejak awal sesuai pilihan cabang aktif di dashboard.
      </p>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
