"use client"

import { useEffect, useState } from "react"

import { BranchSelect } from "@/components/intake/branch-select"
import { DateField } from "@/components/intake/date-field"
import { NipField } from "@/components/intake/nip-field"
import { ProductSelect } from "@/components/intake/product-select"
import { RupiahInput } from "@/components/intake/rupiah-input"
import { TYPE_LABEL } from "@/components/intake/status"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { clearIntakeDraft, getCatalog, lookupStaff, submitAcquisition } from "@/src/data/store"
import { useStore } from "@/src/data/use-store"
import type { AcquisitionType } from "@/src/types/entities"

const TYPES = Object.keys(TYPE_LABEL) as AcquisitionType[]

const empty = {
  acquisitionType: "INDIVIDUAL" as AcquisitionType,
  nip: "",
  branchId: "",
  customerName: "",
  cif: "",
  productCode: "",
  visitDate: "",
  amount: undefined as number | undefined,
  estimatedEmployees: "",
  estimatedAum: undefined as number | undefined,
  edcType: "",
  estimatedSalesVolume: undefined as number | undefined,
}

export function IntakeForm({ onSubmitted }: { onSubmitted: (id: string) => void }) {
  const { intakeDraft, selectedBranchId } = useStore()
  const { branches } = getCatalog()
  const activeBranchId = selectedBranchId && selectedBranchId !== "ALL"
    ? selectedBranchId
    : branches[0]?.id ?? "14143"

  const [form, setForm] = useState(() => ({
    ...empty,
    branchId: activeBranchId,
  }))
  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!intakeDraft) return
    setForm((current) => ({
      ...current,
      acquisitionType: intakeDraft.acquisitionType,
      productCode: intakeDraft.productCode,
    }))
    clearIntakeDraft()
  }, [intakeDraft])

  useEffect(() => {
    const targetBranch = selectedBranchId && selectedBranchId !== "ALL"
      ? selectedBranchId
      : branches[0]?.id ?? "14143"
    setForm((current) => ({
      ...current,
      branchId: targetBranch,
    }))
  }, [selectedBranchId, branches])

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function handleNipChange(newNip: string) {
    update("nip", newNip)
  }

  function submit() {
    const payload = {
      ...form,
      estimatedEmployees: form.estimatedEmployees ? Number(form.estimatedEmployees) : undefined,
    }
    const result = submitAcquisition(payload)
    if (!result.ok) {
      setErrors(result.fieldErrors)
      return
    }
    setErrors({})
    setForm({
      ...empty,
      branchId: selectedBranchId && selectedBranchId !== "ALL" ? selectedBranchId : branches[0]?.id ?? "14143",
    })
    onSubmitted(result.submission.id)
  }

  const type = form.acquisitionType
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="flex flex-col gap-2">
        <Label>Jenis Perolehan (Acquisition Type)</Label>
        <Select value={type} onValueChange={(value) => update("acquisitionType", value as AcquisitionType)}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {TYPES.map((item) => (
                <SelectItem key={item} value={item}>
                  {TYPE_LABEL[item]}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <NipField value={form.nip} error={errors.nip} onChange={handleNipChange} />

      <BranchSelect
        value={form.branchId}
        error={errors.branchId}
        onChange={(val) => update("branchId", val)}
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="customerName">Nama Nasabah / Perusahaan <span className="text-destructive">*</span></Label>
        <Input
          id="customerName"
          placeholder="Nama lengkap nasabah atau entitas bisnis"
          value={form.customerName}
          aria-invalid={Boolean(errors.customerName)}
          onChange={(event) => update("customerName", event.target.value)}
        />
        {errors.customerName ? <p className="text-sm text-destructive">{errors.customerName}</p> : null}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="cif">CIF Nasabah (Opsional / Simulasi NBDS)</Label>
        <Input
          id="cif"
          placeholder="Nomor CIF (10 digit angka jika ada)"
          value={form.cif}
          onChange={(event) => update("cif", event.target.value)}
        />
      </div>

      <ProductSelect type={type} value={form.productCode} error={errors.productCode} onChange={(value) => update("productCode", value)} />
      <DateField value={form.visitDate} error={errors.visitDate} onChange={(value) => update("visitDate", value)} />

      {type === "INDIVIDUAL" || type === "BUSINESS" ? (
        <RupiahInput id="amount" label="Nominal Pengajuan / Setoran Awal" value={form.amount} error={errors.amount} onChange={(value) => update("amount", value)} />
      ) : null}

      {type === "PAYROLL" ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="estimatedEmployees">Estimasi Jumlah Karyawan (Potensi Payroll) <span className="text-destructive">*</span></Label>
          <Input
            id="estimatedEmployees"
            inputMode="numeric"
            placeholder="Jumlah karyawan (cth: 150)"
            className="text-right tabular-nums"
            value={form.estimatedEmployees}
            aria-invalid={Boolean(errors.estimatedEmployees)}
            onChange={(event) => update("estimatedEmployees", event.target.value)}
          />
          {errors.estimatedEmployees ? <p className="text-sm text-destructive">{errors.estimatedEmployees}</p> : null}
        </div>
      ) : null}

      {type === "PRIORITY" ? (
        <RupiahInput id="estimatedAum" label="Estimasi AUM (Min. Rp 500 Juta)" value={form.estimatedAum} error={errors.estimatedAum} onChange={(value) => update("estimatedAum", value)} />
      ) : null}

      {type === "MERCHANT_OTBR" ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="edcType">Tipe EDC / QRIS <span className="text-destructive">*</span></Label>
            <Input
              id="edcType"
              placeholder="Cth: Android Portable EDC / QRIS Statis"
              value={form.edcType}
              aria-invalid={Boolean(errors.edcType)}
              onChange={(event) => update("edcType", event.target.value)}
            />
            {errors.edcType ? <p className="text-sm text-destructive">{errors.edcType}</p> : null}
          </div>
          <RupiahInput id="estimatedSalesVolume" label="Estimasi Sales Volume Bulanan" value={form.estimatedSalesVolume} error={errors.estimatedSalesVolume} onChange={(value) => update("estimatedSalesVolume", value)} />
        </>
      ) : null}

      <Button type="submit" className="mt-2 w-full font-medium">
        Kirim Perolehan ke Cabang
      </Button>
    </form>
  )
}
