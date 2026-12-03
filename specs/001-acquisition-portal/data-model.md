# Data Model: Branch Acquisition & Monitoring Portal

**Feature**: [spec.md](spec.md) | **Research**: [research.md](research.md)

Entities come from spec "Key Entities". Field names follow `docs/specs.md` section 5, with the
spec's English terms in the descriptions. All money values are integers in Rupiah.

## Entities

### StaffMember (Sales Officer)

| Field | Type | Rules |
|---|---|---|
| `nip` | string | Exactly 18 digits. Unique. Primary key. |
| `name` | string | Required. |
| `role` | enum | `INDIVIDUAL_SALES` \| `PAYROLL_SALES` \| `PRIORITY_SALES` \| `MERCHANT_OFFICER` |
| `branchId` | string | Must reference an existing `Branch.id`. |

### Branch

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique. Example: `KC-JKT-THAMRIN`. |
| `name` | string | Example: `KC Jakarta Thamrin`. |
| `latitude`, `longitude` | number | Office location, used as the route start. |

### Product

| Field | Type | Rules |
|---|---|---|
| `code` | string | Unique. Fixed Bank Mandiri product code list. |
| `name` | string | Required. |
| `segment` | enum | `RETAIL` \| `BUSINESS_CURRENT` \| `CORPORATE_PAYROLL` \| `PRIORITY_WEALTH` \| `MERCHANT_EDC` |
| `acquisitionType` | enum | Links the product to an intake type (see AcquisitionType). |

### AcquisitionSubmission

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique. Generated at creation. |
| `submittedAt` | ISO datetime | Set at creation. |
| `nip` | string | Must exist in StaffMember at submission. |
| `staffName` | string | Copied from StaffMember at submission (snapshot). |
| `branchId` | string | Copied from StaffMember at submission. |
| `acquisitionType` | enum | `INDIVIDUAL` \| `BUSINESS` \| `PAYROLL` \| `PRIORITY` \| `MERCHANT_OTBR` |
| `customerName` | string | Required. |
| `cif` | string? | Optional. Required before NBDS check can be `NEW_CIF` or `EXISTING_CIF`. |
| `productCode` | string | Must exist in Product. |
| `productName` | string | Snapshot from Product. |
| `amount` | integer? | Rupiah. Required for INDIVIDUAL and BUSINESS. |
| `estimatedEmployees` | integer? | PAYROLL only. Positive. |
| `estimatedAum` | integer? | PRIORITY only. Minimum Rp 500,000,000 (see note below). |
| `edcType` | string? | MERCHANT_OTBR only. |
| `estimatedSalesVolume` | integer? | MERCHANT_OTBR only. |
| `visitDate` | date | Must be a valid calendar date (FR-007). |
| `nbdsResult` | enum | `NEW_CIF` \| `EXISTING_CIF` \| `UNVERIFIED`. Default `UNVERIFIED` until checked. |
| `status` | enum | See state machine below. Default `WAITING_APPROVAL`. |
| `note` | string? | Required when status is `REJECTED`. |
| `acceptedWithoutNewCif` | boolean | True when the approver confirmed acceptance for a non-New CIF (FR-012). |

**Open question on AUM threshold**: `docs/specs.md` gives the minimum AUM for priority segments
as "Rp 1 Miliar/Rp 500 Juta" without saying which applies when. The prototype enforces Rp
500,000,000 as the floor until the product owner confirms. Confirm during `/speckit-clarify`.

### AcquisitionStatus state machine

```text
WAITING_APPROVAL ──approve (New CIF)──────────────▶ ACCEPTED_GMM
WAITING_APPROVAL ──approve (Existing/Unverified,  ▶ ACCEPTED_GMM
                    confirmation flag required)
WAITING_APPROVAL ──reject (note required)─────────▶ REJECTED
ACCEPTED_GMM     ──complete──────────────────────▶ COMPLETED
REJECTED         ──resubmit (new record)─────────▶ (new WAITING_APPROVAL record)
```

Invalid transitions are rejected by `src/domain/acquisition-status.ts`. `COMPLETED` is terminal.

### BranchPipelineEntry (Amendment A2)

Pipelines enter only through the HQ Excel import. There is no manual create. See spec.md A2.

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique. |
| `branchId` | string | Must reference Branch. |
| `period` | string | `YYYY-MM` or period key from the import (**OPEN: period definition, spec A2 item 2**). |
| `customerName` | string | Required. |
| `category` | string | Required. One value from the HQ category list (the Excel sheet names, for example `Mitra KSM`, `CB`, `CBC58 (Largecom)`). Set by import. |
| `accountNumber` | string \| null | Optional. Digits only. |
| `potentialValue` | integer \| null | Optional. Rupiah, non-negative. |
| `status` | enum | `VISIT_CALL` \| `ON_PROGRESS` \| `WON` \| `DECLINED`. Required. |
| `reasonNotInterested` | string \| null | Required when `status = DECLINED`. |
| `creatorNip` | string | Audit only. The importing or last-created user. Not used for edit rights. |
| `nextVisitDate` | date \| null | Optional. |
| `visitLog` | VisitRecord[] | Each record: `id`, `date`, `status` (the cycle at that visit), `photoUrl` (required), `picNip`. Append-only. |
| `tasks` | Task[] | **OPEN: keep or drop (spec A2 item 1).** If kept: `id`, `title`, `done`. |

Removed from A1: `stage`, `checklist`, `picNip`, `scheduledDate`, `visitStatus`, the source enum,
and the free-text follow-up field.

**Status transitions**: any status may move to any other status until a terminal status (`WON` or
`DECLINED`) is set. Moving out of a terminal status is **OPEN: reopen rule (spec A2 item 3)**.

**Visit rule**: each visit log entry requires a date, a status, and a photo.

**Batch closing**: **OPEN: keep or drop (spec A2 item 1).** If kept, the A1 rule applies: set the
visit closed flag for entries where `nextVisitDate` is today and the entry is not closed.

**Dashboard metrics** (derived, never stored), per branch and period:
- `totalPipeline`: count of pipelines in the branch.
- `totalActivity`: count of visit log entries.
- `fuPercent`: pipelines with at least one visit ÷ `totalPipeline`.
- `berminat`: pipelines with status `ON_PROGRESS` or `WON`. **OPEN: HQ confirms this mapping (spec A2 item 5).**
- `tidakBerminat`: pipelines with status `DECLINED`. **OPEN: same as above.**
- `belumFu`: pipelines with no visit log entry.

### Merchant

| Field | Type | Rules |
|---|---|---|
| `id` | string | Unique. |
| `storeName` | string | Required. |
| `owner` | string | Required. |
| `cif` | string | Required. |
| `area` | string | Free text. |
| `branchId` | string | Must reference Branch. |
| `latitude`, `longitude` | number | Within the branch area (spec US4 scenario 1). |
| `edcStatus` | enum | `ACTIVE` \| `INACTIVE` \| `QRIS_ONLY` |
| `monthlySales` | integer | Rupiah. Non-negative. |
| `monthlyTransactions` | integer | Non-negative. |
| `mdrPercent` | number | Current MDR scheme. |
| `isAlert` | derived boolean | True when `edcStatus = ACTIVE` AND (`monthlySales < 5_000_000` OR `monthlyTransactions < 10`). Derived, never stored. |

### BranchKpi

| Field | Type | Rules |
|---|---|---|
| `branchId` | string | Primary key with `period`. |
| `period` | string | `YYYY-MM`. |
| `wholesaleUnits` | integer | Unit Wholesale (CB). |
| `savingsPortfolio` | integer | Rupiah. |
| `merchantGrowthPercent` | number | |
| `livinMerchantActivity` | integer | LVM activity count. |
| `edcPenetrationPercent` | number | |
| `targetAchievementPercent` | number | Used in the executive summary. |

## Relationships

- Branch 1 → many StaffMember, Merchant, BranchPipelineEntry, BranchKpi
- StaffMember 1 → many AcquisitionSubmission (by `nip`)
- Product 1 → many AcquisitionSubmission (by `productCode`)
- StaffMember 1 → many BranchPipelineEntry (as creator, audit only, per spec A2)

## Validation summary

| Rule | Source |
|---|---|
| NIP must exist in StaffMember | FR-003, FR-004 |
| Amounts stored as integers, displayed as Rp | FR-005 |
| Product code from fixed list | FR-006 |
| Valid calendar dates only | FR-007 |
| Rejection requires note | FR-011 |
| Existing or Unverified acceptance requires confirmation | FR-012 |
| Alert rule with exact thresholds | FR-019, spec edge cases |
