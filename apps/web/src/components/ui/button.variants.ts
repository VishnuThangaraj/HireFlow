import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap font-semibold transition-all duration-150 ease-out cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none select-none",
  {
    variants: {
      variant: {
        "primary-blue":
          "bg-[#f5b700] hover:bg-[#e5ab00] text-[#141413] border-[1.5px] border-[#141413] shadow-[2px_2px_0_0_#141413] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_#141413] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:bg-[#f5c438] dark:hover:bg-[#f7cf59] dark:text-[#131417] dark:border-[#e5e1d5] dark:shadow-[2px_2px_0_0_#070809] dark:hover:shadow-[3px_3px_0_0_#070809]",
        "secondary-blue":
          "bg-[#ffffff] hover:bg-[#f5b700]/15 text-[#141413] border-[1.5px] border-[#141413] shadow-[2px_2px_0_0_#141413] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_#141413] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:bg-[#1b1d22] dark:text-[#f2f0e8] dark:border-[#e5e1d5]/70 dark:hover:bg-[#f5c438]/15 dark:shadow-[2px_2px_0_0_#070809]",
        "tonal-blue":
          "bg-[#f5b700]/22 hover:bg-[#f5b700]/35 text-[#141413] border-[1.5px] border-[#141413] shadow-[2px_2px_0_0_#141413] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:bg-[#f5c438]/20 dark:hover:bg-[#f5c438]/30 dark:text-[#f5c438] dark:border-[#f5c438]/60 dark:shadow-[2px_2px_0_0_#070809]",
        secondary:
          "bg-[#ffffff] hover:bg-[#ece9df] text-[#141413] border-[1.5px] border-[#141413]/25 hover:border-[#141413] shadow-2xs dark:bg-[#1b1d22] dark:text-[#f2f0e8] dark:border-[#e5e1d5]/20 dark:hover:border-[#e5e1d5]/50 dark:hover:bg-[#23262d]",
        "transparent-pure":
          "text-[#141413] hover:text-[#141413] bg-transparent hover:bg-[#f5b700]/20 dark:text-[#f5c438] dark:hover:bg-[#f5c438]/15 border-0 shadow-none",
        ghost:
          "text-[#474642] hover:text-[#141413] bg-transparent hover:bg-[#ece9df] dark:text-[#c6c3b8] dark:hover:text-[#f2f0e8] dark:hover:bg-[#23262d] border-0",
        red:
          "text-[#b91c1c] dark:text-rose-300 bg-[#ffffff] dark:bg-[#1b1d22] hover:bg-red-50 dark:hover:bg-red-950/40 border-[1.5px] border-red-600/40 hover:border-red-600",
        "red-dark":
          "text-white bg-[#dc2626] hover:bg-[#b91c1c] border-[1.5px] border-[#141413] shadow-[2px_2px_0_0_#141413] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none dark:border-[#e5e1d5]/80 dark:shadow-[2px_2px_0_0_#070809]",
        empty: "",
      },
      size: {
        xs: "px-2.5 py-1.5 text-xs leading-none rounded-lg gap-1.5",
        sm: "px-3.5 py-2 text-xs sm:text-sm leading-none rounded-lg gap-1.5",
        md: "px-4.5 py-2.5 text-sm leading-none rounded-lg gap-2",
        lg: "px-6 py-3 text-sm sm:text-base leading-none rounded-xl gap-2",
        compose: "h-11 px-4 text-sm rounded-xl gap-2",
      },
    },
    defaultVariants: {
      variant: "primary-blue",
      size: "md",
    },
  },
);
