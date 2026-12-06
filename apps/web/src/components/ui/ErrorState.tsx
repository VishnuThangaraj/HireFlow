import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "./Button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = "Unable to load data",
  description = "We ran into an unexpected error while loading your data. Please try again.",
  onRetry,
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center text-center py-12 px-6 bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-red-600/40 dark:border-rose-500/40 shadow-[3px_3px_0_0_rgba(220,38,38,0.18)]",
        className,
      )}
    >
      <div className="w-12 h-12 rounded-xl bg-red-500/15 border border-red-600/35 text-red-700 dark:text-rose-400 flex items-center justify-center mb-3.5">
        <AlertCircle size={22} />
      </div>
      <h3 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8]">
        {title}
      </h3>
      <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1 max-w-md">
        {description}
      </p>
      {onRetry && (
        <Button
          variant="secondary-blue"
          size="sm"
          onClick={onRetry}
          className="mt-4"
        >
          <RefreshCw size={14} />
          Retry
        </Button>
      )}
    </div>
  );
};

export default ErrorState;
