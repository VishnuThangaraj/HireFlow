import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectFieldProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "size"> {
  label?: React.ReactNode;
  helperText?: React.ReactNode;
  error?: boolean;
  options: readonly SelectOption[];
  placeholder?: string;
  placeholderOption?: string;
  containerClassName?: string;
  size?: "sm" | "md";
  selectSize?: "sm" | "md";
}

export const SelectField = React.forwardRef<
  HTMLSelectElement,
  SelectFieldProps
>(
  (
    {
      id: externalId,
      label,
      helperText,
      error = false,
      options,
      placeholder,
      placeholderOption,
      containerClassName,
      className,
      required,
      disabled,
      size,
      selectSize,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const id = externalId || generatedId;
    const helperTextId = helperText ? `${id}-helper` : undefined;
    const resolvedSize = size ?? selectSize ?? "md";
    const resolvedPlaceholder = placeholder ?? placeholderOption;

    return (
      <div className={cn("flex flex-col text-left w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={id}
            className={cn(
              "text-xs font-semibold mb-1.5 select-none",
              error
                ? "text-red-700 dark:text-rose-400"
                : "text-[#141413] dark:text-[#f2f0e8]",
            )}
          >
            {label}
            {required && <span className="text-red-600 ml-0.5">*</span>}
          </label>
        )}

        <div className="relative">
          <select
            ref={ref}
            id={id}
            disabled={disabled}
            required={required}
            aria-invalid={error || undefined}
            aria-describedby={helperTextId}
            className={cn(
              "w-full appearance-none bg-white dark:bg-[#181a1f] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] rounded-[10px] pr-9 outline-none transition-all duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
              resolvedSize === "sm"
                ? "h-9.5 px-3 text-xs"
                : "h-11 px-3.5 text-sm",
              error
                ? "border-red-600 focus:border-red-600 focus:ring-3 focus:ring-red-500/20"
                : "border-[#141413]/25 dark:border-[#e5e1d5]/25 hover:border-[#141413]/50 dark:hover:border-[#e5e1d5]/50 focus:border-[#141413] dark:focus:border-[#f5c438] focus:ring-3 focus:ring-[#f5b700]/35 dark:focus:ring-[#f5c438]/25",
              className,
            )}
            {...props}
          >
            {resolvedPlaceholder && (
              <option value="">{resolvedPlaceholder}</option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5c5a54] dark:text-[#9e9b91] pointer-events-none"
          />
        </div>

        {helperText && (
          <p
            id={helperTextId}
            className={cn(
              "text-xs mt-1",
              error
                ? "text-red-700 dark:text-rose-400 font-medium"
                : "text-[#5c5a54] dark:text-[#9e9b91]",
            )}
          >
            {helperText}
          </p>
        )}
      </div>
    );
  },
);

SelectField.displayName = "SelectField";

export default SelectField;
