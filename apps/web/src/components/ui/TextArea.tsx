import * as React from "react";
import { cn } from "@/lib/utils";

export interface TextAreaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  helperText?: React.ReactNode;
  error?: boolean;
  containerClassName?: string;
}

export const TextArea = React.forwardRef<HTMLTextAreaElement, TextAreaProps>(
  (
    {
      id: externalId,
      className,
      containerClassName,
      label,
      helperText,
      error = false,
      required = false,
      disabled = false,
      rows = 3,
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

        <textarea
          ref={ref}
          id={id}
          rows={rows}
          disabled={disabled}
          required={required}
          aria-invalid={error || undefined}
          aria-describedby={helperTextId}
          className={cn(
            "w-full bg-white dark:bg-[#181a1f] text-[#141413] dark:text-[#f2f0e8] placeholder:text-[#5c5a54]/70 dark:placeholder:text-[#9e9b91]/70 border-[1.5px] rounded-[10px] p-3 text-sm transition-all duration-150 outline-none resize-y",
            error
              ? "border-red-600 focus:border-red-600 focus:ring-3 focus:ring-red-500/20"
              : "border-[#141413]/25 dark:border-[#e5e1d5]/25 hover:border-[#141413]/50 dark:hover:border-[#e5e1d5]/50 focus:border-[#141413] dark:focus:border-[#f5c438] focus:ring-3 focus:ring-[#f5b700]/35 dark:focus:ring-[#f5c438]/25",
            disabled &&
              "opacity-60 cursor-not-allowed bg-[#ece9df] dark:bg-[#131417]",
            className,
          )}
          {...props}
        />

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

TextArea.displayName = "TextArea";
