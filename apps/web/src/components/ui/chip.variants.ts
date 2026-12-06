import { cva } from "class-variance-authority";

export const chipVariants = cva(
  "inline-flex items-center justify-center font-medium border leading-none select-none transition-colors duration-150 whitespace-nowrap",
  {
    variants: {
      variant: {
        neutral:
          "bg-[#ece9df] text-[#474642] border-[#141413]/15 dark:bg-[#23262d] dark:text-[#c6c3b8] dark:border-[#e5e1d5]/15",
        blue: "bg-[#f5b700]/20 text-[#5c4300] border-[#d99b00]/40 dark:bg-[#f5c438]/15 dark:text-[#f5c438] dark:border-[#f5c438]/35",
        green:
          "bg-emerald-500/12 text-emerald-900 border-emerald-600/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/35",
        amber:
          "bg-[#f5b700]/22 text-[#141413] border-[#141413]/30 dark:bg-[#f5c438]/20 dark:text-[#f5c438] dark:border-[#f5c438]/40",
        teal: "bg-teal-500/12 text-teal-900 border-teal-600/30 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/35",
        red: "bg-red-500/12 text-red-900 border-red-600/30 dark:bg-red-500/15 dark:text-rose-300 dark:border-rose-400/35",
        indigo:
          "bg-indigo-500/12 text-indigo-900 border-indigo-600/30 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/35",
      },
      size: {
        xs: "px-2 py-1 text-[11px] gap-1 rounded-md",
        sm: "px-2.5 py-1 text-xs gap-1.5 rounded-md",
        md: "px-3 py-1.5 text-xs gap-1.5 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "neutral",
      size: "sm",
    },
  },
);
