import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Briefcase,
  Building2,
  Columns3,
  ExternalLink,
  GitCommitHorizontal,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  WORK_TYPE_LABELS,
  type ApplicationSortField,
  type WorkType,
} from "@hireflow/shared";
import {
  Button,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  StatusBadge,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import {
  useApplicationsList,
  useDeleteApplication,
} from "../hooks/use-applications.hooks";
import type { JobApplication } from "../types/application.types";
import { StatusUpdateModal } from "../components/StatusUpdateModal";
import { CompanyAvatar } from "../components/CompanyAvatar";
import { ApplicationsFilterCard } from "../components/ApplicationsFilterCard";
import { ApplicationsKpiStrip } from "../components/ApplicationsKpiStrip";
import { formatRelativeTime, formatShortDate } from "../utils/date.utils";

export function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const statusFilter = searchParams.get("status") || "";

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [workTypeFilter, setWorkTypeFilter] = useState<WorkType | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<ApplicationSortField>("appliedDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [statusTarget, setStatusTarget] = useState<JobApplication | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobApplication | null>(null);

  const deleteMutation = useDeleteApplication();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  const handleStatusFilterChange = (nextStatus: string) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextStatus) {
      nextParams.set("status", nextStatus);
    } else {
      nextParams.delete("status");
    }
    setSearchParams(nextParams, { replace: true });
  };

  const filters = {
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
    workType: workTypeFilter || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortBy,
    sortOrder,
  };

  const {
    data: applications = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useApplicationsList(filters);

  const { data: allApplications = [], isLoading: isAllLoading } =
    useApplicationsList({});

  const hasActiveFilters = Boolean(
    search.trim() || statusFilter || workTypeFilter || dateFrom || dateTo,
  );

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setWorkTypeFilter("");
    setDateFrom("");
    setDateTo("");
    if (searchParams.toString()) {
      setSearchParams({});
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("Application deleted", {
          description: `${deleteTarget.company} — ${deleteTarget.jobTitle}`,
        });
        setDeleteTarget(null);
      },
      onError: (err) => {
        toast.error(
          "Could not delete application",
          extractApiErrorMessage(err),
        );
      },
    });
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">02 / Applications Directory</div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
                Job Applications
              </h1>
              {!isLoading && (
                <span className="font-mono-label px-2.5 py-0.5 rounded-md bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] text-xs font-bold">
                  {applications.length}
                </span>
              )}
            </div>
            <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
              Search, filter, sort, and keep every role&apos;s status history up
              to date.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" asChild>
              <Link to="/board">
                <Columns3 size={15} />
                <span>Kanban board</span>
              </Link>
            </Button>
            <Button variant="primary-blue" size="md" asChild>
              <Link to="/applications/new" state={{ from: "/applications" }}>
                <Plus size={16} strokeWidth={2.4} />
                <span>Add application</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      {!isError && (
        <ApplicationsKpiStrip
          applications={allApplications}
          activeStatusFilter={statusFilter}
          onSelectStatusFilter={handleStatusFilterChange}
          isLoading={isAllLoading}
        />
      )}

      {/* Filters & Sorting Card */}
      <ApplicationsFilterCard
        ariaLabel="Filter and sort applications"
        search={search}
        onSearchChange={setSearch}
        secondaryFilter={{
          label: "Status",
          value: statusFilter,
          placeholder: "All statuses",
          options: APPLICATION_STATUSES.map((s) => ({
            value: s.key,
            label: s.label,
          })),
          onChange: handleStatusFilterChange,
        }}
        workType={workTypeFilter}
        onWorkTypeChange={setWorkTypeFilter}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        sortOrder={sortOrder}
        onToggleSortOrder={() =>
          setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
        }
        resultCount={applications.length}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      {/* Content */}
      {isLoading ? (
        <div className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 p-5 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={`row-skeleton-${i}`}
              className="h-14 rounded-xl bg-[#ece9df] dark:bg-[#23262d] animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load applications"
          description={extractApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={24} />}
          title={
            hasActiveFilters
              ? "No matching applications"
              : "No job applications yet"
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
                <Link to="/applications/new" state={{ from: "/applications" }}>
                  <Plus size={16} strokeWidth={2.4} />
                  <span>Add your first application</span>
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 bg-[#ece9df]/70 dark:bg-[#181a1f] font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#474642] dark:text-[#c6c3b8]">
                    <th className="py-3.5 px-5">Company & Role</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Work Type & Location</th>
                    <th className="py-3.5 px-4">Applied</th>
                    <th className="py-3.5 px-4">Flow</th>
                    <th className="py-3.5 px-4">Source</th>
                    <th className="py-3.5 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141413]/10 dark:divide-[#e5e1d5]/10 text-sm">
                  {applications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-[#f6f4ed]/85 dark:hover:bg-[#23262d]/60 transition-colors"
                    >
                      <td className="py-3.5 px-5 max-w-xs">
                        <div className="flex items-start gap-3">
                          <CompanyAvatar
                            company={app.company}
                            companyWebsite={app.companyWebsite}
                            size="md"
                          />
                          <div className="min-w-0">
                            <Link
                              to={`/applications/${app.id}`}
                              className="font-bold text-[#141413] dark:text-[#f2f0e8] hover:underline underline-offset-2 block truncate"
                            >
                              {app.jobTitle}
                            </Link>
                            <div className="flex items-center gap-2 text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                              {app.companyWebsite ? (
                                <a
                                  href={app.companyWebsite}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="truncate font-medium text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f5c438] hover:underline underline-offset-2"
                                  title={`Visit ${app.company} website`}
                                >
                                  {app.company}
                                </a>
                              ) : (
                                <span className="truncate font-medium text-[#474642] dark:text-[#c6c3b8]">
                                  {app.company}
                                </span>
                              )}
                              {app.salary && (
                                <>
                                  <span>•</span>
                                  <span className="truncate">{app.salary}</span>
                                </>
                              )}
                              {app.jobLink && (
                                <a
                                  href={app.jobLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Open job posting for ${app.jobTitle} at ${app.company}`}
                                  className="text-[#5c5a54] hover:text-[#141413] dark:hover:text-[#f5c438] shrink-0"
                                >
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => setStatusTarget(app)}
                          title="Click to update status"
                          className="cursor-pointer hover:opacity-85 transition-opacity rounded-md"
                        >
                          <StatusBadge status={app.status} />
                        </button>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col items-start gap-1">
                          <Chip variant="neutral" size="xs">
                            {WORK_TYPE_LABELS[app.workType]}
                          </Chip>
                          <span className="text-xs text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
                            <MapPin size={11} className="shrink-0" />
                            <span className="truncate max-w-36">
                              {app.location}
                            </span>
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono-label text-xs text-[#474642] dark:text-[#c6c3b8] whitespace-nowrap">
                        {formatShortDate(app.appliedDate)}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Link
                          to={`/applications/${app.id}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#f6f4ed] dark:bg-[#181a1f] border border-[#141413]/15 dark:border-[#e5e1d5]/15 hover:border-[#141413] dark:hover:border-[#f5c438] text-xs font-medium text-[#141413] dark:text-[#f2f0e8] transition-colors"
                          title="View application flow and status timeline"
                        >
                          <GitCommitHorizontal
                            size={13}
                            className="text-[#d99b00] dark:text-[#f5c438]"
                          />
                          <span className="font-mono-label text-[11px]">
                            {app.statusHistory.length}{" "}
                            {app.statusHistory.length === 1 ? "step" : "steps"}
                          </span>
                          <span className="text-[#5c5a54] dark:text-[#9e9b91] text-[11px]">
                            • {formatRelativeTime(app.updatedAt)}
                          </span>
                        </Link>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-[#474642] dark:text-[#c6c3b8]">
                        {app.source}
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setStatusTarget(app)}
                            aria-label={`Change status for ${app.company}`}
                            title="Update status"
                            className="p-2 rounded-lg text-[#474642] hover:text-[#141413] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:text-[#f5c438] dark:hover:bg-[#23262d] transition-colors cursor-pointer"
                          >
                            <RefreshCw size={15} />
                          </button>
                          <Link
                            to={`/applications/${app.id}/edit`}
                            state={{ from: "/applications" }}
                            aria-label={`Edit ${app.company} ${app.jobTitle}`}
                            title="Edit application"
                            className="inline-flex items-center justify-center p-2 rounded-lg text-[#474642] hover:text-[#141413] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:text-[#f5c438] dark:hover:bg-[#23262d] transition-colors"
                          >
                            <Pencil size={15} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(app)}
                            aria-label={`Delete ${app.company} ${app.jobTitle}`}
                            title="Delete application"
                            className="p-2 rounded-lg text-[#474642] hover:text-red-700 hover:bg-red-500/12 dark:text-[#c6c3b8] dark:hover:text-rose-400 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
            {applications.map((app) => (
              <article
                key={app.id}
                className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <CompanyAvatar
                        company={app.company}
                        companyWebsite={app.companyWebsite}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/applications/${app.id}`}
                          className="text-base font-bold text-[#141413] dark:text-[#f2f0e8] hover:underline underline-offset-2 block truncate"
                        >
                          {app.jobTitle}
                        </Link>
                        <div className="flex items-center gap-1.5 text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                          <Building2 size={12} />
                          <span className="truncate font-medium">
                            {app.company}
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStatusTarget(app)}
                      className="cursor-pointer shrink-0"
                    >
                      <StatusBadge status={app.status} size="xs" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5c5a54] dark:text-[#9e9b91]">
                    <Chip variant="neutral" size="xs">
                      {WORK_TYPE_LABELS[app.workType]}
                    </Chip>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={11} />
                      {app.location}
                    </span>
                    <span>•</span>
                    <span className="font-mono-label text-[11px]">
                      {formatShortDate(app.appliedDate)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12">
                  <Link
                    to={`/applications/${app.id}`}
                    className="text-xs font-bold text-[#141413] dark:text-[#f5c438] underline underline-offset-2"
                  >
                    View timeline ({app.statusHistory.length})
                  </Link>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setStatusTarget(app)}
                      aria-label={`Change status for ${app.company}`}
                      className="p-1.5 rounded-lg text-[#474642] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:bg-[#23262d] cursor-pointer"
                    >
                      <RefreshCw size={14} />
                    </button>
                    <Link
                      to={`/applications/${app.id}/edit`}
                      state={{ from: "/applications" }}
                      aria-label={`Edit ${app.company}`}
                      className="inline-flex items-center justify-center p-1.5 rounded-lg text-[#474642] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:bg-[#23262d]"
                    >
                      <Pencil size={14} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(app)}
                      aria-label={`Delete ${app.company}`}
                      className="p-1.5 rounded-lg text-[#474642] hover:text-red-700 hover:bg-red-500/12 dark:text-[#c6c3b8] dark:hover:bg-red-950/40 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <StatusUpdateModal
        isOpen={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        application={statusTarget}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
        title="Delete job application?"
        description={
          deleteTarget
            ? `This will permanently remove ${deleteTarget.company} — ${deleteTarget.jobTitle} and its entire status history.`
            : ""
        }
      />
    </div>
  );
}

export default ApplicationsPage;
