"use client"

import { useMemo, useState } from "react"
import { Building2Icon, CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { branches } from "@/src/data/seed/branches"
import type { Branch, BranchClass } from "@/src/types/entities"

const CLASS_GROUPS: { label: string; class: BranchClass }[] = [
  { label: "Total B1 (Kelas B.1 - 4 Cabang)", class: "B.1" },
  { label: "Total B2 (Kelas B.2 - 5 Cabang)", class: "B.2" },
  { label: "Total B3 (Kelas B.3 - 10 Cabang)", class: "B.3" },
  { label: "Total B4 (Kelas B.4 - 12 Cabang)", class: "B.4" },
]

export function MonitoringBranchPicker({ value, onChange }: { value: string; onChange: (branchId: string) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selectedBranch = branches.find((branch) => branch.id === value)

  const filteredBranches = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("id-ID")
    if (!term) return branches
    return branches.filter(
      (branch) =>
        branch.code.toLocaleLowerCase("id-ID").includes(term) ||
        branch.name.toLocaleLowerCase("id-ID").includes(term) ||
        branch.class.toLocaleLowerCase("id-ID").includes(term),
    )
  }, [query])

  function selectBranch(branchId: string) {
    onChange(branchId)
    setOpen(false)
    setQuery("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          className="flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-2.5 text-xs hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <Building2Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate text-left font-medium">
              {selectedBranch ? `${selectedBranch.code} - ${selectedBranch.name}` : "Pilih cabang"}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5">
            {selectedBranch ? <Badge variant="outline">{selectedBranch.class}</Badge> : null}
            <ChevronDownIcon className="size-3.5 text-muted-foreground" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[360px] p-2">
        <div className="relative mb-2">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari kode atau nama cabang..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background py-2 pr-8 pl-8 text-xs placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            autoFocus
          />
          {query ? (
            <button type="button" aria-label="Hapus pencarian" onClick={() => setQuery("")} className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <XIcon className="size-3.5" />
            </button>
          ) : null}
        </div>
        <div className="max-h-[320px] overflow-y-auto pr-1">
          {CLASS_GROUPS.map((group) => {
            const groupBranches = filteredBranches.filter((branch) => branch.class === group.class)
            if (groupBranches.length === 0) return null
            return (
              <div key={group.class} className="mb-2 last:mb-0">
                <p className="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</p>
                {groupBranches.map((branch: Branch) => {
                  const isSelected = branch.id === value
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => selectBranch(branch.id)}
                      className={`mt-0.5 flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs ${
                        isSelected ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted/50"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2 truncate">
                        <span className="font-mono text-muted-foreground">{branch.code}</span>
                        <span className="truncate">{branch.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <Badge variant="outline">{branch.class}</Badge>
                        {isSelected ? <CheckIcon className="size-3.5" /> : null}
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          })}
          {filteredBranches.length === 0 ? <p className="px-2 py-6 text-center text-xs text-muted-foreground">Cabang tidak ditemukan.</p> : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
