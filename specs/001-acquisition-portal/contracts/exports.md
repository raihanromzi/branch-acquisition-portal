# Contract: Exports and Printed Summary

**Feature**: [../spec.md](../spec.md) | **Spec**: FR-026, FR-027

## Excel workbook (`src/exports/excel.ts`)

File name: `portal-export-YYYY-MM-DD.xlsx`. Exactly three sheets, in this order.

### Sheet 1: `Branch Recap`

Source: BranchKpi for the selected period, joined with Branch name.

| Column | Source |
|---|---|
| Branch | Branch.name |
| Period | BranchKpi.period |
| Wholesale Units (CB) | wholesaleUnits |
| Savings Portfolio (Rp) | savingsPortfolio |
| Merchant Growth (%) | merchantGrowthPercent |
| Livin' Merchant Activity | livinMerchantActivity |
| EDC Penetration (%) | edcPenetrationPercent |
| Target Achievement (%) | targetAchievementPercent |

### Sheet 2: `Pipeline` (revised by spec.md Amendment A2)

**OPEN: exact sheet structure and column map (spec A2 item 4).** The workbook must mirror HQ's
template so it can return to HQ's workbook. The columns below come from HQ's `Detail Pipeline`
sheet. Whether HQ also needs per-category sheets (one per HQ category, as in its workbook) is open.

Provisional summary, one row per branch, for the selected filter:

| Column | Source (metric from data-model.md) |
|---|---|
| Kode Cabang | Branch.code |
| Cabang | Branch.name |
| Total Pipeline | totalPipeline |
| Total Activity | totalActivity |
| %FU | fuPercent |
| Berminat | berminat |
| Tidak Berminat | tidakBerminat |
| Belum FU | belumFu |

Provisional pipeline rows, one row per BranchPipelineEntry (**OPEN: include this sheet at all**):

| Column | Source |
|---|---|
| Kode Cabang | Branch.code |
| Category | category |
| Customer | customerName |
| Account Number | accountNumber |
| Potential Value (Rp) | potentialValue |
| Status | status (label) |
| Reason Not Interested | reasonNotInterested |
| Visit Count | count of visitLog |
| Last Visit Date | most recent visitLog date |

**Re-import note**: export always reflects the current period after the last import. Visit records
for a period removed by re-import (spec A2) are not exported.

### Sheet 3: `Merchant/EDC`

Source: Merchant rows for the selected branch filter (or all branches).

| Column | Source |
|---|---|
| Branch | Branch.name |
| Store | storeName |
| Owner | owner |
| CIF | cif |
| Area | area |
| EDC Status | edcStatus |
| Monthly Sales (Rp) | monthlySales |
| Monthly Transactions | monthlyTransactions |
| MDR (%) | mdrPercent |
| Alert | "YES" or "NO" from isMerchantAlert |

**Empty data**: The sheet keeps its header row and a single note row "No records for this filter"
(spec edge case). It is not omitted.

**Amounts**: Numeric cells, not formatted text, so spreadsheet users can compute with them.

## Executive one-page summary (`src/exports/summary-model.ts` and print CSS)

Print settings: `@page { size: A4; margin: 12mm }`. The summary MUST fit one page. Sections, in
order:

1. Header: branch or portal name, period, generation date.
2. KPI row: wholesale units, savings portfolio, merchant growth, Livin' Merchant activity, EDC
   penetration.
3. Target achievement: percentage per branch, sorted descending.
4. Highlights: top-performing branch (one line).
5. EDC issues: branches with alert merchants. Shows the top five by alert count, then "+N more".

**Overflow rule**: If a list exceeds its limit, it is truncated and the count of omitted items is
shown. The summary MUST NOT scroll or spill onto a second page.
