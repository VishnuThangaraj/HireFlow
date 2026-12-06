import { getStatusMeta, type ApplicationStatus } from "@hireflow/shared";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: ApplicationStatus;
  size?: "xs" | "sm" | "md";
  className?: string;
}

export function StatusBadge({
  status,
  size = "sm",
  className,
}: StatusBadgeProps) {
  const meta = getStatusMeta(status);

  const sizeClass =
    size === "xs"
      ? "px-2 py-0.5 text-[11px] gap-1.5"
      : size === "md"
        ? "px-3 py-1.5 text-xs gap-2"
        : "px-2.5 py-1 text-xs gap-1.5";

  return (
    <span
      className={cn(
        "inline-flex items-center font-semibold border rounded-md leading-none whitespace-nowrap select-none",
        sizeClass,
        meta.badgeClass,
        className,
      )}
      title={meta.description}
    >
      <span
        className={cn("w-1.5 h-1.5 rounded-full shrink-0", meta.dotClass)}
        aria-hidden="true"
      />
      <span>{meta.label}</span>
    </span>
  );
}
