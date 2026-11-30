"use client"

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
}: {
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  const { branches } = getCatalog()
  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")
  const activeBranch = branches.find((b) => b.id === value)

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
      {activeBranch ? (
        <p className="text-xs text-muted-foreground">
          🏢 Cabang otomatis terisi: <span className="font-semibold text-foreground">{activeBranch.code} - {activeBranch.name} ({activeBranch.class})</span>
        </p>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
