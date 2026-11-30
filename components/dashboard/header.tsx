"use client"

import { useEffect, useState } from "react"
import { Building2Icon, CalendarDaysIcon, RotateCcwIcon } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { getCatalog, reset, setSelectedBranch } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"

export function Header({ breadcrumb }: { breadcrumb: string }) {
  const { selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const [today, setToday] = useState("")

  useEffect(() => {
    setToday(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }))
  }, [])

  const currentBranch = branches.find((b) => b.id === selectedBranchId)

  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")

  return (
    <header className="flex min-h-14 items-center justify-between gap-4 border-b border-border bg-background px-5 lg:px-7">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <SidebarTrigger className="-ms-1.5" aria-label="Toggle sidebar" />
        <span className="truncate text-muted-foreground">Bank Mandiri</span>
        <span aria-hidden="true" className="text-muted-foreground">
          /
        </span>
        <span className="truncate font-medium" aria-current="page">
          {breadcrumb}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {/* Branch Context Selector */}
        <div className="flex items-center gap-1.5">
          <Select
            value={selectedBranchId || "ALL"}
            onValueChange={(val) => setSelectedBranch(val)}
          >
            <SelectTrigger className="h-8 max-w-[260px] sm:max-w-[320px] gap-1.5 text-xs font-medium">
              <Building2Icon className="size-3.5 text-primary shrink-0" />
              <SelectValue placeholder="Pilih Cabang..." />
            </SelectTrigger>
            <SelectContent align="end" className="max-h-[360px]">
              <SelectItem value="ALL" className="font-semibold text-primary">
                🏢 Semua Cabang (Area 141 Surabaya Gentengkali)
              </SelectItem>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B1 (Kelas B.1 - 4 Cabang)
                </SelectLabel>
                {b1.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.code} - {b.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B2 (Kelas B.2 - 5 Cabang)
                </SelectLabel>
                {b2.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.code} - {b.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B3 (Kelas B.3 - 10 Cabang)
                </SelectLabel>
                {b3.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.code} - {b.name}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80">
                  Total B4 (Kelas B.4 - 12 Cabang)
                </SelectLabel>
                {b4.map((b) => (
                  <SelectItem key={b.id} value={b.id}>
                    {b.code} - {b.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {currentBranch ? (
            <Badge variant="outline" className="hidden text-[11px] md:inline-flex">
              {currentBranch.class}
            </Badge>
          ) : (
            <Badge variant="outline" className="hidden text-[11px] md:inline-flex">
              Area 141
            </Badge>
          )}
        </div>

        <Badge variant="outline" className="hidden h-8 gap-1.5 px-2.5 lg:inline-flex">
          <CalendarDaysIcon aria-hidden="true" />
          <span>{today}</span>
        </Badge>
        <Button type="button" size="sm" variant="outline" onClick={() => reset()}>
          <RotateCcwIcon data-icon="inline-start" />
          <span className="hidden sm:inline">Reset sample data</span>
          <span className="sm:hidden">Reset</span>
        </Button>
      </div>
    </header>
  )
}
