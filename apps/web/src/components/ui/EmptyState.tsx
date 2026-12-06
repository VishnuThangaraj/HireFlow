import * as React from "react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-6 bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 shadow-[3px_3px_0_0_rgba(20,20,19,0.1)] dark:shadow-[3px_3px_0_0_rgba(0,0,0,0.4)]",
        className,
      )}
    >
      {icon && (
        <div className="w-13 h-13 rounded-xl bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-bold text-[#141413] dark:text-[#f2f0e8]">
        {title}
      </h3>
      <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
