import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface CheckboxProps {
  id?: string;
  label: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function Checkbox({
  id: externalId,
  label,
  checked,
  onCheckedChange,
  disabled = false,
  className,
}: CheckboxProps) {
  const generatedId = React.useId();
  const id = externalId || generatedId;

  return (
    <label
      htmlFor={id}
      className={cn(
        "inline-flex items-center gap-2.5 text-sm text-[#474642] dark:text-[#c6c3b8] select-none cursor-pointer",
        disabled && "opacity-60 cursor-not-allowed",
        className,
      )}
    >
      <span className="relative flex items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onCheckedChange(e.target.checked)}
          className="sr-only peer"
        />
        <span
          className={cn(
            "w-4.5 h-4.5 rounded-[5px] border-[1.5px] flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#f5b700]/60",
            checked
              ? "bg-[#f5b700] border-[#141413] text-[#141413] dark:bg-[#f5c438] dark:border-[#e5e1d5] dark:text-[#131417]"
              : "bg-white dark:bg-[#181a1f] border-[#141413]/40 dark:border-[#e5e1d5]/40",
          )}
        >
          {checked && <Check size={12} strokeWidth={3} />}
        </span>
      </span>
      <span>{label}</span>
    </label>
  );
}
