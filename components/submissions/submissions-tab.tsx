"use client"

import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { SubmissionsTable } from "@/components/submissions/submissions-table"

export function SubmissionsTab() {
  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>Data Masuk (Submissions)</FrameTitle>
        <FrameDescription>
          Seluruh pengajuan akuisisi dari sales lapangan yang tersimpan langsung di database. Admin dapat memfilter dan mengunduh data dalam format CSV.
        </FrameDescription>
      </FrameHeader>
      <FramePanel className="flex flex-col gap-4">
        <SubmissionsTable />
      </FramePanel>
    </Frame>
  )
}
