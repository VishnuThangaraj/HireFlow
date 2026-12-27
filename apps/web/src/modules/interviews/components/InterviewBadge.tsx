import { CalendarClock, ClipboardCheck } from "lucide-react";
import {
  getInterviewRoundTypeMeta,
  getInterviewStatusMeta,
  getScheduleEventTypeMeta,
  getScheduleStatusLabel,
  type InterviewRoundType,
  type InterviewStatus,
  type ScheduleEventType,
} from "@hireflow/shared";
import { cn } from "@/lib/utils";

interface ScheduleEventTypeBadgeProps {
  eventType: ScheduleEventType;
  size?: "xs" | "sm";
  className?: string;
}

export function ScheduleEventTypeBadge({
  eventType,
  size = "xs",
  className,
}: ScheduleEventTypeBadgeProps) {
  const meta = getScheduleEventTypeMeta(eventType);
  const Icon = eventType === "assessment" ? ClipboardCheck : CalendarClock;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-mono-label font-bold uppercase tracking-[0.06em] border leading-none whitespace-nowrap rounded-md",
        size === "xs" ? "px-2 py-1 text-[10px]" : "px-2.5 py-1 text-[11px]",
        meta.badgeClass,
        className,
      )}
    >
      <Icon size={size === "xs" ? 11 : 12} aria-hidden="true" />
      <span>{meta.shortLabel}</span>
    </span>
  );
}

interface InterviewStatusBadgeProps {
  status: InterviewStatus;
  eventType?: ScheduleEventType;
  size?: "xs" | "sm";
  className?: string;
}

export function InterviewStatusBadge({
  status,
  eventType = "interview",
  size = "xs",
  className,
}: InterviewStatusBadgeProps) {
  const meta = getInterviewStatusMeta(status);
  const label = getScheduleStatusLabel(status, eventType);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold border leading-none whitespace-nowrap rounded-md",
        size === "xs" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs",
        meta.badgeClass,
        className,
      )}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full shrink-0", meta.dotClass)}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}

interface InterviewRoundBadgeProps {
  roundType: InterviewRoundType;
  size?: "xs" | "sm";
  className?: string;
}

export function InterviewRoundBadge({
  roundType,
  size = "xs",
  className,
}: InterviewRoundBadgeProps) {
  const meta = getInterviewRoundTypeMeta(roundType);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold border leading-none whitespace-nowrap rounded-md",
        size === "xs" ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-xs",
        meta.badgeClass,
        className,
      )}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full shrink-0", meta.dotClass)}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
