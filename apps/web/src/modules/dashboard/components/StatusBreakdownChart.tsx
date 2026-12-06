import { Link } from "react-router-dom";
import { BarChart3, ChevronRight } from "lucide-react";
import { getStatusMeta } from "@hireflow/shared";
import { cn } from "@/lib/utils";
import type { StatusCountItem } from "../types/dashboard.types";

interface StatusBreakdownChartProps {
  counts: StatusCountItem[];
  totalApplications: number;
  isLoading?: boolean;
}

export function StatusBreakdownChart({
  counts,
  totalApplications,
  isLoading = false,
}: StatusBreakdownChartProps) {
  const maxCount = Math.max(1, ...counts.map((c) => c.count));

  return (
    <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] flex flex-col overflow-hidden h-full">
      <div className="flex items-center justify-between px-5 py-4 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/45 dark:bg-[#181a1f]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f5c438] border-[1.5px] border-[#141413]/40 dark:border-[#e5e1d5]/30 flex items-center justify-center">
            <BarChart3 size={17} />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#141413] dark:text-[#f2f0e8]">
              Pipeline Distribution
            </h2>
            <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
              Select any stage to filter applications
            </p>
          </div>
        </div>

        <Link
          to="/board"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] dark:text-[#f5c438] px-2.5 py-1.5 rounded-lg hover:bg-[#f5b700]/20 dark:hover:bg-[#f5c438]/15 transition-colors"
        >
          <span>Board</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      <div className="p-5 sm:p-6 flex-1">
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={`status-skel-${i}`}
                className="h-6 rounded-lg bg-[#ece9df] dark:bg-[#23262d]"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {counts.map((item) => {
              const meta = getStatusMeta(item.status);
              const barPct =
                item.count === 0 ? 0 : Math.max(7, (item.count / maxCount) * 100);
              const sharePct =
                totalApplications > 0
                  ? Math.round((item.count / totalApplications) * 100)
                  : 0;

              return (
                <Link
                  key={item.status}
                  to={`/applications?status=${item.status}`}
                  className="group flex items-center gap-3 py-1 px-2 -mx-2 rounded-lg hover:bg-[#f6f4ed] dark:hover:bg-[#23262d] transition-colors"
                >
                  <div className="w-34 shrink-0 flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        "w-2 h-2 rounded-full shrink-0",
                        meta.dotClass,
                      )}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-[#141413] dark:text-[#f2f0e8] truncate group-hover:underline underline-offset-2">
                      {item.label}
                    </span>
                  </div>

                  <div className="flex-1 h-2.5 rounded-md bg-[#ece9df] dark:bg-[#131417] border border-[#141413]/10 dark:border-[#e5e1d5]/10 overflow-hidden">
                    <div
                      className="h-full rounded-r-md transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: item.colorHex,
                      }}
                    />
                  </div>

                  <div className="w-18 text-right shrink-0 font-mono-label text-[11px] tabular-nums">
                    <span className="font-bold text-[#141413] dark:text-[#f2f0e8]">
                      {item.count}
                    </span>
                    <span className="text-[#5c5a54] dark:text-[#9e9b91] ml-1">
                      ({sharePct}%)
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
