"use client"

import { useMemo, useState } from "react"
import {
  Building2Icon,
  CheckIcon,
  ChevronDownIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"

import { Badge } from "@/components/reui/badge"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { getCatalog, setSelectedBranch } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { Branch, BranchClass } from "@/src/types/entities"

const CLASS_GROUPS: { label: string; class: BranchClass }[] = [
  { label: "Total B1 (Kelas B.1 - 4 Cabang)", class: "B.1" },
  { label: "Total B2 (Kelas B.2 - 5 Cabang)", class: "B.2" },
  { label: "Total B3 (Kelas B.3 - 10 Cabang)", class: "B.3" },
  { label: "Total B4 (Kelas B.4 - 12 Cabang)", class: "B.4" },
]

export function BranchCombobox() {
  const { selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const currentBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId),
    [branches, selectedBranchId],
  )

  const isAll = !selectedBranchId || selectedBranchId === "ALL"

  // Filter branches based on search query
  const filteredBranches = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return branches
    return branches.filter(
      (b) =>
        b.code.toLowerCase().includes(term) ||
        b.name.toLowerCase().includes(term) ||
        b.class.toLowerCase().includes(term),
    )
  }, [branches, query])

  const matchAllOption =
    !query.trim() ||
    "semua cabang".includes(query.toLowerCase()) ||
    "area 141".includes(query.toLowerCase())

  function handleSelect(branchId: string) {
    setSelectedBranch(branchId)
    setOpen(false)
    setQuery("")
  }

  return (
    <div className="flex items-center justify-between gap-1.5 group-data-[collapsible=icon]:hidden">
      {/* Label "Cabang Aktif" sejajar dengan dropdown */}
      <div className="flex items-center gap-1 shrink-0 text-[11px] font-semibold text-sidebar-foreground/80">
        <Building2Icon className="size-3 text-primary shrink-0" />
        <span className="whitespace-nowrap">Cabang Aktif</span>
      </div>

      {/* Dropdown Combobox Trigger */}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-expanded={open}
            title={
              currentBranch
                ? `${currentBranch.code} - ${currentBranch.name} (${currentBranch.class})`
                : "Semua Cabang (Area 141)"
            }
            className="flex h-7.5 flex-1 min-w-0 items-center justify-between gap-1.5 rounded-lg border border-sidebar-border bg-sidebar-accent px-2 text-xs font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent/80 focus:outline-none focus:ring-1 focus:ring-sidebar-ring"
          >
            <span className="truncate text-[11px] font-semibold text-left">
              {currentBranch
                ? `${currentBranch.code} - ${currentBranch.name}`
                : "Semua Cabang"}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {currentBranch ? (
                <span className="rounded border border-sidebar-border/70 bg-sidebar-border/40 px-1 py-0 text-[9px] font-bold text-sidebar-foreground/90">
                  {currentBranch.class}
                </span>
              ) : (
                <span className="rounded border border-sidebar-border/70 bg-sidebar-border/40 px-1 py-0 text-[9px] font-bold text-sidebar-foreground/90">
                  Area
                </span>
              )}
              <ChevronDownIcon className="size-3 text-muted-foreground opacity-70 shrink-0" />
            </div>
          </button>
        </PopoverTrigger>

        {/* Searchable Dropdown Menu with Scroll and Search */}
        <PopoverContent
          align="start"
          sideOffset={6}
          className="w-[300px] p-2 bg-popover text-popover-foreground shadow-xl border border-border rounded-xl"
        >
          {/* Search Input with Clear Button */}
          <div className="relative mb-2">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Cari kode atau nama cabang..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8.5 w-full rounded-lg border border-input bg-muted/40 pr-8 pl-8 text-xs placeholder:text-muted-foreground focus:border-primary focus:bg-background focus:outline-none focus:ring-1 focus:ring-primary"
              autoFocus
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            ) : null}
          </div>

          {/* Result Count / Subtitle */}
          <div className="flex items-center justify-between px-1 pb-1.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase border-b border-border/50">
            <span>
              {query ? `${filteredBranches.length} Cabang Ditemukan` : "Area 141 Surabaya Gentengkali"}
            </span>
            <span>31 Cabang</span>
          </div>

          {/* Scrollable list */}
          <div className="mt-1.5 max-h-[260px] overflow-y-auto space-y-1 pr-1 scrollbar-thin">
            {/* Opsi Semua Cabang */}
            {matchAllOption ? (
              <button
                type="button"
                onClick={() => handleSelect("ALL")}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                  isAll
                    ? "bg-primary/10 text-primary font-semibold"
                    : "hover:bg-accent hover:text-accent-foreground text-foreground"
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span>🏢</span>
                  <div className="truncate">
                    <p className="truncate text-xs font-semibold">Semua Cabang (Area 141)</p>
                    <p className="text-[10px] text-muted-foreground">Konsolidasi 31 Cabang</p>
                  </div>
                </div>
                {isAll ? <CheckIcon className="size-3.5 text-primary shrink-0" /> : null}
              </button>
            ) : null}

            {/* Grouped branches by Class (B.1 to B.4) */}
            {CLASS_GROUPS.map((grp) => {
              const groupBranches = filteredBranches.filter((b) => b.class === grp.class)
              if (groupBranches.length === 0) return null

              return (
                <div key={grp.class} className="pt-1.5 first:pt-0">
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80 bg-muted/30 rounded-md mb-1">
                    {grp.label}
                  </div>
                  <div className="space-y-0.5">
                    {groupBranches.map((branch: Branch) => {
                      const isSelected = selectedBranchId === branch.id
                      return (
                        <button
                          key={branch.id}
                          type="button"
                          onClick={() => handleSelect(branch.id)}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                            isSelected
                              ? "bg-primary/10 text-primary font-semibold"
                              : "hover:bg-accent hover:text-accent-foreground text-foreground"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate min-w-0">
                            <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                              {branch.code}
                            </span>
                            <span className="truncate">{branch.name}</span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <Badge
                              variant="outline"
                              className="text-[9px] h-4 px-1 py-0 font-medium"
                            >
                              {branch.class}
                            </Badge>
                            {isSelected ? (
                              <CheckIcon className="size-3.5 text-primary" />
                            ) : null}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {/* Empty state when no branch matches */}
            {filteredBranches.length === 0 && !matchAllOption ? (
              <div className="py-6 text-center text-muted-foreground">
                <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <SearchIcon className="size-4" />
                </div>
                <p className="text-xs font-semibold text-foreground">Cabang Tidak Ditemukan</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Tidak ada cabang dengan kata kunci &quot;{query}&quot;.
                </p>
              </div>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
