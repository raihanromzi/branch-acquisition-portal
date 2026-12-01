"use client"

import { useMemo, useState } from "react"
import { Building2Icon, CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { Branch, BranchClass } from "@/src/types/entities"

const CLASS_GROUPS: { label: string; class: BranchClass }[] = [
  { label: "Total B1 (Kelas B.1 - 4 Cabang)", class: "B.1" },
  { label: "Total B2 (Kelas B.2 - 5 Cabang)", class: "B.2" },
  { label: "Total B3 (Kelas B.3 - 10 Cabang)", class: "B.3" },
  { label: "Total B4 (Kelas B.4 - 12 Cabang)", class: "B.4" },
]

export function BranchSearchPicker({
  branches,
  value,
  onChange,
}: {
  branches: Branch[]
  value: string
  onChange: (branchId: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const selected = branches.find((branch) => branch.id === value)
  const normalizedQuery = query.trim().toLocaleLowerCase("id-ID")

  const matches = useMemo(() => {
    if (!normalizedQuery) return branches
    return branches.filter(
      (branch) =>
        branch.code.toLocaleLowerCase("id-ID").includes(normalizedQuery) ||
        branch.name.toLocaleLowerCase("id-ID").includes(normalizedQuery) ||
        branch.class.toLocaleLowerCase("id-ID").includes(normalizedQuery),
    )
  }, [branches, normalizedQuery])

  function select(branchId: string) {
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
          className="flex h-8 w-56 items-center justify-between gap-2 rounded-md border border-input bg-background px-2.5 text-xs hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-ring"
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <Building2Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate text-left font-medium">
              {selected ? `${selected.code} - ${selected.name}` : "Semua Cabang (Area 141)"}
            </span>
          </span>
          <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="w-[360px] p-2">
        <div className="relative mb-2">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Cari kode atau nama cabang..."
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
        <div className="max-h-[320px] overflow-y-auto pr-1">
          {!normalizedQuery || "semua cabang".includes(normalizedQuery) || "area 141".includes(normalizedQuery) ? (
            <button
              type="button"
              onClick={() => select("ALL")}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs ${
                value === "ALL" ? "bg-primary/10 font-medium text-primary" : "hover:bg-muted/50"
              }`}
            >
              <span>Semua Cabang (Area 141)</span>
              {value === "ALL" ? <CheckIcon className="size-3.5" /> : null}
            </button>
          ) : null}
          {CLASS_GROUPS.map((group) => {
            const groupBranches = matches.filter((branch) => branch.class === group.class)
            if (groupBranches.length === 0) return null
            return (
              <div key={group.class} className="mt-2 first:mt-0">
                <p className="rounded-md bg-muted px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</p>
                {groupBranches.map((branch) => {
                  const isSelected = branch.id === value
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => select(branch.id)}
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
          {matches.length === 0 ? <p className="px-2 py-6 text-center text-xs text-muted-foreground">Cabang tidak ditemukan.</p> : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
