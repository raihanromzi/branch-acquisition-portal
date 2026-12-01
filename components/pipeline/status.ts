import type { BadgeProps } from "@/components/reui/badge"
import type { PipelineStatus } from "@/src/types/entities"

export const STATUS_BADGE_VARIANT: Record<PipelineStatus, BadgeProps["variant"]> = {
  VISIT_CALL: "info-light",
  ON_PROGRESS: "warning-light",
  WON: "success-light",
  DECLINED: "destructive-light",
}
