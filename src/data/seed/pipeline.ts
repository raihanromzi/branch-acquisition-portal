import type { PipelinePeriod, PipelineStatus } from "@/src/types/entities"

export interface SeedPipeline {
  id: string
  branchId: string
  category: string
  customerName: string
  accountNumber: string | null
  potentialValue: number | null
  status: PipelineStatus
  reasonNotInterested: string | null
  creatorNip: string
  nextVisitDate: string | null
  period: PipelinePeriod
}

/** Sample period, matching a month-long HQ workbook. */
const SAMPLE_PERIOD: PipelinePeriod = { startDate: "2026-11-01", endDate: "2026-11-30" }

/**
 * Sample pipelines in the A2 shape, inserted once when the pipelines table is empty.
 * Real pipelines arrive through the HQ Excel import. None of these has visits yet, since every visit
 * needs a photo.
 */
export const seedPipelines: SeedPipeline[] = [
  {
    id: "PPL-001",
    branchId: "14143",
    category: "CB",
    customerName: "PT Pahlawan Logistik Nusantara",
    accountNumber: "1200034455667",
    potentialValue: 850_000_000,
    status: "ON_PROGRESS",
    reasonNotInterested: null,
    creatorNip: "1990021002",
    nextVisitDate: "2026-12-05",
    period: SAMPLE_PERIOD,
  },
  {
    id: "PPL-002",
    branchId: "14143",
    category: "Mitra KSM",
    customerName: "Toko Berkah Abadi",
    accountNumber: null,
    potentialValue: 120_000_000,
    status: "VISIT_CALL",
    reasonNotInterested: null,
    creatorNip: "1985031001",
    nextVisitDate: null,
    period: SAMPLE_PERIOD,
  },
  {
    id: "PPL-003",
    branchId: "14143",
    category: "CBC26",
    customerName: "CV Mitra Sejahtera",
    accountNumber: "1200098765432",
    potentialValue: 300_000_000,
    status: "WON",
    reasonNotInterested: null,
    creatorNip: "1988112003",
    nextVisitDate: null,
    period: SAMPLE_PERIOD,
  },
  {
    id: "PPL-004",
    branchId: "14100",
    category: "Payroll Eksten",
    customerName: "PT Samudra Industri Timur",
    accountNumber: null,
    potentialValue: 500_000_000,
    status: "DECLINED",
    reasonNotInterested: "Sudah bekerja sama dengan bank lain",
    creatorNip: "1990061010",
    nextVisitDate: null,
    period: SAMPLE_PERIOD,
  },
]
