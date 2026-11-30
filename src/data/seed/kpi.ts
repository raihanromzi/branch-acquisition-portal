import type { BranchKpi } from "@/src/types/entities"
import { branches } from "./branches"

export const kpi: BranchKpi[] = branches.map((branch, i) => {
  const baseWholesale = branch.class === "B.1" ? 48 : branch.class === "B.2" ? 32 : branch.class === "B.3" ? 22 : 14
  const baseSavings = branch.class === "B.1" ? 140_000_000_000 : branch.class === "B.2" ? 85_000_000_000 : branch.class === "B.3" ? 45_000_000_000 : 25_000_000_000

  return {
    branchId: branch.id,
    period: "2026-11",
    wholesaleUnits: baseWholesale + (i % 7) - 3,
    savingsPortfolio: baseSavings + (i % 9) * 2_500_000_000,
    merchantGrowthPercent: Number((6.5 + (i % 5) * 0.8).toFixed(1)),
    livinMerchantActivity: (branch.class === "B.1" ? 320 : branch.class === "B.2" ? 210 : 120) + (i % 8) * 12,
    edcPenetrationPercent: Number((58.0 + (i % 6) * 2.2).toFixed(1)),
    targetAchievementPercent: 88 + (i % 12),
  }
})
