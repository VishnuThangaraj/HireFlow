import { Link } from "react-router-dom";
import { ArrowRight, ChevronRight, History } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { CompanyAvatar } from "@/modules/applications/components/CompanyAvatar";
import { formatRelativeTime } from "@/modules/applications/utils/date.utils";
import type { RecentActivityItem } from "../types/dashboard.types";

interface RecentActivityCardProps {
  activities: RecentActivityItem[];
  isLoading?: boolean;
}

export function RecentActivityCard({
  activities,
  isLoading = false,
}: RecentActivityCardProps) {
  return (
    <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/45 dark:bg-[#181a1f]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#f5b700]/25 dark:bg-[#f5c438]/20 text-[#141413] dark:text-[#f5c438] border-[1.5px] border-[#141413]/40 dark:border-[#f5c438]/40 flex items-center justify-center">
            <History size={17} />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#141413] dark:text-[#f2f0e8]">
              Recent Status Activity
            </h2>
            <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
              Chronological audit log across your applications
            </p>
          </div>
        </div>

        <Link
          to="/activity"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] dark:text-[#f5c438] px-2.5 py-1.5 rounded-lg hover:bg-[#f5b700]/20 dark:hover:bg-[#f5c438]/15 transition-colors"
        >
          <span>View all</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      <div className="p-5 sm:p-6">
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={`act-skel-${i}`}
                className="h-14 rounded-xl bg-[#ece9df] dark:bg-[#23262d]"
              />
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] text-[#5c5a54] dark:text-[#9e9b91] flex items-center justify-center mx-auto">
              <History size={20} />
            </div>
            <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
              No status activity yet
            </p>
            <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91]">
              Every application you add or update will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#141413]/10 dark:divide-[#e5e1d5]/10">
            {activities.slice(0, 10).map((item) => (
              <Link
                key={item.id}
                to={`/applications/${item.applicationId}`}
                className="group flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-3 -mx-3 rounded-xl hover:bg-[#f6f4ed] dark:hover:bg-[#23262d] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CompanyAvatar
                    company={item.company}
                    companyWebsite={item.companyWebsite}
                    size="sm"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] group-hover:underline underline-offset-2 truncate">
                        {item.company}
                      </span>
                      <span className="text-xs text-[#5c5a54] dark:text-[#9e9b91] truncate">
                        — {item.jobTitle}
                      </span>
                    </div>

                    {item.note && (
                      <p className="text-xs text-[#474642] dark:text-[#c6c3b8] line-clamp-1">
                        &ldquo;{item.note}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="flex items-center gap-1.5">
                    {item.fromStatus && (
                      <>
                        <StatusBadge status={item.fromStatus} size="xs" />
                        <ArrowRight
                          size={12}
                          className="text-[#5c5a54] dark:text-[#9e9b91]"
                          aria-hidden="true"
                        />
                      </>
                    )}
                    <StatusBadge status={item.toStatus} size="xs" />
                  </div>

                  <span className="font-mono-label text-[11px] text-[#5c5a54] dark:text-[#9e9b91] whitespace-nowrap w-20 text-right">
                    {formatRelativeTime(item.changedAt)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
