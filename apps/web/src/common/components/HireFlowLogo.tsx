import React from "react";
import { cn } from "@/lib/utils";

interface HireFlowLogoProps {
  className?: string;
  iconSize?: number;
  size?: number;
  showWordmark?: boolean;
}

export const HireFlowLogo: React.FC<HireFlowLogoProps> = ({
  className,
  iconSize,
  size = 34,
  showWordmark = true,
}) => {
  const resolvedSize = iconSize ?? size;
  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        style={{ width: resolvedSize, height: resolvedSize }}
        className="grid place-items-center rounded-[9px] bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] font-bold text-xs tracking-tight shrink-0"
        aria-hidden="true"
      >
        HF
      </span>
      {showWordmark && (
        <span className="inline-flex items-center gap-2">
          <span className="text-[19px] font-bold tracking-[-0.03em] text-[#141413] dark:text-[#f2f0e8] leading-none">
            HireFlow
          </span>
          <span className="hidden sm:inline-block font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] px-1.5 py-0.5 rounded bg-[#ece9df] dark:bg-[#23262d] text-[#474642] dark:text-[#c6c3b8] border border-[#141413]/15 dark:border-[#e5e1d5]/15">
            Tracker
          </span>
        </span>
      )}
    </span>
  );
};

export default HireFlowLogo;
