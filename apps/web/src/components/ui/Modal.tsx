import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  description?: string;
  maxWidthClass?: string;
  maxHeightClass?: string;
  bodyClassName?: string;
  hideScrollbar?: boolean;
  showCloseButton?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  description,
  maxWidthClass = "max-w-2xl",
  maxHeightClass = "max-h-[90vh]",
  bodyClassName,
  hideScrollbar = false,
  showCloseButton = true,
  footer,
  children,
}) => {
  const resolvedSubtitle = subtitle ?? description;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/55 dark:bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "hf-modal-title" : undefined}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={cn(
          "w-full bg-[#ffffff] dark:bg-[#1b1d22] rounded-[16px] border-2 border-[#141413] dark:border-[#e5e1d5]/70 shadow-[6px_6px_0_0_#141413] dark:shadow-[6px_6px_0_0_#070809] overflow-hidden flex flex-col",
          maxHeightClass,
          maxWidthClass,
        )}
      >
        {(title || resolvedSubtitle) && (
          <div className="flex items-start justify-between gap-4 px-6 py-4.5 border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 bg-[#ece9df]/55 dark:bg-[#181a1f] shrink-0">
            <div className="min-w-0">
              {title && (
                <h2
                  id="hf-modal-title"
                  className="text-lg font-bold text-[#141413] dark:text-[#f2f0e8] tracking-tight"
                >
                  {title}
                </h2>
              )}
              {resolvedSubtitle && (
                <p className="text-xs text-[#474642] dark:text-[#c6c3b8] mt-1">
                  {resolvedSubtitle}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 rounded-lg border border-transparent hover:border-[#141413]/25 dark:hover:border-[#e5e1d5]/25 text-[#474642] hover:text-[#141413] dark:text-[#c6c3b8] dark:hover:text-[#f2f0e8] hover:bg-[#f5b700]/20 transition-colors cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            )}
          </div>
        )}

        <div
          className={cn(
            "overflow-y-auto p-6 flex-1",
            hideScrollbar
              ? "scrollbar-none [&::-webkit-scrollbar]:hidden"
              : "hf-scrollbar",
            bodyClassName,
          )}
        >
          {children}
        </div>

        {footer && (
          <div className="px-6 py-4 border-t-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 bg-[#ece9df]/55 dark:bg-[#181a1f] flex items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
