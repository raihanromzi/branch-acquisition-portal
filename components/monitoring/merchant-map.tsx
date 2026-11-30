"use client"

import mapboxgl from "mapbox-gl"
import "mapbox-gl/dist/mapbox-gl.css"
import { useEffect, useRef, useState } from "react"

import { isMerchantAlert } from "@/src/domain/merchant-alert"
import type { Merchant } from "@/src/types/entities"

// ponytail: simple grid clustering; swap for mapbox-gl GeoJSON source clustering if merchant counts grow past hundreds per branch.
function cell(merchant: Merchant, zoom: number) {
  const scale = 2 ** Math.max(0, 12 - zoom)
  return `${Math.round(merchant.latitude / (0.01 * scale))}:${Math.round(merchant.longitude / (0.01 * scale))}`
}

function makeMerchantMarker(merchant: Merchant, onSelect: (merchant: Merchant) => void) {
  const alert = isMerchantAlert(merchant)
  const element = document.createElement("button")
  element.type = "button"
  element.setAttribute("aria-label", merchant.storeName)
  element.className = "cursor-pointer rounded-full border-2 border-background focus:outline-none"
  element.style.cssText = `width:${alert ? 14 : 10}px;height:${alert ? 14 : 10}px;background:${alert ? "var(--danger)" : "var(--primary)"}`
  element.addEventListener("click", (event) => {
    event.stopPropagation()
    onSelect(merchant)
  })
  return new mapboxgl.Marker({ element, anchor: "center" }).setLngLat([merchant.longitude, merchant.latitude])
}

function makeClusterMarker({
  count,
  hasAlert,
  latitude,
  longitude,
  zoom,
  map,
}: {
  count: number
  hasAlert: boolean
  latitude: number
  longitude: number
  zoom: number
  map: mapboxgl.Map
}) {
  const element = document.createElement("button")
  element.type = "button"
  element.setAttribute("aria-label", `${count} merchant di area ini`)
  element.textContent = String(count)
  element.className =
    "cursor-pointer rounded-full border-2 border-background text-xs font-semibold tabular-nums focus:outline-none"
  element.style.cssText = `width:28px;height:28px;background:${hasAlert ? "var(--danger)" : "var(--primary)"};color:var(--primary-foreground)`
  element.addEventListener("click", (event) => {
    event.stopPropagation()
    map.easeTo({ center: [longitude, latitude], zoom: Math.min(zoom + 2, 16) })
  })
  return new mapboxgl.Marker({ element, anchor: "center" }).setLngLat([longitude, latitude])
}

export function MerchantMap({
  merchants,
  onSelect,
}: {
  merchants: Merchant[]
  onSelect: (merchant: Merchant) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  const [tokenError, setTokenError] = useState<string | null>(null)

  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim()

  useEffect(() => {
    if (!token || !containerRef.current || merchants.length === 0) return

    mapboxgl.accessToken = token
    setTokenError(null)

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [merchants[0].longitude, merchants[0].latitude],
      zoom: 12,
    })
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right")
    map.on("error", (event) => {
      if (event.error?.message?.toLowerCase().includes("token")) {
        setTokenError("Token Mapbox tidak valid atau tidak berwenang.")
      }
    })
    mapRef.current = map

    const updateMarkers = () => {
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []

      const zoom = map.getZoom()
      if (zoom >= 14) {
        for (const merchant of merchants) {
          markersRef.current.push(makeMerchantMarker(merchant, onSelect).addTo(map))
        }
        return
      }

      const groups = new Map<string, Merchant[]>()
      for (const merchant of merchants) {
        const key = cell(merchant, zoom)
        groups.set(key, [...(groups.get(key) ?? []), merchant])
      }
      for (const group of groups.values()) {
        if (group.length === 1) {
          markersRef.current.push(makeMerchantMarker(group[0], onSelect).addTo(map))
          continue
        }
        const latitude = group.reduce((sum, m) => sum + m.latitude, 0) / group.length
        const longitude = group.reduce((sum, m) => sum + m.longitude, 0) / group.length
        markersRef.current.push(
          makeClusterMarker({
            count: group.length,
            hasAlert: group.some(isMerchantAlert),
            latitude,
            longitude,
            zoom,
            map,
          }).addTo(map),
        )
      }
    }

    map.on("load", updateMarkers)
    map.on("zoomend", updateMarkers)

    return () => {
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      map.remove()
      mapRef.current = null
    }
  }, [token, merchants, onSelect])

  if (merchants.length === 0) {
    return (
      <div className="flex h-[420px] w-full items-center justify-center text-sm text-muted-foreground">
        No merchants within branch area.
      </div>
    )
  }

  if (!token || tokenError) {
    return (
      <div className="flex h-[420px] w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center">
        <div className="text-sm font-medium">Mapbox token missing or invalid</div>
        <p className="max-w-md text-xs text-muted-foreground">
          {tokenError ??
            "Add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN to .env.local, then restart the dev server to load the map."}
        </p>
        <code className="mt-1 rounded bg-muted px-2 py-1 font-mono text-[11px] text-muted-foreground">
          NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.eyJ...
        </code>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="h-[420px] w-full overflow-hidden rounded-lg border border-border" />
  )
}
