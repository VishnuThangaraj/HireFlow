import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./Modal";
import { Button } from "./Button";

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  destructive?: boolean;
  icon?: React.ReactNode;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  isLoading = false,
  destructive = true,
  icon,
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidthClass="max-w-md">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3.5">
          <div
            className={
              destructive
                ? "w-10 h-10 rounded-xl bg-red-500/15 border border-red-600/30 text-red-700 dark:text-rose-400 flex items-center justify-center shrink-0"
                : "w-10 h-10 rounded-xl bg-[#f5b700]/25 border border-[#141413]/25 text-[#141413] dark:text-[#f5c438] flex items-center justify-center shrink-0"
            }
          >
            {icon ?? <AlertTriangle size={20} />}
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8]">
              {title}
            </h3>
            <p className="text-sm text-[#474642] dark:text-[#c6c3b8] leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={isLoading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? "red-dark" : "primary-blue"}
            size="sm"
            onClick={onConfirm}
            loading={isLoading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
