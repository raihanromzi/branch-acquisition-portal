"use client"

import { useRef, useState } from "react"
import { DownloadIcon, UploadIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

export function EdcCsvUploader({ branchId, onUploaded }: { branchId: string; onUploaded: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [message, setMessage] = useState("")

  async function handleFile(file: File) {
    if (!file.name.endsWith(".csv")) {
      setStatus("error")
      setMessage("Pilih file CSV.")
      return
    }
    setStatus("loading")
    const text = await file.text()
    try {
      const response = await fetch(`/api/edc/upload?branchId=${encodeURIComponent(branchId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: text }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(result.error ?? "Upload gagal")
      }
      setStatus("success")
      setMessage(`${result.count ?? 0} merchant berhasil diimpor.`)
      onUploaded()
    } catch (error) {
      setStatus("error")
      setMessage(error instanceof Error ? error.message : "Upload gagal")
    }
  }

  const templateCsv = `cif,merchant_name,product_type,mid,tid,status,sales_volume_current,sales_volume_previous,tx_count_current,tx_count_previous,business_address,contact_phone,latitude,longitude
0000001234,TOKO MAKMUR,EDC,MID0001,TID0001,ACTIVE,12500000,18200000,42,58,Jl. Pahlawan No. 12 Surabaya,081234567890,-7.2575,112.7521
0000001235,WARUNG SEJAHTERA,LIVIN_MERCHANT,MID0002,TID0002,ACTIVE,2800000,3100000,8,10,Jl. Darmo Permai Selatan No. 8 Surabaya,081298765432,-7.2901,112.7275
`

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UploadIcon data-icon="inline-start" />
          Upload CSV
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Import Merchant EDC / Livin</DialogTitle>
          <DialogDescription>Unggah CSV hasil ekspor data merchant untuk memperbarui status dan posisi.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="w-fit"
          >
            <a
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(templateCsv)}`}
              download="template_merchant_edc.csv"
            >
              <DownloadIcon data-icon="inline-start" />
              Unduh template
            </a>
          </Button>

          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) handleFile(file)
              event.target.value = ""
            }}
          />

          <Button
            variant="secondary"
            onClick={() => fileRef.current?.click()}
            disabled={status === "loading"}
          >
            {status === "loading" ? <Spinner data-icon="inline-start" /> : <UploadIcon data-icon="inline-start" />}
            {status === "loading" ? "Mengunggah..." : "Pilih file CSV"}
          </Button>

          {status !== "idle" && status !== "loading" && (
            <p className={`text-center text-xs ${status === "error" ? "text-destructive" : "text-emerald-600"}`}>
              {message}
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
