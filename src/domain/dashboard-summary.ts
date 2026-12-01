import type {
  EdcBranchSummary,
  EdcDashboardSummary,
  EdcProblemMerchant,
  EdcSummaryRow,
} from "@/src/types/edc"

import { dropPercentage } from "./edc-health"

/** Scope id for the Area 141 consolidation view. */
export const ALL_SCOPE_ID = "ALL"

/** Number of merchants listed under "Merchant bermasalah" on the dashboard. */
export const DASHBOARD_PROBLEM_LIMIT = 5

function isEdcProduct(row: EdcSummaryRow): boolean {
  return row.productType === "EDC" || row.productType === "BOTH"
}

function isLvmProduct(row: EdcSummaryRow): boolean {
  return row.productType === "LIVIN_MERCHANT" || row.productType === "BOTH"
}

/** Counts merchants of one branch. A BOTH merchant counts toward EDC and LVM. */
export function summarizeBranch(branchId: string, rows: EdcSummaryRow[]): EdcBranchSummary {
  const summary: EdcBranchSummary = {
    branchId,
    edcActive: 0,
    edcInactive: 0,
    lvmActive: 0,
    lvmInactive: 0,
    redCount: 0,
    yellowCount: 0,
    salesVolumeCurrent: 0,
    salesVolumePrevious: 0,
  }
  for (const row of rows) {
    const active = row.status === "ACTIVE"
    if (isEdcProduct(row)) {
      if (active) summary.edcActive += 1
      else summary.edcInactive += 1
    }
    if (isLvmProduct(row)) {
      if (active) summary.lvmActive += 1
      else summary.lvmInactive += 1
    }
    if (row.healthStatus === "RED") summary.redCount += 1
    if (row.healthStatus === "YELLOW") summary.yellowCount += 1
    if (active) {
      summary.salesVolumeCurrent += row.salesVolumeCurrent
      summary.salesVolumePrevious += row.salesVolumePrevious
    }
  }
  return summary
}

/** Largest first by EDC + LVM reach. Ties keep the input order. */
export function rankByReach(summaries: EdcBranchSummary[]): EdcBranchSummary[] {
  const reach = (summary: EdcBranchSummary) => summary.edcActive + summary.lvmActive
  return [...summaries].sort((a, b) => reach(b) - reach(a))
}

/** Percent change of sales versus the previous period, rounded to one decimal. */
export function salesChangePercent(current: number, previous: number): number {
  if (previous <= 0) return 0
  return Math.round(((current - previous) / previous) * 1000) / 10
}

/**
 * RED merchants with the lowest current sales first. RED is driven by low
 * volume, and the seed sales drop is uniform, so volume gives the clearer order.
 */
export function topProblemMerchants(rows: EdcSummaryRow[], limit: number): EdcProblemMerchant[] {
  return rows
    .filter((row) => row.healthStatus === "RED")
    .map((row) => ({
      id: row.id,
      branchId: row.branchId,
      merchantName: row.merchantName,
      salesVolumeCurrent: row.salesVolumeCurrent,
      salesVolumePrevious: row.salesVolumePrevious,
      dropPercentage: dropPercentage(row.salesVolumeCurrent, row.salesVolumePrevious),
    }))
    .sort((a, b) => a.salesVolumeCurrent - b.salesVolumeCurrent)
    .slice(0, limit)
}

/**
 * Builds the dashboard payload for one scope. `branchIds` fixes the branch
 * list so branches with no merchants still appear with zero counts.
 */
export function buildDashboardSummary(
  scopeId: string,
  rows: EdcSummaryRow[],
  branchIds: string[],
): EdcDashboardSummary {
  const isAll = scopeId === ALL_SCOPE_ID
  const scopedRows = isAll ? rows : rows.filter((row) => row.branchId === scopeId)
  return {
    scopeId,
    totals: summarizeBranch(scopeId, scopedRows),
    branches: branchIds.map((branchId) =>
      summarizeBranch(branchId, rows.filter((row) => row.branchId === branchId)),
    ),
    problems: topProblemMerchants(scopedRows, DASHBOARD_PROBLEM_LIMIT),
  }
}
