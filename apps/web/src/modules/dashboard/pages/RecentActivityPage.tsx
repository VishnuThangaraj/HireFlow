import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Filter,
  History,
  Plus,
  Search,
  X,
} from "lucide-react";
import { APPLICATION_STATUSES } from "@hireflow/shared";
import {
  Button,
  EmptyState,
  ErrorState,
  SelectField,
  StatusBadge,
  TextBox,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { CompanyAvatar } from "@/modules/applications/components/CompanyAvatar";
import { formatRelativeTime } from "@/modules/applications/utils/date.utils";
import { useRecentActivity } from "../hooks/use-dashboard.hooks";

export function RecentActivityPage() {
  const {
    data: activities = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useRecentActivity();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  const scrollRef = useRef<HTMLDivElement>(null);

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter || dateFrom || dateTo,
  );

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setDateFrom("");
    setDateTo("");
  };

  const filteredActivities = useMemo(() => {
    const q = search.trim().toLowerCase();
    const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;

    const result = activities.filter((item) => {
      if (statusFilter && item.toStatus !== statusFilter) {
        return false;
      }

      if (fromMs !== null || toMs !== null) {
        const changedMs = new Date(item.changedAt).getTime();
        if (fromMs !== null && changedMs < fromMs) return false;
        if (toMs !== null && changedMs > toMs) return false;
      }

      if (!q) return true;

      return (
        item.company.toLowerCase().includes(q) ||
        item.jobTitle.toLowerCase().includes(q) ||
        (item.note?.toLowerCase().includes(q) ?? false) ||
        item.toStatus.toLowerCase().includes(q) ||
        (item.fromStatus?.toLowerCase().includes(q) ?? false)
      );
    });

    if (sortOrder === "asc") {
      return [...result].reverse();
    }

    return result;
  }, [activities, search, statusFilter, dateFrom, dateTo, sortOrder]);

  const virtualizer = useVirtualizer({
    count: filteredActivities.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 68,
    overscan: 8,
  });

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">02 / Activity Audit Log</div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
                Recent Activity
              </h1>
              {!isLoading && (
                <span className="font-mono-label px-2.5 py-0.5 rounded-md bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] text-xs font-bold">
                  {filteredActivities.length}
                </span>
              )}
            </div>
            <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
              Search, filter, and review every chronological status transition
              across your applications.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" asChild>
              <Link to="/dashboard">
                <ArrowLeft size={15} />
                <span>Dashboard</span>
              </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link to="/applications">
                <Briefcase size={15} />
                <span>Applications</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Filters & Sorting Card */}
      <section
        aria-label="Filter and sort recent activity"
        className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 sm:p-5 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-5">
            <TextBox
              label="Search"
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Company, role, note, status..."
              startAdornment={<Search size={15} />}
            />
          </div>

          <div className="lg:col-span-3">
            <SelectField
              label="Status"
              size="sm"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="All statuses"
              options={APPLICATION_STATUSES.map((s) => ({
                value: s.key,
                label: s.label,
              }))}
            />
          </div>

          <div className="lg:col-span-2">
            <TextBox
              label="From date"
              type="date"
              size="sm"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <TextBox
              label="To date"
              type="date"
              size="sm"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12">
          <div className="flex items-center gap-2 text-xs text-[#474642] dark:text-[#c6c3b8]">
            <Filter size={13} />
            <span className="font-mono-label">
              {hasActiveFilters
                ? `${filteredActivities.length} FILTERED EVENT${filteredActivities.length === 1 ? "" : "S"}`
                : `${filteredActivities.length} TOTAL EVENT${filteredActivities.length === 1 ? "" : "S"}`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-md bg-[#f5b700]/25 hover:bg-[#f5b700]/40 text-[#141413] dark:text-[#f5c438] border border-[#141413]/20 dark:border-[#f5c438]/30 font-semibold cursor-pointer transition-colors"
              >
                <X size={12} />
                <span>Clear</span>
              </button>
            )}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
            }
            aria-label={`Sort order: ${sortOrder === "desc" ? "newest first" : "oldest first"}`}
            title={`Toggle sort direction (currently ${sortOrder === "desc" ? "newest first" : "oldest first"})`}
            className="rounded-[10px] h-9.5 px-3"
          >
            <ArrowDownUp size={14} />
            <span className="font-mono-label text-[11px] uppercase">
              {sortOrder === "desc" ? "Newest" : "Oldest"}
            </span>
          </Button>
        </div>
      </section>

      {/* Content */}
      {isLoading ? (
        <div className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 p-5 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={`act-page-skel-${i}`}
              className="h-14 rounded-xl bg-[#ece9df] dark:bg-[#23262d] animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load activity log"
          description={extractApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : filteredActivities.length === 0 ? (
        <EmptyState
          icon={<History size={24} />}
          title={
            hasActiveFilters
              ? "No matching activity"
              : "No status activity yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search or clearing one or more filters."
              : "Add your first job application to start tracking interview rounds and status history."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary-blue" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            ) : (
              <Button variant="primary-blue" size="md" asChild>
                <Link to="/applications/new" state={{ from: "/activity" }}>
                  <Plus size={16} strokeWidth={2.4} />
                  <span>Add your first application</span>
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
          <div
            ref={scrollRef}
            className="max-h-[680px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-5 sm:px-6 py-2"
          >
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: "100%",
                position: "relative",
              }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const item = filteredActivities[virtualRow.index];
                return (
                  <div
                    key={item.id}
                    data-index={virtualRow.index}
                    ref={virtualizer.measureElement}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                    className="border-b border-[#141413]/10 dark:border-[#e5e1d5]/10 last:border-b-0"
                  >
                    <Link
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
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default RecentActivityPage;
