import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToastStore } from "./toast.store";

export const ToastViewport: React.FC = () => {
  const { toasts, dismissToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-20 md:bottom-5 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((item) => {
        const Icon =
          item.variant === "success"
            ? CheckCircle2
            : item.variant === "error"
              ? AlertCircle
              : Info;

        return (
          <div
            key={item.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl border-[1.5px] border-[#141413] dark:border-[#e5e1d5]/60 bg-[#ffffff] dark:bg-[#1b1d22] text-[#141413] dark:text-[#f2f0e8] shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] transition-all",
              item.variant === "success" && "border-l-[5px] border-l-[#15803d]",
              item.variant === "error" && "border-l-[5px] border-l-[#dc2626]",
              item.variant === "info" && "border-l-[5px] border-l-[#f5b700]",
            )}
          >
            <Icon
              size={18}
              className={cn(
                "shrink-0 mt-0.5",
                item.variant === "success" && "text-[#15803d] dark:text-emerald-400",
                item.variant === "error" && "text-[#dc2626] dark:text-rose-400",
                item.variant === "info" && "text-[#d99b00] dark:text-[#f5c438]",
              )}
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-semibold leading-snug">
                {item.message}
              </p>
              {item.description && (
                <p className="text-xs text-[#474642] dark:text-[#c6c3b8] mt-0.5 truncate">
                  {item.description}
                </p>
              )}
              {item.actionLabel && item.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAction?.();
                    dismissToast(item.id);
                  }}
                  className="mt-1 text-xs font-bold text-[#141413] dark:text-[#f5c438] underline underline-offset-2 cursor-pointer"
                >
                  {item.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Dismiss notification"
              className="p-1 rounded-md text-[#5c5a54] hover:text-[#141413] dark:text-[#9e9b91] dark:hover:text-[#f2f0e8] hover:bg-[#ece9df] dark:hover:bg-[#23262d] transition-colors cursor-pointer shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const ToastContainer = ToastViewport;
export default ToastViewport;
