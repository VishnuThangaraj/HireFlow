import {
  getInterviewRoundTypeMeta,
  getInterviewStatusMeta,
  type InterviewRoundType,
  type InterviewStatus,
} from "@hireflow/shared";
import { cn } from "@/lib/utils";

interface InterviewStatusBadgeProps {
  status: InterviewStatus;
  size?: "xs" | "sm";
  className?: string;
}

export function InterviewStatusBadge({
  status,
  size = "xs",
  className,
}: InterviewStatusBadgeProps) {
  const meta = getInterviewStatusMeta(status);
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
