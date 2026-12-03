export type StaffRole =
  | "INDIVIDUAL_SALES"
  | "PAYROLL_SALES"
  | "PRIORITY_SALES"
  | "MERCHANT_OFFICER"

export interface StaffMember {
  nip: string
  name: string
  role: StaffRole
  branchId: string
}

export type BranchClass = "B.1" | "B.2" | "B.3" | "B.4"

export interface Branch {
  id: string
  code: string
  name: string
  class: BranchClass
  areaId: string
  areaName: string
  latitude: number
  longitude: number
}

export type ProductSegment =
  | "RETAIL"
  | "BUSINESS_CURRENT"
  | "CORPORATE_PAYROLL"
  | "PRIORITY_WEALTH"
  | "MERCHANT_EDC"

export type AcquisitionType =
  | "INDIVIDUAL"
  | "BUSINESS"
  | "PAYROLL"
  | "PRIORITY"
  | "MERCHANT_OTBR"

export interface Product {
  code: string
  name: string
  segment: ProductSegment
  acquisitionType: AcquisitionType
  description: string
  categories?: AcquisitionType[]
}

export type NbdsResult = "NEW_CIF" | "EXISTING_CIF" | "UNVERIFIED"

export type AcquisitionStatus =
  | "SUBMITTED"
  | "WAITING_APPROVAL"
  | "ACCEPTED_GMM"
  | "REJECTED"
  | "COMPLETED"

export interface AcquisitionSubmission {
  id: string
  submittedAt: string
  nip: string
  staffName: string
  branchId: string
  acquisitionType: AcquisitionType
  customerName: string
  accountNumber?: string
  cif?: string
  productCode: string
  productName: string
  amount?: number
  estimatedEmployees?: number
  estimatedAum?: number
  edcType?: string
  estimatedSalesVolume?: number
  visitDate: string
  nbdsResult: NbdsResult
  status: AcquisitionStatus
  note?: string
  acceptedWithoutNewCif: boolean
}

export const PIPELINE_STATUSES = ["VISIT_CALL", "ON_PROGRESS", "WON", "DECLINED"] as const
export type PipelineStatus = (typeof PIPELINE_STATUSES)[number]

/** Import period: the Start Date and End Date range of the HQ workbook (ISO days). */
export interface PipelinePeriod {
  startDate: string
  endDate: string
}

/** One visit log entry. `status` is the cycle recorded at that visit. Photo is required for new visits. */
export interface PipelineVisit {
  id: string
  pipelineId: string
  visitDate: string
  status: PipelineStatus
  /** Null only on rows written before Amendment A2. */
  photoUrl: string | null
  visitorNip: string
  createdAt: string
}

export interface BranchPipeline {
  id: string
  branchId: string
  /** HQ category, the Excel sheet name (for example "CB" or "Mitra KSM"). Null on pre-A2 rows. */
  category: string | null
  customerName: string
  accountNumber: string | null
  potentialValue: number | null
  status: PipelineStatus
  reasonNotInterested: string | null
  creatorNip: string
  creatorName: string
  nextVisitDate: string | null
  period: PipelinePeriod | null
  createdAt: string
  updatedAt: string
  visits: PipelineVisit[]
}

export type EdcStatus = "ACTIVE" | "INACTIVE" | "QRIS_ONLY"

export interface Merchant {
  id: string
  storeName: string
  owner: string
  cif: string
  area: string
  branchId: string
  latitude: number
  longitude: number
  edcStatus: EdcStatus
  monthlySales: number
  monthlyTransactions: number
  mdrPercent: number
}

export interface BranchKpi {
  branchId: string
  period: string
  wholesaleUnits: number
  savingsPortfolio: number
  merchantGrowthPercent: number
  livinMerchantActivity: number
  edcPenetrationPercent: number
  targetAchievementPercent: number
}
