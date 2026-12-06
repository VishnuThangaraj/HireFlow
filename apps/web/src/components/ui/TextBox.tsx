import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextBoxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: React.ReactNode;
  helperText?: React.ReactNode;
  error?: boolean;
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
  size?: "sm" | "md";
  containerClassName?: string;
}

export const TextBox = React.forwardRef<HTMLInputElement, TextBoxProps>(
  (
    {
      id: externalId,
      className,
      containerClassName,
      label,
      helperText,
      error = false,
      startAdornment,
      endAdornment,
      size = "md",
      required = false,
      disabled = false,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const id = externalId || generatedId;
    const helperTextId = helperText ? `${id}-helper` : undefined;

    return (
      <div className={cn("flex flex-col text-left w-full", containerClassName)}>
        {label && (
          <label
            htmlFor={id}
            className={cn(
              "text-xs font-semibold mb-1.5 select-none transition-colors",
              error
                ? "text-red-700 dark:text-rose-400"
                : "text-[#141413] dark:text-[#f2f0e8]",
              disabled && "opacity-60",
            )}
          >
            {label}
            {required && (
              <span className="text-red-600 ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center w-full">
          {startAdornment && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-[#5c5a54] dark:text-[#9e9b91]">
              {startAdornment}
            </div>
          )}

          <input
            ref={ref}
            id={id}
            disabled={disabled}
            required={required}
            aria-invalid={error || undefined}
            aria-describedby={helperTextId}
            className={cn(
              "w-full bg-white dark:bg-[#181a1f] text-[#141413] dark:text-[#f2f0e8] placeholder:text-[#5c5a54]/70 dark:placeholder:text-[#9e9b91]/70 border-[1.5px] rounded-[10px] transition-all duration-150 outline-none",
              size === "sm" ? "h-9.5 text-xs px-3" : "h-11 text-sm px-3.5",
              startAdornment && (size === "sm" ? "pl-9" : "pl-10"),
              endAdornment && (size === "sm" ? "pr-9" : "pr-10"),
              error
                ? "border-red-600 focus:border-red-600 focus:ring-3 focus:ring-red-500/20"
                : "border-[#141413]/25 dark:border-[#e5e1d5]/25 hover:border-[#141413]/50 dark:hover:border-[#e5e1d5]/50 focus:border-[#141413] dark:focus:border-[#f5c438] focus:ring-3 focus:ring-[#f5b700]/35 dark:focus:ring-[#f5c438]/25",
              disabled &&
                "opacity-60 cursor-not-allowed bg-[#ece9df] dark:bg-[#131417]",
              className,
            )}
            {...props}
          />

          {endAdornment && (
            <div className="absolute right-3 flex items-center text-[#5c5a54] dark:text-[#9e9b91]">
              {endAdornment}
            </div>
          )}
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

TextBox.displayName = "TextBox";
