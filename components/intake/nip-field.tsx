"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getCatalog, lookupStaff } from "@/src/data/store"

export function NipField({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (value: string) => void
  error?: string
}) {
  const member = lookupStaff(value)
  const branch = getCatalog().branches.find((item) => item.id === member?.branchId)
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="nip">NIP Sales Officer</Label>
      <Input
        id="nip"
        inputMode="numeric"
        placeholder="18 digit NIP pegawai (cth: 198503152010121001)"
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, 18))}
      />
      {member ? (
        <div className="rounded-md bg-muted/60 p-2 text-xs text-muted-foreground flex flex-col gap-0.5 border border-border/50">
          <p className="font-semibold text-foreground">
            👤 {member.name} ({member.role.replace(/_/g, " ")})
          </p>
          <p>
            🏢 Cabang Asal Pegawai: <span className="font-medium text-foreground">{branch?.code} - {branch?.name} ({branch?.class})</span>
          </p>
        </div>
      ) : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}
