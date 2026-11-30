"use client"

import { useEffect, useState } from "react"

import { BankMandiriLogo } from "@/components/brand/bank-mandiri-logo"
import { SubmissionsTab } from "@/components/submissions/submissions-tab"
import { BranchCombobox } from "@/components/dashboard/branch-combobox"
import { Header } from "@/components/dashboard/header"
import { MODULES, type ModuleId } from "@/components/dashboard/modules"
import { OverviewTab } from "@/components/overview/overview-tab"
import { IntakeTab } from "@/components/intake/intake-tab"
import { MonitoringTab } from "@/components/monitoring/monitoring-tab"
import { PipelineTab } from "@/components/pipeline/pipeline-tab"
import { TooltipProvider } from "@/components/ui/tooltip"
import { syncRemoteSubmissions } from "@/src/data/store"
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

  useEffect(() => {
    void syncRemoteSubmissions()
    const timer = setInterval(() => {
      void syncRemoteSubmissions()
    }, 8000)
    return () => clearInterval(timer)
  }, [])

  const activeModuleMeta =
    MODULES.find((item) => item.id === activeModule) ?? MODULES[0]
  const panel = {
    overview: <OverviewTab />,
    intake: <IntakeTab />,
    submissions: <SubmissionsTab />,
    pipeline: <PipelineTab />,
    monitoring: <MonitoringTab />,
  }

  return (
    <TooltipProvider>
      <SidebarProvider>
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2.5 group-data-[collapsible=icon]:justify-center">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-xs border border-sidebar-border/50 overflow-hidden">
                <BankMandiriLogo className="h-4.5 w-full object-contain" />
              </div>
              <div className="min-w-0 group-data-[collapsible=icon]:hidden">
                <p className="truncate text-xs sm:text-sm font-bold tracking-tight text-sidebar-foreground" title="Bank Mandiri Area Gentengkali">
                  Bank Mandiri Area Gentengkali
                </p>
                <p className="truncate text-[11px] text-sidebar-foreground/60">
                  Acquisition Portal
                </p>
              </div>
            </div>

            {/* Cabang Aktif Selector (Searchable & Full-width) */}
            <BranchCombobox />
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu>
                  {MODULES.map((item) => (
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
