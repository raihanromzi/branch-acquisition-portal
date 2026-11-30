import { Badge } from "@/components/reui/badge"
import type { HealthStatus } from "@/src/types/edc"

const STATUS_CONFIG: Record<
  HealthStatus,
  { label: string; variant: "destructive-light" | "warning-light" | "success-light" }
> = {
  RED: { label: "Needs Visit", variant: "destructive-light" },
  YELLOW: { label: "Watchlist", variant: "warning-light" },
  GREEN: { label: "Healthy", variant: "success-light" },
}

export function EdcStatusBadge({ status }: { status: HealthStatus }) {
  const config = STATUS_CONFIG[status] ?? STATUS_CONFIG.GREEN
  return <Badge variant={config.variant}>{config.label}</Badge>
}
