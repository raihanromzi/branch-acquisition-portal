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
