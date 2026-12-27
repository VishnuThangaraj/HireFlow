import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Briefcase,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  ExternalLink,
  Filter,
  History,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Send,
  Trash2,
  User,
  Video,
  X,
} from "lucide-react";
import {
  INTERVIEW_MODE_LABELS,
  INTERVIEW_ROUND_TYPES,
  SCHEDULE_EVENT_TYPES,
  getRoundTypesForEventType,
  isActiveScheduleStatus,
  type InterviewRoundType,
  type InterviewScope,
  type ScheduleEventType,
} from "@hireflow/shared";
import {
  Button,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SelectField,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { CompanyAvatar } from "@/modules/applications/components/CompanyAvatar";
import { cn } from "@/lib/utils";
import {
  useDeleteInterview,
  useInterviewsList,
  useUpdateInterview,
} from "../hooks/use-interviews.hooks";
import type { ScheduledInterview } from "../types/interview.types";
import {
  formatCountdownLabel,
  formatDateTile,
  formatDuration,
  formatTimeRange,
  getInterviewGroupLabel,
  isTodayLocal,
  isWithinNextDays,
} from "../utils/interview-date.utils";
import {
  InterviewRoundBadge,
  InterviewStatusBadge,
  ScheduleEventTypeBadge,
} from "../components/InterviewBadge";
import { InterviewModal } from "../components/InterviewModal";

const SCOPE_TABS: ReadonlyArray<{
  key: InterviewScope;
  label: string;
}> = [
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past & Completed" },
  { key: "all", label: "All" },
];

const UPCOMING_GROUP_ORDER = [
  "Today",
  "Tomorrow",
  "This Week",
  "Later Upcoming",
  "Earlier",
];

function parseEventTypeParam(raw: string | null): ScheduleEventType | "" {
  return raw === "interview" || raw === "assessment" ? raw : "";
}

export function InterviewsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [scope, setScope] = useState<InterviewScope>("upcoming");
  const [eventTypeFilter, setEventTypeFilter] = useState<ScheduleEventType | "">(
    () => parseEventTypeParam(searchParams.get("type")),
  );
  const [search, setSearch] = useState("");
  const [roundTypeFilter, setRoundTypeFilter] = useState<
    InterviewRoundType | ""
  >("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalDefaultType, setModalDefaultType] =
    useState<ScheduleEventType>("interview");
  const [editingInterview, setEditingInterview] =
    useState<ScheduledInterview | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduledInterview | null>(
    null,
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleEventTypeFilterChange = (nextType: ScheduleEventType | "") => {
    setEventTypeFilter(nextType);
    if (nextType) {
      const allowed = getRoundTypesForEventType(nextType);
      if (
        roundTypeFilter &&
        !allowed.some((r) => r.key === roundTypeFilter)
      ) {
        setRoundTypeFilter("");
      }
      const nextParams = new URLSearchParams(searchParams);
      nextParams.set("type", nextType);
      setSearchParams(nextParams, { replace: true });
    } else {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("type");
      setSearchParams(nextParams, { replace: true });
    }
  };

  const {
    data: allInterviews = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useInterviewsList({ scope: "all" });

  const updateMutation = useUpdateInterview();
  const deleteMutation = useDeleteInterview();

  const availableRoundOptions = useMemo(
    () =>
      eventTypeFilter
        ? getRoundTypesForEventType(eventTypeFilter)
        : INTERVIEW_ROUND_TYPES,
    [eventTypeFilter],
  );

  const stats = useMemo(() => {
    let upcoming = 0;
    let upcomingInterviews = 0;
    let upcomingAssessments = 0;
    let today = 0;
    let thisWeek = 0;
    let completed = 0;

    for (const item of allInterviews) {
      const scheduledMs = new Date(item.scheduledAt).getTime();
      const active = isActiveScheduleStatus(item.status);

      if (item.status === "completed" || item.status === "submitted") {
        completed += 1;
      }

      if (active && scheduledMs >= nowMs) {
        upcoming += 1;
        if (item.eventType === "assessment") {
          upcomingAssessments += 1;
        } else {
          upcomingInterviews += 1;
        }
        if (isTodayLocal(item.scheduledAt)) {
          today += 1;
        }
        if (isWithinNextDays(item.scheduledAt, 7)) {
          thisWeek += 1;
        }
      }
    }

    return {
      upcoming,
      upcomingInterviews,
      upcomingAssessments,
      today,
      thisWeek,
      completed,
    };
  }, [allInterviews, nowMs]);

  const filteredInterviews = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = allInterviews.filter((item) => {
      const scheduledMs = new Date(item.scheduledAt).getTime();
      const active = isActiveScheduleStatus(item.status);

      if (scope === "upcoming") {
        if (!active || scheduledMs < nowMs) return false;
      } else if (scope === "past") {
        if (active && scheduledMs >= nowMs) return false;
      }

      if (eventTypeFilter && item.eventType !== eventTypeFilter) return false;
      if (roundTypeFilter && item.roundType !== roundTypeFilter) return false;

      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.interviewer?.toLowerCase().includes(q) ?? false) ||
        (item.platform?.toLowerCase().includes(q) ?? false) ||
        (item.location?.toLowerCase().includes(q) ?? false) ||
        (item.notes?.toLowerCase().includes(q) ?? false) ||
        (item.application?.company.toLowerCase().includes(q) ?? false) ||
        (item.application?.jobTitle.toLowerCase().includes(q) ?? false)
      );
    });

    return [...list].sort((a, b) => {
      const diff =
        new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
      return scope === "past" ? -diff : diff;
    });
  }, [allInterviews, scope, eventTypeFilter, search, roundTypeFilter, nowMs]);

  const groupedInterviews = useMemo(() => {
    if (scope === "past") {
      return [{ label: "Past & Completed", items: filteredInterviews }];
    }

    const map = new Map<string, ScheduledInterview[]>();
    for (const item of filteredInterviews) {
      const group = getInterviewGroupLabel(item.scheduledAt);
      const existing = map.get(group);
      if (existing) {
        existing.push(item);
      } else {
        map.set(group, [item]);
      }
    }

    return UPCOMING_GROUP_ORDER.filter((label) => map.has(label)).map(
      (label) => ({
        label,
        items: map.get(label)!,
      }),
    );
  }, [filteredInterviews, scope]);

  const hasActiveFilters = Boolean(
    search.trim() || eventTypeFilter || roundTypeFilter,
  );

  const clearFilters = () => {
    setSearch("");
    setRoundTypeFilter("");
    handleEventTypeFilterChange("");
  };

  const openCreateModal = (type: ScheduleEventType = "interview") => {
    setEditingInterview(null);
    setModalDefaultType(type);
    setIsModalOpen(true);
  };

  const openEditModal = (interview: ScheduledInterview) => {
    setEditingInterview(interview);
    setModalDefaultType(interview.eventType);
    setIsModalOpen(true);
  };

  const handleQuickComplete = (interview: ScheduledInterview) => {
    const isAssessment = interview.eventType === "assessment";
    const nextStatus = isAssessment ? "submitted" : "completed";
    updateMutation.mutate(
      { id: interview.id, payload: { status: nextStatus } },
      {
        onSuccess: () => {
          toast.success(
            isAssessment
              ? "Assessment marked submitted"
              : "Interview marked completed",
            { description: interview.title },
          );
        },
        onError: (err) => {
          toast.error("Could not update status", extractApiErrorMessage(err));
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(
          deleteTarget.eventType === "assessment"
            ? "Assessment removed"
            : "Interview removed",
          { description: deleteTarget.title },
        );
        setDeleteTarget(null);
      },
      onError: (err) => {
        toast.error("Could not delete item", extractApiErrorMessage(err));
      },
    });
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 space-y-6 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">04 / Interviews &amp; Assessments</div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
                Interviews &amp; Assessments
              </h1>
              {!isLoading && (
                <span className="font-mono-label px-2.5 py-0.5 rounded-md bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] text-xs font-bold">
                  {filteredInterviews.length}
                </span>
              )}
            </div>
            <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
              Manage upcoming interviews, coding tests, and take-home
              assessments together — linked application statuses update
              automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" asChild>
              <Link to="/applications">
                <Briefcase size={15} />
                <span>Applications</span>
              </Link>
            </Button>
            <Button
              variant="secondary-blue"
              size="sm"
              onClick={() => openCreateModal("assessment")}
            >
              <ClipboardCheck size={15} />
              <span>Add assessment</span>
            </Button>
            <Button
              variant="primary-blue"
              size="md"
              onClick={() => openCreateModal("interview")}
            >
              <Plus size={16} strokeWidth={2.4} />
              <span>Schedule interview</span>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      {isLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`int-kpi-skel-${i}`}
              className="h-24 bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse p-4 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-20 rounded bg-[#ece9df] dark:bg-[#23262d]" />
                <div className="h-6 w-12 rounded bg-[#ece9df] dark:bg-[#23262d]" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        !isError && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => {
                setScope("upcoming");
                handleEventTypeFilterChange("");
              }}
              className={cn(
                "text-left bg-linear-to-br from-[#ffffff] to-[#fef9e7] dark:from-[#1b1d22] dark:to-[#222018] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#141413] dark:hover:shadow-[4px_4px_0_0_#070809] transition-all cursor-pointer flex items-start gap-3.5",
                scope === "upcoming" &&
                  !eventTypeFilter &&
                  "ring-2 ring-[#f5b700]/70",
              )}
            >
              <div className="w-11 h-11 rounded-xl bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                <Clock size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Total Upcoming
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.upcoming}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  {stats.today} today • {stats.thisWeek} this week
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setScope("upcoming");
                handleEventTypeFilterChange(
                  eventTypeFilter === "interview" ? "" : "interview",
                );
              }}
              className={cn(
                "text-left bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#141413] dark:hover:shadow-[4px_4px_0_0_#070809] transition-all cursor-pointer flex items-start gap-3.5",
                eventTypeFilter === "interview" &&
                  "ring-2 ring-indigo-500/60",
              )}
            >
              <div className="w-11 h-11 rounded-xl bg-indigo-500/15 text-indigo-900 dark:text-indigo-300 border-[1.5px] border-indigo-600/35 flex items-center justify-center shrink-0">
                <CalendarClock size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Interviews
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.upcomingInterviews}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  Scheduled calls &amp; rounds
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setScope("upcoming");
                handleEventTypeFilterChange(
                  eventTypeFilter === "assessment" ? "" : "assessment",
                );
              }}
              className={cn(
                "text-left bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#141413] dark:hover:shadow-[4px_4px_0_0_#070809] transition-all cursor-pointer flex items-start gap-3.5",
                eventTypeFilter === "assessment" &&
                  "ring-2 ring-violet-500/60",
              )}
            >
              <div className="w-11 h-11 rounded-xl bg-violet-500/15 text-violet-900 dark:text-violet-300 border-[1.5px] border-violet-600/35 flex items-center justify-center shrink-0">
                <ClipboardCheck size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Assessments
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.upcomingAssessments}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  Tests &amp; take-home tasks
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setScope("past")}
              className={cn(
                "text-left bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#141413] dark:hover:shadow-[4px_4px_0_0_#070809] transition-all cursor-pointer flex items-start gap-3.5",
                scope === "past" && "ring-2 ring-emerald-500/60",
              )}
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-[1.5px] border-emerald-600/35 flex items-center justify-center shrink-0">
                <CalendarCheck2 size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Done / Submitted
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.completed}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  Completed or submitted
                </p>
              </div>
            </button>
          </div>
        )
      )}

      {/* Filter & Scope Controls */}
      <section
        aria-label="Filter interviews and assessments"
        className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 sm:p-5 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-6">
            <TextBox
              label="Search"
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Title, company, platform, or interviewer..."
              startAdornment={<Search size={15} />}
            />
          </div>

          <div className="lg:col-span-3">
            <SelectField
              label="Event type"
              size="sm"
              value={eventTypeFilter}
              onChange={(e) =>
                handleEventTypeFilterChange(
                  e.target.value as ScheduleEventType | "",
                )
              }
              placeholder="All types"
              options={SCHEDULE_EVENT_TYPES.map((t) => ({
                value: t.key,
                label: `${t.label}s`,
              }))}
            />
          </div>

          <div className="lg:col-span-3">
            <SelectField
              label="Round / Category"
              size="sm"
              value={roundTypeFilter}
              onChange={(e) =>
                setRoundTypeFilter(e.target.value as InterviewRoundType | "")
              }
              placeholder="All categories"
              options={availableRoundOptions.map((r) => ({
                value: r.key,
                label: r.label,
              }))}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#ece9df] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
            {SCOPE_TABS.map((tab) => {
              const active = scope === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setScope(tab.key)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413] dark:border-[#e5e1d5] shadow-[1px_1px_0_0_#141413] dark:shadow-[1px_1px_0_0_#070809]"
                      : "text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f2f0e8] border border-transparent",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#474642] dark:text-[#c6c3b8]">
            <Filter size={13} />
            <span className="font-mono-label">
              {hasActiveFilters
                ? `${filteredInterviews.length} FILTERED ITEM${filteredInterviews.length === 1 ? "" : "S"}`
                : `${filteredInterviews.length} ITEM${filteredInterviews.length === 1 ? "" : "S"}`}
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
        </div>
      </section>

      {/* Main Content */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`int-list-skel-${i}`}
              className="h-28 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load schedule"
          description={extractApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : filteredInterviews.length === 0 ? (
        <EmptyState
          icon={
            scope === "past" ? (
              <History size={24} />
            ) : eventTypeFilter === "assessment" ? (
              <ClipboardCheck size={24} />
            ) : (
              <CalendarClock size={24} />
            )
          }
          title={
            hasActiveFilters
              ? "No matching items"
              : scope === "upcoming"
                ? "Nothing scheduled yet"
                : scope === "past"
                  ? "No past interviews or assessments"
                  : "No interviews or assessments yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search or clearing one or more filters."
              : scope === "upcoming"
                ? "Schedule an interview round or add an assessment deadline to track everything in one place."
                : "Completed interviews and submitted assessments will appear here."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary-blue" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <Button
                  variant="secondary-blue"
                  size="sm"
                  onClick={() => openCreateModal("assessment")}
                >
                  <ClipboardCheck size={15} />
                  <span>Add assessment</span>
                </Button>
                <Button
                  variant="primary-blue"
                  size="sm"
                  onClick={() => openCreateModal("interview")}
                >
                  <Plus size={15} strokeWidth={2.4} />
                  <span>Schedule interview</span>
                </Button>
              </div>
            )
          }
        />
      ) : (
        <div className="space-y-7">
          {groupedInterviews.map((group) => (
            <section key={group.label} className="space-y-3.5">
              <div className="hf-eyebrow">
                {group.label} ({group.items.length})
              </div>

              <div className="space-y-3.5">
                {group.items.map((item) => {
                  const isAssessment = item.eventType === "assessment";
                  const tile = formatDateTile(item.scheduledAt);
                  const countdown = formatCountdownLabel(
                    item.scheduledAt,
                    item.durationMinutes,
                  );
                  const active = isActiveScheduleStatus(item.status);
                  const isOverdue = active && countdown.isPast;
                  const actionLink = isAssessment
                    ? item.assessmentLink
                    : item.meetingLink;
                  const ModeIcon =
                    item.mode === "video"
                      ? Video
                      : item.mode === "phone"
                        ? Phone
                        : MapPin;

                  return (
                    <article
                      key={item.id}
                      className={cn(
                        "bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 sm:p-5 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all",
                        isAssessment &&
                          "border-l-4 border-l-violet-600 dark:border-l-violet-400",
                        !isAssessment &&
                          "border-l-4 border-l-[#f5b700] dark:border-l-[#f5c438]",
                      )}
                    >
                      <div className="flex items-start gap-4 min-w-0 flex-1">
                        {/* Date Calendar Tile */}
                        <div
                          className={cn(
                            "w-16 h-18 rounded-xl border-[1.5px] flex flex-col items-center justify-center shrink-0 leading-none",
                            isOverdue
                              ? "bg-red-500/15 text-red-900 dark:text-rose-200 border-red-600/45"
                              : active && countdown.isUrgent
                                ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809]"
                                : isAssessment
                                  ? "bg-violet-500/10 dark:bg-violet-500/14 text-violet-950 dark:text-violet-200 border-violet-500/35"
                                  : "bg-[#f6f4ed] dark:bg-[#181a1f] text-[#141413] dark:text-[#f2f0e8] border-[#141413]/25 dark:border-[#e5e1d5]/25",
                          )}
                        >
                          <span className="font-mono-label text-[10px] font-bold uppercase tracking-wider opacity-80">
                            {isAssessment ? "DUE" : tile.month}
                          </span>
                          <span className="text-2xl font-bold mt-0.5 tabular-nums">
                            {tile.day}
                          </span>
                          <span className="font-mono-label text-[10px] uppercase opacity-75 mt-0.5">
                            {isAssessment ? tile.month : tile.weekday}
                          </span>
                        </div>

                        {/* Details */}
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base sm:text-lg font-bold text-[#141413] dark:text-[#f2f0e8] tracking-tight">
                              {item.title}
                            </h3>
                            <ScheduleEventTypeBadge
                              eventType={item.eventType}
                              size="xs"
                            />
                            <InterviewRoundBadge
                              roundType={item.roundType}
                              size="xs"
                            />
                            <InterviewStatusBadge
                              status={item.status}
                              eventType={item.eventType}
                              size="xs"
                            />
                            {active && (isOverdue || countdown.label) && (
                              <span
                                className={cn(
                                  "font-mono-label text-[10px] font-bold px-2 py-0.5 rounded-md border",
                                  isOverdue
                                    ? "bg-red-500/12 text-red-900 border-red-600/35 dark:bg-red-500/18 dark:text-rose-300 dark:border-rose-400/40"
                                    : countdown.isUrgent
                                      ? "bg-[#f5b700]/25 text-[#5c4300] border-[#d99b00]/45 dark:bg-[#f5c438]/20 dark:text-[#f5c438] dark:border-[#f5c438]/40"
                                      : "bg-[#ece9df] text-[#474642] border-[#141413]/15 dark:bg-[#23262d] dark:text-[#c6c3b8] dark:border-[#e5e1d5]/15",
                                )}
                              >
                                {isOverdue
                                  ? `Overdue · ${countdown.label}`
                                  : countdown.label}
                              </span>
                            )}
                          </div>

                          {/* Linked Company & Role */}
                          {item.application && (
                            <Link
                              to={`/applications/${item.applicationId}`}
                              className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f5c438] group max-w-full"
                            >
                              <CompanyAvatar
                                company={item.application.company}
                                companyWebsite={item.application.companyWebsite}
                                size="xs"
                              />
                              <span className="font-bold text-[#141413] dark:text-[#f2f0e8] group-hover:underline underline-offset-2 shrink-0">
                                {item.application.company}
                              </span>
                              <span className="text-[#5c5a54] dark:text-[#9e9b91] truncate">
                                — {item.application.jobTitle}
                              </span>
                            </Link>
                          )}

                          {/* Meta chips row */}
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#474642] dark:text-[#c6c3b8]">
                            <Chip variant="neutral" size="xs">
                              <Clock size={11} />
                              <span className="font-mono-label text-[11px]">
                                {isAssessment ? "Due " : ""}
                                {formatTimeRange(
                                  item.scheduledAt,
                                  item.durationMinutes,
                                )}{" "}
                                ({formatDuration(item.durationMinutes)})
                              </span>
                            </Chip>

                            {isAssessment ? (
                              item.platform && (
                                <Chip variant="indigo" size="xs">
                                  <Code2 size={11} />
                                  <span>{item.platform}</span>
                                </Chip>
                              )
                            ) : (
                              <Chip variant="neutral" size="xs">
                                <ModeIcon size={11} />
                                <span>{INTERVIEW_MODE_LABELS[item.mode]}</span>
                              </Chip>
                            )}

                            {!isAssessment && item.interviewer && (
                              <span className="inline-flex items-center gap-1 text-xs">
                                <User
                                  size={12}
                                  className="text-[#5c5a54] dark:text-[#9e9b91]"
                                />
                                <span>{item.interviewer}</span>
                              </span>
                            )}

                            {!isAssessment &&
                              item.location &&
                              item.mode !== "video" && (
                                <span className="inline-flex items-center gap-1 text-xs">
                                  <MapPin
                                    size={12}
                                    className="text-[#5c5a54] dark:text-[#9e9b91]"
                                  />
                                  <span>{item.location}</span>
                                </span>
                              )}
                          </div>

                          {item.notes && (
                            <p className="text-xs text-[#474642] dark:text-[#c6c3b8] line-clamp-2 bg-[#f6f4ed] dark:bg-[#181a1f] border border-[#141413]/10 dark:border-[#e5e1d5]/10 rounded-lg px-3 py-2">
                              {item.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-end lg:justify-center shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#141413]/12 dark:border-[#e5e1d5]/12">
                        <div className="flex items-center gap-2">
                          {actionLink && active && (
                            <Button variant="primary-blue" size="xs" asChild>
                              <a
                                href={actionLink}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink size={12} />
                                <span>
                                  {isAssessment
                                    ? "Open assessment"
                                    : "Join call"}
                                </span>
                              </a>
                            </Button>
                          )}

                          {active && (
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() => handleQuickComplete(item)}
                              disabled={updateMutation.isPending}
                              title={
                                isAssessment
                                  ? "Mark assessment as submitted"
                                  : "Mark interview as completed"
                              }
                            >
                              {isAssessment ? (
                                <Send size={12} />
                              ) : (
                                <CheckCircle2 size={13} />
                              )}
                              <span>
                                {isAssessment ? "Submitted" : "Done"}
                              </span>
                            </Button>
                          )}
                        </div>

                        <div className="flex items-center gap-1 ml-auto lg:ml-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            aria-label={`Edit ${item.title}`}
                            title="Edit"
                            className="p-2 rounded-lg text-[#474642] hover:text-[#141413] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:text-[#f5c438] dark:hover:bg-[#23262d] transition-colors cursor-pointer"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            aria-label={`Delete ${item.title}`}
                            title="Delete"
                            className="p-2 rounded-lg text-[#474642] hover:text-red-700 hover:bg-red-500/12 dark:text-[#c6c3b8] dark:hover:text-rose-400 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <InterviewModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingInterview(null);
        }}
        interview={editingInterview}
        defaultEventType={modalDefaultType}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
        title={
          deleteTarget?.eventType === "assessment"
            ? "Delete assessment?"
            : "Delete scheduled interview?"
        }
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" from your schedule.`
            : ""
        }
      />
    </div>
  );
}

export default InterviewsPage;
