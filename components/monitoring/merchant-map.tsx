"use client"

import mapboxgl from "mapbox-gl"
import "mapbox-gl/dist/mapbox-gl.css"
import { useEffect, useRef, useState } from "react"

export interface MapPoint {
  id: string
  latitude: number
  longitude: number
  label: string
  /** CSS color used for the marker fill. */
  color: string
  /** Draws the marker larger, for points that need attention. */
  emphasis?: boolean
}

// ponytail: simple grid clustering; swap for mapbox-gl GeoJSON source clustering if points grow past hundreds per branch.
function cell(point: MapPoint, zoom: number) {
  const scale = 2 ** Math.max(0, 12 - zoom)
  return `${Math.round(point.latitude / (0.01 * scale))}:${Math.round(point.longitude / (0.01 * scale))}`
}

function makePointMarker(point: MapPoint, active: boolean, map: mapboxgl.Map, onSelect: (id: string) => void) {
  const element = document.createElement("button")
  const size = active ? 18 : point.emphasis ? 14 : 10
  element.type = "button"
  element.setAttribute("aria-label", point.label)
  element.className = "cursor-pointer rounded-full border-2 border-background focus:outline-none"
  element.style.cssText = `width:${size}px;height:${size}px;background:${point.color};${active ? "box-shadow:0 0 0 4px color-mix(in srgb, var(--primary) 30%, transparent)" : ""}`

  const popup = new mapboxgl.Popup({ closeButton: false, offset: 10, className: "text-xs" })
    .setLngLat([point.longitude, point.latitude])
    .setText(point.label)

  element.addEventListener("mouseenter", () => popup.addTo(map))
  element.addEventListener("mouseleave", () => popup.remove())
  element.addEventListener("click", (event) => {
    event.stopPropagation()
    popup.remove()
    onSelect(point.id)
  })
  return new mapboxgl.Marker({ element, anchor: "center" }).setLngLat([point.longitude, point.latitude])
}

function makeClusterMarker({
  count,
  hasEmphasis,
  latitude,
  longitude,
  zoom,
  map,
}: {
  count: number
  hasEmphasis: boolean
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
  element.style.cssText = `width:28px;height:28px;background:${hasEmphasis ? "var(--destructive)" : "var(--primary)"};color:var(--primary-foreground)`
  element.addEventListener("click", (event) => {
    event.stopPropagation()
    map.easeTo({ center: [longitude, latitude], zoom: Math.min(zoom + 2, 16) })
  })
  return new mapboxgl.Marker({ element, anchor: "center" }).setLngLat([longitude, latitude])
}

export function MerchantMap({
  points,
  activePointId,
  onSelect,
  heightClassName = "h-[420px]",
}: {
  points: MapPoint[]
  activePointId?: string | null
  onSelect: (id: string) => void
  heightClassName?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  const popupRef = useRef<mapboxgl.Popup | null>(null)
  // Read by the marker build below. A ref keeps a selection change from rebuilding the whole map.
  const activePointRef = useRef(activePointId)
  useEffect(() => {
    activePointRef.current = activePointId
  }, [activePointId])
  const [tokenError, setTokenError] = useState<string | null>(null)

  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim()

  useEffect(() => {
    if (!token || !containerRef.current || points.length === 0) return

    mapboxgl.accessToken = token
    setTokenError(null)

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [points[0].longitude, points[0].latitude],
      zoom: 13,
    })

    const withCoords = points
    if (withCoords.length > 1) {
      const bounds = new mapboxgl.LngLatBounds(
        [withCoords[0].longitude, withCoords[0].latitude],
        [withCoords[0].longitude, withCoords[0].latitude],
      )
      for (const point of withCoords) bounds.extend([point.longitude, point.latitude])
      map.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 })
    }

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
        for (const point of points) {
          markersRef.current.push(makePointMarker(point, activePointRef.current === point.id, map, onSelect).addTo(map))
        }
        return
      }

      const groups = new Map<string, MapPoint[]>()
      for (const point of points) {
        const key = cell(point, zoom)
        groups.set(key, [...(groups.get(key) ?? []), point])
      }
      for (const group of groups.values()) {
        if (group.length === 1) {
          markersRef.current.push(makePointMarker(group[0], activePointRef.current === group[0].id, map, onSelect).addTo(map))
          continue
        }
        const latitude = group.reduce((sum, item) => sum + item.latitude, 0) / group.length
        const longitude = group.reduce((sum, item) => sum + item.longitude, 0) / group.length
        markersRef.current.push(
          makeClusterMarker({
            count: group.length,
            hasEmphasis: group.some((item) => item.emphasis),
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
      popupRef.current?.remove()
      markersRef.current.forEach((marker) => marker.remove())
      markersRef.current = []
      map.remove()
      mapRef.current = null
    }
  }, [token, points, onSelect])

  // Fly to and popup active point
  useEffect(() => {
    if (!mapRef.current || !activePointId) return
    const point = points.find((item) => item.id === activePointId)
    if (!point) return

    const map = mapRef.current
    popupRef.current?.remove()
    const popup = new mapboxgl.Popup({ closeButton: false, offset: 12, className: "text-xs" })
      .setLngLat([point.longitude, point.latitude])
      .setText(point.label)
    popup.addTo(map)
    popupRef.current = popup

    map.flyTo({ center: [point.longitude, point.latitude], zoom: 16, duration: 900 })
  }, [activePointId, points])

  if (points.length === 0) {
    return (
      <div className={`${heightClassName} flex w-full items-center justify-center text-sm text-muted-foreground`}>
        Tidak ada merchant pada area cabang ini.
      </div>
    )
  }

  if (!token || tokenError) {
    return (
      <div className={`${heightClassName} flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/30 p-6 text-center`}>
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
    <div ref={containerRef} className={`${heightClassName} w-full overflow-hidden rounded-lg border border-border`} />
  )
}
