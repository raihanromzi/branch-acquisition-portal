"use client"

import dynamic from "next/dynamic"

import type { MapPoint } from "@/components/monitoring/merchant-map"

// Mapbox GL must render client-side only (plan constraint, T061).
const MerchantMap = dynamic(
  () => import("./merchant-map").then((module) => module.MerchantMap),
  { ssr: false },
)

export function MerchantMapLazy(props: {
  points: MapPoint[]
  activePointId?: string | null
  onSelect: (id: string) => void
  heightClassName?: string
}) {
  return <MerchantMap {...props} />
}
