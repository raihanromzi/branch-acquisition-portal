"use client"

import { Suspense, useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { CheckCircle2Icon, Loader2Icon, LockIcon, SearchIcon, ShieldCheckIcon, XCircleIcon } from "lucide-react"

import { BankMandiriLogo } from "@/components/brand/bank-mandiri-logo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { branches } from "@/src/data/seed/branches"
import { products } from "@/src/data/seed/products"
import { staff } from "@/src/data/seed/staff"
import { formatRupiah, parseRupiah } from "@/src/domain/currency"
import type { AcquisitionType } from "@/src/types/entities"

const TYPES: { id: AcquisitionType; label: string; desc: string }[] = [
  { id: "PAYROLL", label: "Payroll", desc: "Program Penggajian & Karyawan" },
  { id: "BUSINESS", label: "Pebisnis", desc: "Giro Bisnis, Transaksi Usaha & LVM" },
  { id: "PRIORITY", label: "Prioritas", desc: "Nasabah Prioritas & Wealth Management" },
  { id: "INDIVIDUAL", label: "Individu", desc: "Tabungan & Transaksi Retail Perorangan" },
]

function SubmitFormInner() {
  const searchParams = useSearchParams()
  const branchParam = searchParams.get("branch")

  // Resolve target branch from URL param (or active branch/default)
  const resolvedBranch = useMemo(() => {
    if (branchParam) {
      const match = branches.find((b) => b.id === branchParam)
      if (match) return match
    }
    // Check localStorage fallback if opened on same browser
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem("branch-acquisition-portal:v2")
        if (raw) {
          const parsed = JSON.parse(raw) as { state?: { selectedBranchId?: string } }
          const storedBranchId = parsed?.state?.selectedBranchId
          if (storedBranchId && storedBranchId !== "ALL") {
            const match = branches.find((b) => b.id === storedBranchId)
            if (match) return match
          }
        }
      } catch {}
    }
    return branches[0]
  }, [branchParam])

  const [nip, setNip] = useState("")
  const [customerName, setCustomerName] = useState("")
  const [cif, setCif] = useState("")
  const [acquisitionType, setAcquisitionType] = useState<AcquisitionType>("PAYROLL")
  const [productCode, setProductCode] = useState("PAY-CORP-001")
  const [visitDate, setVisitDate] = useState("")
  const [amountRaw, setAmountRaw] = useState("")
  const [estimatedEmployees, setEstimatedEmployees] = useState("")
  const [estimatedAumRaw, setEstimatedAumRaw] = useState("")
  const [edcType, setEdcType] = useState("Countertop EDC")
  const [estimatedSalesRaw, setEstimatedSalesRaw] = useState("")

  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submittedId, setSubmittedId] = useState<string | null>(null)

  const [cifLoading, setCifLoading] = useState(false)
  const [cifStatus, setCifStatus] = useState<{
    state: "found" | "not_found" | "error"
    name?: string
    result?: string
    message?: string
  } | null>(null)

  async function handleCifLookup() {
    const raw = cif.trim()
    if (!raw) return
    setCifLoading(true)
    setCifStatus(null)

    // Simulated lookup to remote Core Banking / NBDS server
    await new Promise((resolve) => setTimeout(resolve, 1100))

    setCifLoading(false)
    const lastDigit = raw.slice(-1)
    if ("02468".includes(lastDigit)) {
      setCifStatus({
        state: "found",
        name: "Nasabah Valid",
        result: "New CIF (GMM Eligible)",
      })
    } else if ("13579".includes(lastDigit)) {
      setCifStatus({
        state: "found",
        name: "Nasabah Eksisting",
        result: "Existing CIF (Needs Confirmation)",
      })
    } else {
      setCifStatus({
        state: "not_found",
      })
    }
  }

  const verifiedStaff = useMemo(() => {
    const cleaned = nip.replace(/\D/g, "")
    if (cleaned.length !== 18) return null
    return staff.find((s) => s.nip === cleaned) ?? null
  }, [nip])

  const filteredProducts = useMemo(() => {
    return products.filter((p) =>
      p.categories ? p.categories.includes(acquisitionType) : p.acquisitionType === acquisitionType,
    )
  }, [acquisitionType])

  const otherProducts = useMemo(() => {
    return products.filter(
      (p) => !(p.categories ? p.categories.includes(acquisitionType) : p.acquisitionType === acquisitionType),
    )
  }, [acquisitionType])

  function handleTypeChange(val: AcquisitionType) {
    setAcquisitionType(val)
    const available = products.filter((p) =>
      p.categories ? p.categories.includes(val) : p.acquisitionType === val,
    )
    if (available[0]) {
      setProductCode(available[0].code)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})

    const cleanedNip = nip.replace(/\D/g, "")
    if (cleanedNip.length !== 18) {
      setErrors({ nip: "NIP harus tepat 18 digit angka." })
      return
    }

    if (!verifiedStaff) {
      setErrors({ nip: "NIP tidak ditemukan dalam database master pegawai." })
      return
    }

    if (!customerName.trim()) {
      setErrors({ customerName: "Nama nasabah / perusahaan wajib diisi." })
      return
    }

    const payload: Record<string, unknown> = {
      nip: cleanedNip,
      branchId: resolvedBranch.id,
      customerName: customerName.trim(),
      cif: cif.trim() || undefined,
      acquisitionType,
      productCode,
      visitDate: visitDate || new Date().toISOString().slice(0, 10),
    }

    if (acquisitionType === "INDIVIDUAL" || acquisitionType === "BUSINESS") {
      const parsed = parseRupiah(amountRaw)
      if (!parsed || parsed <= 0) {
        setErrors({ amount: "Nominal pengajuan wajib diisi angka valid." })
        return
      }
      payload.amount = parsed
    } else if (acquisitionType === "PAYROLL") {
      const emp = Number(estimatedEmployees)
      if (!emp || emp <= 0) {
        setErrors({ estimatedEmployees: "Estimasi jumlah karyawan wajib diisi." })
        return
      }
      payload.estimatedEmployees = emp
    } else if (acquisitionType === "PRIORITY") {
      const parsed = parseRupiah(estimatedAumRaw)
      if (!parsed || parsed < 500_000_000) {
        setErrors({ estimatedAum: "Estimasi AUM minimal Rp 500.000.000." })
        return
      }
      payload.estimatedAum = parsed
    } else if (acquisitionType === "MERCHANT_OTBR") {
      if (!edcType.trim()) {
        setErrors({ edcType: "Tipe EDC wajib diisi." })
        return
      }
      const sales = parseRupiah(estimatedSalesRaw)
      if (sales === null || sales < 0) {
        setErrors({ estimatedSalesVolume: "Estimasi sales volume wajib diisi." })
        return
      }
      payload.edcType = edcType.trim()
      payload.estimatedSalesVolume = sales
    }

    setLoading(true)
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors)
        } else {
          setErrors({ general: data.message || "Gagal mengirim pengajuan. Coba lagi." })
        }
        return
      }
      setSubmittedId(data.submission.id)
    } catch {
      setErrors({ general: "Terjadi gangguan koneksi jaringan. Coba lagi." })
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setSubmittedId(null)
    setCustomerName("")
    setCif("")
    setAmountRaw("")
    setEstimatedEmployees("")
    setEstimatedAumRaw("")
    setEstimatedSalesRaw("")
    setErrors({})
    setAcquisitionType("PAYROLL")
    setProductCode("PAY-CORP-001")
  }

  return (
    <div className="min-h-screen bg-zinc-50/60 p-4 font-sans text-foreground sm:p-6 md:p-10 dark:bg-zinc-950">
      <div className="mx-auto max-w-xl">
        {/* Header */}
        <header className="mb-6">
          <div className="mb-2 flex items-center gap-2">
            <div className="flex h-6.5 w-auto items-center justify-center rounded-md bg-white px-2 py-0.5 shadow-xs border border-border/40">
              <BankMandiriLogo className="h-4 w-auto object-contain" />
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <span>Bank Mandiri Area Gentengkali</span>
              <span>·</span>
              <span className="text-emerald-600 dark:text-emerald-400">Portal Akuisisi Sales</span>
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Acquisition Intake
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Input akuisisi langsung dari lapangan. Data otomatis tersinkronisasi ke sistem monitoring cabang.
          </p>
          <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <LockIcon className="size-3.5 text-emerald-600 shrink-0" />
            <span>Cabang Terkunci Otomatis: <strong>{resolvedBranch.code} - {resolvedBranch.name} ({resolvedBranch.class})</strong></span>
          </div>
        </header>

        {submittedId ? (
          <div className="rounded-2xl border border-border bg-background p-6 shadow-xs sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400">
                <CheckCircle2Icon className="size-8" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-foreground">Pengajuan Berhasil Dikirim!</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Nomor referensi pengajuan: <span className="font-semibold text-foreground">{submittedId}</span>
              </p>
              <div className="mt-4 w-full rounded-xl bg-muted/40 p-4 text-left text-xs text-muted-foreground">
                <p>Status: <span className="font-medium text-foreground">Waiting for Approval</span></p>
                <p className="mt-1">Petugas: <span className="font-medium text-foreground">{verifiedStaff?.name} ({verifiedStaff?.nip})</span></p>
                <p className="mt-1">Cabang Tujuan: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{resolvedBranch.code} - {resolvedBranch.name} ({resolvedBranch.class})</span></p>
                <p className="mt-1">Nasabah: <span className="font-medium text-foreground">{customerName}</span></p>
              </div>
              <Button
                type="button"
                onClick={handleReset}
                className="mt-6 h-11 w-full rounded-xl bg-black font-semibold text-white hover:bg-zinc-800"
              >
                Kirim Pengajuan Baru
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="rounded-2xl border border-border bg-background p-6 shadow-xs sm:p-8">
            {errors.general ? (
              <div className="mb-6 rounded-xl border border-destructive/20 bg-destructive/10 p-3.5 text-xs text-destructive">
                {errors.general}
              </div>
            ) : null}

            <div className="flex flex-col gap-6">
              {/* NIP Field */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="nip" className="text-sm font-semibold text-foreground">
                  NIP Sales Officer (18 Digit)
                </Label>
                <Input
                  id="nip"
                  inputMode="numeric"
                  placeholder="Contoh: 198503152010121001"
                  value={nip}
                  onChange={(e) => setNip(e.target.value.replace(/\D/g, "").slice(0, 18))}
                  className="h-11 rounded-xl border-input bg-background px-3.5 text-sm tabular-nums shadow-xs"
                />
                {verifiedStaff ? (
                  <p className="text-xs font-medium text-emerald-600">
                    Terverifikasi: {verifiedStaff.name} (Cabang Home-Base: {verifiedStaff.branchId})
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Masukkan NIP pegawai aktif Anda untuk verifikasi identitas cabang.
                  </p>
                )}
                {errors.nip ? <p className="text-xs font-medium text-rose-600">{errors.nip}</p> : null}
              </div>

              {/* Branch Field - PERMANENTLY LOCKED FROM THE START */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="branchId" className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <span>Kode & Nama Cabang Tujuan</span>
                  <span className="text-rose-500">*</span>
                </Label>
                <div className="flex h-11 items-center justify-between rounded-xl border border-input bg-muted/60 px-3.5 text-sm shadow-xs">
                  <div className="flex items-center gap-2 truncate">
                    <LockIcon className="size-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold text-foreground truncate">
                      {resolvedBranch.code} - {resolvedBranch.name} ({resolvedBranch.class})
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 shrink-0">
                    🔒 Terkunci
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Form ini telah terhubung dan terkunci khusus untuk cabang {resolvedBranch.name}.
                </p>
              </div>

              {/* Customer Name */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="customerName" className="text-sm font-semibold text-foreground">
                  Nama Nasabah / Perusahaan
                </Label>
                <Input
                  id="customerName"
                  placeholder="Contoh: PT Sumber Makmur Sentosa"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="h-11 rounded-xl border-input bg-background px-3.5 text-sm shadow-xs"
                />
                <p className="text-xs text-muted-foreground">
                  Nama lengkap nasabah perorangan atau nama resmi badan usaha.
                </p>
                {errors.customerName ? (
                  <p className="text-xs font-medium text-rose-600">{errors.customerName}</p>
                ) : null}
              </div>

              {/* CIF (Optional) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cif" className="text-sm font-semibold text-foreground">
                    CIF Nasabah (Opsional / Verifikasi NBDS)
                  </Label>
                  <span className="text-xs text-muted-foreground">GMM Validasi</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    id="cif"
                    inputMode="numeric"
                    placeholder="Contoh: 1002003001"
                    value={cif}
                    onChange={(e) => {
                      setCif(e.target.value.replace(/\D/g, ""))
                      setCifStatus(null)
                    }}
                    className="h-11 flex-1 rounded-xl border-input bg-background px-3.5 text-sm tabular-nums shadow-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCifLookup}
                    disabled={!cif.trim() || cifLoading}
                    className="h-11 rounded-xl px-4 text-xs font-medium"
                  >
                    {cifLoading ? (
                      <Loader2Icon className="size-4 animate-spin" />
                    ) : (
                      <>
                        <SearchIcon className="size-3.5" data-icon="inline-start" />
                        Cek NBDS
                      </>
                    )}
                  </Button>
                </div>
                {cifStatus ? (
                  <div
                    className={`mt-1 flex items-center gap-2 rounded-xl border p-3 text-xs ${
                      cifStatus.state === "found"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300"
                        : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300"
                    }`}
                  >
                    {cifStatus.state === "found" ? (
                      <ShieldCheckIcon className="size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <XCircleIcon className="size-4 shrink-0 text-amber-600" />
                    )}
                    <div>
                      <p className="font-semibold">{cifStatus.result || "CIF Tidak Terdaftar di NBDS"}</p>
                      <p className="text-[11px] opacity-80">
                        {cifStatus.name
                          ? `Teridentifikasi: ${cifStatus.name}`
                          : "Dianggap sebagai prospek baru / verifikasi manual cabang."}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Acquisition Type */}
              <div className="flex flex-col gap-2">
                <Label className="text-sm font-semibold text-foreground">
                  Jenis Perolehan (Tipe Akuisisi)
                </Label>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {TYPES.map((t) => {
                    const isSelected = acquisitionType === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleTypeChange(t.id)}
                        className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                          isSelected
                            ? "border-black bg-zinc-900 text-white shadow-xs dark:border-white dark:bg-white dark:text-black"
                            : "border-border bg-background hover:bg-muted/50"
                        }`}
                      >
                        <span className="font-semibold text-xs tracking-tight">{t.label}</span>
                        <span
                          className={`mt-1 text-[11px] leading-tight ${
                            isSelected ? "text-zinc-300 dark:text-zinc-600" : "text-muted-foreground"
                          }`}
                        >
                          {t.desc}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Product Code */}
              <div className="flex flex-col gap-2">
                <Label className="text-sm font-semibold text-foreground">
                  Produk Bank Mandiri
                </Label>
                <Select value={productCode} onValueChange={setProductCode}>
                  <SelectTrigger className="h-11 w-full rounded-xl border-input bg-background px-3.5 text-sm shadow-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectGroup>
                      {filteredProducts.map((p) => (
                        <SelectItem key={p.code} value={p.code}>
                          {p.name} ({p.code})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                    {otherProducts.length > 0 ? (
                      <SelectGroup>
                        <SelectLabel className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 pt-2 px-2">
                          Produk Mandiri Lainnya
                        </SelectLabel>
                        {otherProducts.map((p) => (
                          <SelectItem key={p.code} value={p.code}>
                            {p.name} ({p.code})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ) : null}
                  </SelectContent>
                </Select>
                {errors.productCode ? (
                  <p className="text-xs font-medium text-rose-600">{errors.productCode}</p>
                ) : null}
              </div>

              {/* Visit Date */}
              <div className="flex flex-col gap-2">
                <Label htmlFor="visitDate" className="text-sm font-semibold text-foreground">
                  Tanggal Kunjungan / Pertemuan
                </Label>
                <Input
                  id="visitDate"
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="h-11 rounded-xl border-input bg-background px-3.5 text-sm shadow-xs"
                />
                <p className="text-xs text-muted-foreground">
                  Tanggal pelaksanaan kunjungan atau kesepakatan awal dengan nasabah.
                </p>
                {errors.visitDate ? (
                  <p className="text-xs font-medium text-rose-600">{errors.visitDate}</p>
                ) : null}
              </div>

              {/* Type-Specific Fields */}
              {acquisitionType === "INDIVIDUAL" || acquisitionType === "BUSINESS" ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="amount" className="text-sm font-semibold text-foreground">
                    Estimasi Nominal Penempatan (Rupiah)
                  </Label>
                  <Input
                    id="amount"
                    inputMode="decimal"
                    placeholder="Contoh: 15.000.000"
                    value={amountRaw}
                    onChange={(e) => setAmountRaw(e.target.value)}
                    onBlur={() => {
                      const p = parseRupiah(amountRaw)
                      if (p !== null) setAmountRaw(formatRupiah(p))
                    }}
                    className="h-11 rounded-xl border-input bg-background px-3.5 text-right text-sm tabular-nums shadow-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Format otomatis terformat ke Rupiah setelah selesai mengetik.
                  </p>
                  {errors.amount ? (
                    <p className="text-xs font-medium text-rose-600">{errors.amount}</p>
                  ) : null}
                </div>
              ) : null}

              {acquisitionType === "PAYROLL" ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="employees" className="text-sm font-semibold text-foreground">
                    Estimasi Jumlah Karyawan
                  </Label>
                  <Input
                    id="employees"
                    inputMode="numeric"
                    placeholder="Contoh: 150"
                    value={estimatedEmployees}
                    onChange={(e) => setEstimatedEmployees(e.target.value.replace(/\D/g, ""))}
                    className="h-11 rounded-xl border-input bg-background px-3.5 text-right text-sm tabular-nums shadow-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Perkiraan jumlah karyawan yang akan dibuka rekening payroll.
                  </p>
                  {errors.estimatedEmployees ? (
                    <p className="text-xs font-medium text-rose-600">{errors.estimatedEmployees}</p>
                  ) : null}
                </div>
              ) : null}

              {acquisitionType === "PRIORITY" ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="aum" className="text-sm font-semibold text-foreground">
                    Estimasi Total AUM (Min. Rp 500 Juta)
                  </Label>
                  <Input
                    id="aum"
                    inputMode="decimal"
                    placeholder="Contoh: 750.000.000"
                    value={estimatedAumRaw}
                    onChange={(e) => setEstimatedAumRaw(e.target.value)}
                    onBlur={() => {
                      const p = parseRupiah(estimatedAumRaw)
                      if (p !== null) setEstimatedAumRaw(formatRupiah(p))
                    }}
                    className="h-11 rounded-xl border-input bg-background px-3.5 text-right text-sm tabular-nums shadow-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Sesuai ketentuan minimum nasabah prioritas Bank Mandiri.
                  </p>
                  {errors.estimatedAum ? (
                    <p className="text-xs font-medium text-rose-600">{errors.estimatedAum}</p>
                  ) : null}
                </div>
              ) : null}

              {/* LVM / Merchant Specific Fields */}
              {productCode === "LVM-MERCH-001" ? (
                <>
                  <div className="flex flex-col gap-2">
                    <Label className="text-sm font-semibold text-foreground">
                      Tipe Layanan LVM / Merchant
                    </Label>
                    <Select value={edcType} onValueChange={setEdcType}>
                      <SelectTrigger className="h-11 w-full rounded-xl border-input bg-background px-3.5 text-sm shadow-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl">
                        <SelectGroup>
                          <SelectItem value="Livin' Merchant App (POS & QRIS)">Livin&apos; Merchant App (POS & QRIS)</SelectItem>
                          <SelectItem value="QRIS Soundbox">QRIS Soundbox</SelectItem>
                          <SelectItem value="Android Portable EDC">Android Portable EDC</SelectItem>
                          <SelectItem value="Countertop EDC">Countertop EDC</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="sales" className="text-sm font-semibold text-foreground">
                      Estimasi Omset Bulanan Merchant (Rupiah)
                    </Label>
                    <Input
                      id="sales"
                      inputMode="decimal"
                      placeholder="Contoh: 25.000.000"
                      value={estimatedSalesRaw}
                      onChange={(e) => setEstimatedSalesRaw(e.target.value)}
                      onBlur={() => {
                        const p = parseRupiah(estimatedSalesRaw)
                        if (p !== null) setEstimatedSalesRaw(formatRupiah(p))
                      }}
                      className="h-11 rounded-xl border-input bg-background px-3.5 text-right text-sm tabular-nums shadow-xs"
                    />
                    <p className="text-xs text-muted-foreground">
                      Perkiraan rata-rata volume transaksi bulanan merchant.
                    </p>
                    {errors.estimatedSalesVolume ? (
                      <p className="text-xs font-medium text-rose-600">{errors.estimatedSalesVolume}</p>
                    ) : null}
                  </div>
                </>
              ) : null}

              <Button
                type="submit"
                disabled={loading}
                className="mt-2 h-11 w-full rounded-xl bg-black font-semibold text-white shadow-xs hover:bg-zinc-800 disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2Icon className="size-4 animate-spin" data-icon="inline-start" />
                    Mengirim Pengajuan...
                  </>
                ) : (
                  "Kirim Pengajuan Akuisisi"
                )}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-xs text-muted-foreground">
          Memuat formulir akuisisi cabang...
        </div>
      }
    >
      <SubmitFormInner />
    </Suspense>
  )
}
