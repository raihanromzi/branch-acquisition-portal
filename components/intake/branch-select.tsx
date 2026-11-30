"use client"

import { LockIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getCatalog } from "@/src/data/store"

export function BranchSelect({
  value,
  onChange,
  error,
  isLocked = true,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
  isLocked?: boolean
}) {
  const { branches } = getCatalog()
  const activeBranch = branches.find((b) => b.id === value)

  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")

  // When a branch is selected/defaulted, lock it so other branches cannot be selected
  if (value && activeBranch && isLocked) {
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor="branchId" className="flex items-center gap-1.5">
          <span>Kode Cabang Tujuan</span>
          <span className="text-destructive">*</span>
        </Label>
        <div className="flex h-9 items-center justify-between rounded-md border border-input bg-muted/60 px-3 text-xs shadow-xs">
          <div className="flex items-center gap-2 truncate">
            <LockIcon className="size-3.5 text-primary shrink-0" />
            <span className="font-semibold text-foreground truncate">
              {activeBranch.code} - {activeBranch.name} ({activeBranch.class})
            </span>
          </div>
          <Badge variant="outline" className="text-[10px] h-5 px-1.5 border-primary/20 bg-primary/10 text-primary shrink-0">
            🔒 Cabang Terkunci
          </Badge>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Cabang terisi otomatis dan terkunci sesuai cabang aktif di sidebar kiri.
        </p>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="branchId">
        Kode Cabang Tujuan <span className="text-destructive">*</span>
      </Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id="branchId" className="w-full" aria-invalid={Boolean(error)}>
          <SelectValue placeholder="Pilih Kode & Nama Cabang Tujuan..." />
        </SelectTrigger>
        <SelectContent className="max-h-[300px]">
          <SelectGroup>
            <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
              Total B1 (Kelas B.1 - 4 Cabang)
            </SelectLabel>
            {b1.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.code} - {b.name} ({b.class})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
              Total B2 (Kelas B.2 - 5 Cabang)
            </SelectLabel>
            {b2.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.code} - {b.name} ({b.class})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
              Total B3 (Kelas B.3 - 10 Cabang)
            </SelectLabel>
            {b3.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.code} - {b.name} ({b.class})
              </SelectItem>
            ))}
          </SelectGroup>
          <SelectGroup>
            <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
              Total B4 (Kelas B.4 - 12 Cabang)
            </SelectLabel>
            {b4.map((b) => (
              <SelectItem key={b.id} value={b.id}>
                {b.code} - {b.name} ({b.class})
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
