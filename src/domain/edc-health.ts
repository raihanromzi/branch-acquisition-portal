import type { HealthStatus } from "@/src/types/edc"

/**
 * Health thresholds ported from the EDC monitoring system. Values stay named
 * constants so the branch config can override them later.
 */
export const EDC_RED_VOLUME_THRESHOLD = 3_000_000
export const EDC_YELLOW_DROP_PCT_THRESHOLD = 0.3

export interface HealthThresholds {
  redVolumeThreshold: number
  yellowDropPctThreshold: number
}

export interface HealthInput {
  status: "ACTIVE" | "INACTIVE"
  salesVolumeCurrent: number
  salesVolumePrevious: number
  txCountCurrent: number
}

export const DEFAULT_HEALTH_THRESHOLDS: HealthThresholds = {
  redVolumeThreshold: EDC_RED_VOLUME_THRESHOLD,
  yellowDropPctThreshold: EDC_YELLOW_DROP_PCT_THRESHOLD,
}

/**
 * RED: inactive, zero current transactions, or volume below the red threshold.
 * YELLOW: volume drop at or above the drop threshold. Otherwise GREEN.
 */
export function calculateHealth(m: HealthInput, t: HealthThresholds = DEFAULT_HEALTH_THRESHOLDS): HealthStatus {
  if (m.status === "INACTIVE" || m.txCountCurrent === 0 || m.salesVolumeCurrent < t.redVolumeThreshold) {
    return "RED"
  }
  if (m.salesVolumePrevious > 0) {
    const dropPct = (m.salesVolumePrevious - m.salesVolumeCurrent) / m.salesVolumePrevious
    if (dropPct >= t.yellowDropPctThreshold) return "YELLOW"
  }
  return "GREEN"
}

export function dropPercentage(current: number, previous: number): number {
  if (previous <= 0) return 0
  return Math.round(((previous - current) / previous) * 10000) / 100
}
