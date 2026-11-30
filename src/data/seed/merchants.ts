import type { Merchant } from "@/src/types/entities"
import { branches } from "./branches"

const areasSurabaya = [
  "Genteng", "Pahlawan", "Darmo", "Mayjen Sungkono", "Pakuwon", "Krian",
  "Sidoarjo Kota", "Sedati", "Juanda", "Wiyung", "Gedangan", "Rungkut"
]

function makeMerchant(
  index: number,
  branchId: string,
  latitude: number,
  longitude: number,
  overrides: Partial<Merchant> = {}
): Merchant {
  const isProblematic = index % 4 === 0 // Every 4th merchant has low volume alert
  return {
    id: `MRC-${String(index).padStart(4, "0")}`,
    storeName: `Merchant ${areasSurabaya[index % areasSurabaya.length]} ${index}`,
    owner: `Pemilik ${index}`,
    cif: `9001${String(100000 + index)}`,
    area: areasSurabaya[index % areasSurabaya.length],
    branchId,
    latitude,
    longitude,
    edcStatus: index % 7 === 0 ? "INACTIVE" : index % 5 === 0 ? "QRIS_ONLY" : "ACTIVE",
    monthlySales: isProblematic ? 2_800_000 + (index % 5) * 400_000 : 8_000_000 + (index % 12) * 1_500_000,
    monthlyTransactions: isProblematic ? 5 + (index % 4) : 18 + (index % 15),
    mdrPercent: index % 2 === 0 ? 0.7 : 0.8,
    ...overrides,
  }
}

// Generate 8-12 merchants for each of the 31 branches around its coordinates
export const merchants: Merchant[] = branches.flatMap((branch, branchIndex) => {
  const count = branch.class === "B.1" ? 14 : branch.class === "B.2" ? 10 : 8
  return Array.from({ length: count }, (_, offset) => {
    const index = branchIndex * 20 + offset + 1
    const ring = Math.floor(offset / 4)
    const angle = (offset % 4) * ((Math.PI * 2) / 4) + (branchIndex * 0.2)
    // Offset roughly 300m - 1.2km from branch
    const latOffset = Math.cos(angle) * (0.003 + ring * 0.0025)
    const lngOffset = Math.sin(angle) * (0.003 + ring * 0.0025)

    return makeMerchant(
      index,
      branch.id,
      branch.latitude + latOffset,
      branch.longitude + lngOffset
    )
  })
})

// Highlight specific alert merchants for main branches
const pahlawanIndex = merchants.findIndex((m) => m.branchId === "14143")
if (pahlawanIndex !== -1) {
  merchants[pahlawanIndex] = {
    ...merchants[pahlawanIndex],
    storeName: "Toko Sembako Pahlawan (Low Volume Alert)",
    edcStatus: "ACTIVE",
    monthlySales: 1_850_000,
    monthlyTransactions: 6,
  }
}

const gentengkaliIndex = merchants.findIndex((m) => m.branchId === "14100")
if (gentengkaliIndex !== -1) {
  merchants[gentengkaliIndex] = {
    ...merchants[gentengkaliIndex],
    storeName: "Warung Kopi Genteng (Low Volume Alert)",
    edcStatus: "ACTIVE",
    monthlySales: 2_400_000,
    monthlyTransactions: 7,
  }
}
