import type { PipelineSource, PipelineStatus } from "@/src/types/entities"

export interface SeedPipeline {
  id: string
  branchId: string
  customerName: string
  source: PipelineSource
  status: PipelineStatus
  potentialValue: number | null
  accountNumber: string | null
  reasonNotInterested: string | null
  creatorNip: string
  nextVisitDate: string | null
  visits: { visitDate: string; followUpResult: string; note: string | null; visitorNip: string }[]
  tasks: { title: string; done: boolean }[]
}

/** Sample pipelines, inserted once when the pipelines table is empty. */
export const seedPipelines: SeedPipeline[] = [
  {
    id: "PPL-001",
    branchId: "14143",
    customerName: "PT Pahlawan Logistik Nusantara",
    source: "REFERRAL",
    status: "ON_PROGRESS",
    potentialValue: 850_000_000,
    accountNumber: "1200034455667",
    reasonNotInterested: null,
    creatorNip: "1990021002",
    nextVisitDate: "2026-12-01",
    visits: [
      { visitDate: "2026-11-20", followUpResult: "Bertemu direktur keuangan, minta proposal payroll", note: "Proposal dijanjikan minggu depan", visitorNip: "1990021002" },
      { visitDate: "2026-11-25", followUpResult: "Presentasi paket payroll benefit ke HRD", note: null, visitorNip: "1990021002" },
    ],
    tasks: [
      { title: "Kirim proposal payroll v2", done: true },
      { title: "Jadwalkan presentasi ke direksi", done: false },
    ],
  },
  {
    id: "PPL-002",
    branchId: "14143",
    customerName: "Koperasi Pegawai Pelita",
    source: "COLD_CALL",
    status: "VISIT_CALL",
    potentialValue: 220_000_000,
    accountNumber: null,
    reasonNotInterested: null,
    creatorNip: "1985031001",
    nextVisitDate: "2026-12-02",
    visits: [{ visitDate: "2026-11-28", followUpResult: "Telepon pertama, minta jadwal kunjungan", note: null, visitorNip: "1985031001" }],
    tasks: [{ title: "Siapkan materi tabungan koperasi", done: false }],
  },
  {
    id: "PPL-003",
    branchId: "14143",
    customerName: "Bpk. Suryo Pratomo",
    source: "WALK_IN",
    status: "WON",
    potentialValue: 1_500_000_000,
    accountNumber: "1100998877665",
    reasonNotInterested: null,
    creatorNip: "1988112003",
    nextVisitDate: null,
    visits: [
      { visitDate: "2026-11-10", followUpResult: "Datang ke cabang, tertarik deposito", note: null, visitorNip: "1988112003" },
      { visitDate: "2026-11-18", followUpResult: "Tanda tangan pembukaan rekening", note: "Dokumen lengkap", visitorNip: "1988112003" },
    ],
    tasks: [{ title: "Aktivasi mobile banking", done: true }],
  },
  {
    id: "PPL-004",
    branchId: "14143",
    customerName: "Resto Pahlawan Sejahtera",
    source: "EXISTING_CUSTOMER",
    status: "DECLINED",
    potentialValue: 90_000_000,
    accountNumber: null,
    reasonNotInterested: "Sudah memakai QRIS dari bank lain dengan MDR lebih rendah",
    creatorNip: "1992071004",
    nextVisitDate: null,
    visits: [{ visitDate: "2026-11-22", followUpResult: "Menolak EDC, sudah ada QRIS", note: null, visitorNip: "1992071004" }],
    tasks: [],
  },
  {
    id: "PPL-005",
    branchId: "14100",
    customerName: "CV Sinar Jaya Abadi",
    source: "REFERRAL",
    status: "ON_PROGRESS",
    potentialValue: 430_000_000,
    accountNumber: "1300112233445",
    reasonNotInterested: null,
    creatorNip: "1990061010",
    nextVisitDate: "2026-12-01",
    visits: [{ visitDate: "2026-11-26", followUpResult: "Pitching kredit modal kerja", note: "Butuh laporan keuangan 2 tahun", visitorNip: "1990061010" }],
    tasks: [{ title: "Minta laporan keuangan 2 tahun", done: false }],
  },
]
