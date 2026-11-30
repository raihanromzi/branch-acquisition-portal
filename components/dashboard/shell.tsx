"use client"

import { useEffect, useMemo, useState } from "react"
import { Building2Icon, SearchIcon } from "lucide-react"

import { ApprovalTab } from "@/components/approval/approval-tab"
import { Header } from "@/components/dashboard/header"
import { MODULES, type ModuleId } from "@/components/dashboard/modules"
import { OverviewTab } from "@/components/overview/overview-tab"
import { IntakeTab } from "@/components/intake/intake-tab"
import { MonitoringTab } from "@/components/monitoring/monitoring-tab"
import { PipelineTab } from "@/components/pipeline/pipeline-tab"
import { Badge } from "@/components/reui/badge"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { getCatalog, setSelectedBranch, syncRemoteSubmissions } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar"

export function DashboardShell() {
  const [activeModule, setActiveModule] = useState<ModuleId>("overview")
  const [query, setQuery] = useState("")

  const { selectedBranchId } = useStore()
  const { branches } = getCatalog()

  const currentBranch = branches.find((b) => b.id === selectedBranchId)
  const b1 = branches.filter((b) => b.class === "B.1")
  const b2 = branches.filter((b) => b.class === "B.2")
  const b3 = branches.filter((b) => b.class === "B.3")
  const b4 = branches.filter((b) => b.class === "B.4")

  useEffect(() => {
    void syncRemoteSubmissions()
    const timer = setInterval(() => {
      void syncRemoteSubmissions()
    }, 8000)
    return () => clearInterval(timer)
  }, [])

  const filteredModules = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return MODULES
    return MODULES.filter(
      (module) =>
        module.label.toLowerCase().includes(term) ||
        module.description.toLowerCase().includes(term),
    )
  }, [query])

  const activeModuleMeta =
    MODULES.find((item) => item.id === activeModule) ?? MODULES[0]
  const panel = {
    overview: <OverviewTab />,
    intake: <IntakeTab />,
    approval: <ApprovalTab />,
    pipeline: <PipelineTab />,
    monitoring: <MonitoringTab />,
  }

  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-xs font-semibold tracking-tight text-sidebar-primary-foreground">
                BM
              </div>
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-sm font-semibold tracking-tight">
                  Bank Mandiri
                </p>
                <p className="truncate text-xs text-sidebar-foreground/60">
                  Acquisition Portal
                </p>
              </div>
            </div>

            {/* Cabang Aktif Selector in Sidebar */}
            <div className="flex flex-col gap-1.5 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center justify-between text-[11px] font-medium text-sidebar-foreground/70">
                <span className="flex items-center gap-1">
                  <Building2Icon className="size-3 text-primary" />
                  Cabang Aktif
                </span>
                {currentBranch ? (
                  <Badge variant="outline" className="text-[10px] h-4.5 px-1.5 py-0 border-sidebar-border bg-sidebar-accent text-sidebar-foreground">
                    {currentBranch.class}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] h-4.5 px-1.5 py-0 border-sidebar-border bg-sidebar-accent text-sidebar-foreground">
                    Area 141
                  </Badge>
                )}
              </div>
              <Select
                value={selectedBranchId || "ALL"}
                onValueChange={(val) => setSelectedBranch(val)}
              >
                <SelectTrigger className="h-8.5 w-full border-sidebar-border bg-sidebar-accent px-2.5 text-xs font-medium text-sidebar-foreground hover:bg-sidebar-accent/80 focus:ring-sidebar-ring">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="truncate">
                      {currentBranch ? `${currentBranch.code} - ${currentBranch.name}` : "Semua Cabang (Area 141)"}
                    </span>
                  </div>
                </SelectTrigger>
                <SelectContent align="start" className="w-[280px] max-h-[360px]">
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
            </div>

            <div className="relative group-data-[collapsible=icon]:hidden">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-sidebar-foreground/50" />
              <Input
                type="search"
                placeholder="Search modules..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-8 border-sidebar-border bg-sidebar-accent pl-8 text-xs text-sidebar-foreground placeholder:text-sidebar-foreground/50"
              />
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {filteredModules.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={activeModule === item.id}
                        tooltip={item.label}
                        onClick={() => setActiveModule(item.id)}
                        className="h-9 rounded-md px-2.5 font-medium"
                      >
                        <item.icon className="size-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                  {filteredModules.length === 0 ? (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      No modules match &ldquo;{query}&rdquo;
                    </p>
                  ) : null}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
        </Sidebar>
        <SidebarInset className="min-w-0 overflow-hidden bg-background">
          <Header breadcrumb={activeModuleMeta.label} />
          <main className="flex flex-col gap-4 p-5 lg:p-7">{panel[activeModule]}</main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
