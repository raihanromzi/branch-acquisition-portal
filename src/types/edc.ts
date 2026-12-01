export type HealthStatus = "RED" | "YELLOW" | "GREEN"

export type ProductType = "EDC" | "LIVIN_MERCHANT" | "BOTH"

export type OperationalStatus = "ACTIVE" | "INACTIVE"

export type RootCause =
  | "PAPER_OUT"
  | "SIM_SIGNAL_DEAD"
  | "CASHIER_UNTRAINED"
  | "COMPETITOR_PROMO"
  | "STORE_CLOSED"
  | "OTHER"

export interface EdcMerchantDto {
  id: string
  branchId?: string
  cif: string
  merchantName: string
  productType: ProductType
  mid: string
  tid: string | null
  status: OperationalStatus
  salesVolumeCurrent: number
  salesVolumePrevious: number
  dropPercentage: number
  txCountCurrent: number
  txCountPrevious: number
  healthStatus: HealthStatus
  businessAddress: string
  latitude: number | null
  longitude: number | null
  contactPhone: string | null
  distanceMeters: number | null
  visitCount: number
  lastVisitedAt: string | null
}

export interface EdcSummary {
  total: number
  redCount: number
  yellowCount: number
  greenCount: number
  completedVisitsThisMonth: number
}

export interface EdcMerchantListResponse {
  summary: EdcSummary
  merchants: EdcMerchantDto[]
}

export interface EdcVisitRecord {
  id: string
  merchantId: string
  visitDate: string
  visitorName: string
  rootCause: RootCause
  actionTaken: string
  notes: string | null
  createdAt?: string
}

/** One merchant reduced to the fields the dashboard summary needs. */
export interface EdcSummaryRow {
  id: string
  branchId: string
  merchantName: string
  productType: ProductType
  status: OperationalStatus
  healthStatus: HealthStatus
  salesVolumeCurrent: number
  salesVolumePrevious: number
}

/** EDC and LVM counts for one branch. Sales totals cover active merchants only. */
export interface EdcBranchSummary {
  branchId: string
  edcActive: number
  edcInactive: number
  lvmActive: number
  lvmInactive: number
  redCount: number
  yellowCount: number
  salesVolumeCurrent: number
  salesVolumePrevious: number
}

export interface EdcProblemMerchant {
  id: string
  branchId: string
  merchantName: string
  salesVolumeCurrent: number
  salesVolumePrevious: number
  dropPercentage: number
}

export interface EdcDashboardSummary {
  /** "ALL" for the Area 141 consolidation, otherwise a branch id. */
  scopeId: string
  totals: EdcBranchSummary
  branches: EdcBranchSummary[]
  problems: EdcProblemMerchant[]
}

export interface EdcBranchConfig {
  id: string
  branchName: string
  branchCode: string
  latitude: number
  longitude: number
  redVolumeThreshold: number
  yellowDropPctThreshold: number
  redInactivityDays: number
}
