"use client"

import { useMemo, useState } from "react"
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { StaffMember } from "@/src/types/entities"

export function PicSearchPicker({
  staff,
  value,
  onChange,
}: {
  staff: StaffMember[]
  value: string
  onChange: (nip: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selected = staff.find((member) => member.nip === value)

  const matches = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id-ID")
    if (!term) return staff
    return staff.filter(
      (member) =>
        member.name.toLocaleLowerCase("id-ID").includes(term) ||
        member.nip.includes(term),
    )
  }, [query, staff])

  function select(nip: string) {
    onChange(nip)
    setOpen(false)
    setQuery("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          className="flex h-8 w-44 items-center justify-between gap-2 rounded-md border border-input bg-background px-2.5 text-xs hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <span className="truncate text-left font-medium">{selected?.name ?? "Semua PIC"}</span>
          <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-64 p-2">
        <div className="relative mb-2">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari nama atau NIP PIC..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-8 w-full rounded-md border border-input bg-background py-1 pr-8 pl-8 text-xs placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            autoFocus
          />
          {query ? (
            <button type="button" aria-label="Hapus pencarian" onClick={() => setQuery("")} className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <XIcon className="size-3.5" />
            </button>
          ) : null}
        </div>
        <div className="max-h-64 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => select("ALL")}
            className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs ${
              value === "ALL" ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted/50"
            }`}
          >
            <span>Semua PIC</span>
            {value === "ALL" ? <CheckIcon className="size-3.5" /> : null}
          </button>
          {matches.map((member) => {
            const isSelected = member.nip === value
            return (
              <button
                key={member.nip}
                type="button"
                onClick={() => select(member.nip)}
                className={`mt-0.5 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs ${
                  isSelected ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted/50"
                }`}
              >
                <span className="min-w-0 truncate">{member.name}</span>
                {isSelected ? <CheckIcon className="size-3.5 shrink-0" /> : null}
              </button>
            )
          })}
          {matches.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">Tidak ada PIC yang cocok.</p>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
