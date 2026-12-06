import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/common/theme/useTheme";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  size?: number;
  className?: string;
}

export function ThemeToggle({ size = 16, className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to Paper (light)" : "Switch to Graphite (dark)"}
      className={cn(
        "w-9.5 h-9.5 grid place-items-center rounded-full bg-[#ffffff] dark:bg-[#1b1d22] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/60 hover:bg-[#f5b700]/20 dark:hover:bg-[#f5c438]/20 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[2px_2px_0_0_#141413] dark:hover:shadow-[2px_2px_0_0_#070809] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all duration-150 cursor-pointer shrink-0",
        className,
      )}
    >
      {isDark ? <Sun size={size} /> : <Moon size={size} />}
    </button>
  );
}
