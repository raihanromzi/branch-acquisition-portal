"use client"

import { useSyncExternalStore } from "react"
import { CalendarDaysIcon, RotateCcwIcon } from "lucide-react"

import { BankMandiriLogo } from "@/components/brand/bank-mandiri-logo"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { reset } from "@/src/data/store"

export function Header({ breadcrumb }: { breadcrumb: string }) {
  // The date is client-only, so the server render uses an empty string and no effect is needed.
  const today = useSyncExternalStore(
    () => () => {},
    () => new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }),
    () => "",
  )

  return (
    <header className="flex min-h-14 items-center justify-between gap-4 border-b border-border bg-background px-5 lg:px-7">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        <SidebarTrigger className="-ms-1.5" aria-label="Toggle sidebar" />
        <div className="hidden sm:flex h-5 w-auto items-center justify-center rounded bg-white px-1 shadow-xs border border-border/40">
          <BankMandiriLogo className="h-3 w-auto object-contain" />
        </div>
        <span className="truncate text-muted-foreground">Bank Mandiri Area Gentengkali</span>
        <span aria-hidden="true" className="text-muted-foreground">
          /
        </span>
        <span className="truncate font-medium" aria-current="page">
          {breadcrumb}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="outline" className="hidden h-8 gap-1.5 px-2.5 sm:inline-flex">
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
