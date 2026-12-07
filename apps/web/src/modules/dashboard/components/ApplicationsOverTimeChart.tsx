import { CalendarRange } from "lucide-react";
import { WORK_TYPES, type WorkType } from "@hireflow/shared";
import { Chip } from "@/components/ui";
import type { TimelineBucketItem } from "../types/dashboard.types";

interface ApplicationsOverTimeChartProps {
  buckets: TimelineBucketItem[];
  countsByWorkType: Record<WorkType, number>;
  isLoading?: boolean;
}

export function ApplicationsOverTimeChart({
  buckets,
  countsByWorkType,
  isLoading = false,
}: ApplicationsOverTimeChartProps) {
  const maxVal = Math.max(1, ...buckets.map((b) => b.count));
  const totalInWindow = buckets.reduce((sum, b) => sum + b.count, 0);

  return (
    <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] flex flex-col overflow-hidden h-full">
      <div className="flex items-center justify-between px-5 py-4 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/45 dark:bg-[#181a1f]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center">
            <CalendarRange size={17} />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#141413] dark:text-[#f2f0e8]">
              Weekly Velocity
            </h2>
            <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
              Applications submitted over the last 8 weeks
            </p>
          </div>
        </div>

        <span className="font-mono-label text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#f5b700]/25 dark:bg-[#f5c438]/20 text-[#141413] dark:text-[#f5c438] border border-[#141413]/25 dark:border-[#f5c438]/40">
          {totalInWindow} / 8 WKS
        </span>
      </div>

      <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-6">
        {isLoading ? (
          <div className="h-52 rounded-xl bg-[#ece9df] dark:bg-[#23262d] animate-pulse" />
        ) : (
          <>
            <div
              role="img"
              aria-label={`Weekly applications chart: ${buckets
                .map((b) => `${b.label}: ${b.count}`)
                .join(", ")}`}
              className="w-full pt-3 flex-1 flex flex-col"
            >
              <div className="grid grid-cols-8 gap-2 sm:gap-3 items-end flex-1 min-h-44 border-b-2 border-[#141413]/25 dark:border-[#e5e1d5]/25 pb-2">
                {buckets.map((bucket) => {
                  const heightPct =
                    bucket.count === 0
                      ? 4
                      : Math.max(14, Math.round((bucket.count / maxVal) * 84));

                  return (
                    <div
                      key={bucket.weekStart}
                      className="flex flex-col items-center justify-end h-full group"
                    >
                      <div className="w-full max-w-10 h-full flex flex-col items-center justify-end gap-1.5">
                        {bucket.count > 0 && (
                          <span className="font-mono-label text-[11px] font-bold text-[#141413] dark:text-[#f2f0e8] tabular-nums leading-none">
                            {bucket.count}
                          </span>
                        )}
                        <div
                          title={`Week of ${bucket.label}: ${bucket.count} application${
                            bucket.count === 1 ? "" : "s"
                          }`}
                          style={{ height: `${heightPct}%` }}
                          className={`w-full rounded-t-md transition-all duration-300 ${
                            bucket.count > 0
                              ? "bg-[#f5b700] dark:bg-[#f5c438] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_0_0_0_#141413] dark:shadow-[2px_0_0_0_#070809] group-hover:bg-[#e2a800] dark:group-hover:bg-[#f7cf59]"
                              : "bg-[#ece9df] dark:bg-[#23262d]"
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-8 gap-2 sm:gap-3 pt-2.5">
                {buckets.map((bucket) => (
                  <div
                    key={`${bucket.weekStart}-label`}
                    className="font-mono-label text-center text-[10px] font-medium text-[#5c5a54] dark:text-[#9e9b91] truncate"
                  >
                    {bucket.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-label text-[11px] uppercase tracking-wider text-[#5c5a54] dark:text-[#9e9b91]">
                Work mode mix
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {WORK_TYPES.map((wt) => (
                  <Chip key={wt.key} variant="neutral" size="xs">
                    {wt.label}: {countsByWorkType[wt.key] ?? 0}
                  </Chip>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
