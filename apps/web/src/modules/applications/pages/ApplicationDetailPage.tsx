import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  History,
  Link2,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ScrollText,
  Trash2,
  User,
  Video,
  Wallet,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  INTERVIEW_MODE_LABELS,
  WORK_TYPE_LABELS,
  getStatusMeta,
  isActiveScheduleStatus,
  isApplicationSchedulable,
  type ApplicationStatus,
} from "@hireflow/shared";
import {
  Button,
  Chip,
  ConfirmDialog,
  ErrorState,
  SelectField,
  StatusBadge,
  TextArea,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { resumesApi } from "@/modules/resumes/api/resumes.api";
import {
  useDeleteInterview,
  useInterviewsList,
} from "@/modules/interviews/hooks/use-interviews.hooks";
import {
  InterviewRoundBadge,
  InterviewStatusBadge,
  ScheduleEventTypeBadge,
} from "@/modules/interviews/components/InterviewBadge";
import { InterviewModal } from "@/modules/interviews/components/InterviewModal";
import type { ScheduledInterview } from "@/modules/interviews/types/interview.types";
import {
  formatCountdownLabel,
  formatDateTile,
  formatDuration,
  formatTimeRange,
} from "@/modules/interviews/utils/interview-date.utils";
import {
  useApplicationDetail,
  useChangeApplicationStatus,
  useDeleteApplication,
} from "../hooks/use-applications.hooks";
import { formatDateTime, formatShortDate } from "../utils/date.utils";
import { ApplicationFlowTimeline } from "../components/ApplicationFlowTimeline";
import { CompanyAvatar } from "../components/CompanyAvatar";

export function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    data: application,
    isLoading,
    isError,
    error,
    refetch,
  } = useApplicationDetail(id);
  const changeStatusMutation = useChangeApplicationStatus();
  const deleteMutation = useDeleteApplication();
  const { data: appInterviews = [] } = useInterviewsList({
    applicationId: id,
    scope: "all",
  });
  const deleteInterviewMutation = useDeleteInterview();

  const [selectedStatus, setSelectedStatus] =
    useState<ApplicationStatus | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [changedAt, setChangedAt] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);
  const [sortTimelineNewestFirst, setSortTimelineNewestFirst] = useState(true);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
  const [editingInterview, setEditingInterview] =
    useState<ScheduledInterview | null>(null);
  const [deleteInterviewTarget, setDeleteInterviewTarget] =
    useState<ScheduledInterview | null>(null);
  const [isJdCopied, setIsJdCopied] = useState(false);
  const moveFormRef = useRef<HTMLElement>(null);
  const copyJdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyJdTimerRef.current) window.clearTimeout(copyJdTimerRef.current);
    };
  }, []);

  const handleCopyJd = async () => {
    if (!application?.jobDescription) return;
    try {
      await navigator.clipboard.writeText(application.jobDescription);
      setIsJdCopied(true);
      if (copyJdTimerRef.current) window.clearTimeout(copyJdTimerRef.current);
      copyJdTimerRef.current = window.setTimeout(
        () => setIsJdCopied(false),
        1500,
      );
    } catch {
      toast.error("Could not copy job description");
    }
  };

  const handleSelectUpcomingStage = (status: ApplicationStatus) => {
    setSelectedStatus(status);
    setStatusError(null);
    moveFormRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const defaultNextStatus = application
    ? (APPLICATION_STATUSES.find((s) => s.key !== application.status)?.key ??
      application.status)
    : "applied";
  const nextStatus =
    selectedStatus && selectedStatus !== application?.status
      ? selectedStatus
      : defaultNextStatus;

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!application) return;

    if (nextStatus === application.status) {
      setStatusError("Select a different status to record a change.");
      return;
    }

    setStatusError(null);
    changeStatusMutation.mutate(
      {
        id: application.id,
        payload: {
          status: nextStatus,
          note: statusNote.trim() || undefined,
          changedAt: changedAt ? new Date(changedAt).toISOString() : undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success("Status updated", {
            description: `Moved to ${getStatusMeta(nextStatus).label}`,
          });
          setSelectedStatus(null);
          setStatusNote("");
          setChangedAt("");
        },
        onError: (err) => {
          setStatusError(
            extractApiErrorMessage(err, "Could not update status"),
          );
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!application) return;
    deleteMutation.mutate(application.id, {
      onSuccess: () => {
        toast.success("Application deleted");
        navigate("/applications", { replace: true });
      },
      onError: (err) => {
        toast.error(
          "Could not delete application",
          extractApiErrorMessage(err),
        );
      },
    });
  };

  const handleConfirmDeleteInterview = () => {
    if (!deleteInterviewTarget) return;
    deleteInterviewMutation.mutate(deleteInterviewTarget.id, {
      onSuccess: () => {
        toast.success("Interview removed", {
          description: deleteInterviewTarget.title,
        });
        setDeleteInterviewTarget(null);
      },
      onError: (err) => {
        toast.error(
          "Could not delete interview",
          extractApiErrorMessage(err),
        );
      },
    });
  };

  if (isLoading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-6xl mx-auto space-y-6">
        <div className="h-8 w-44 rounded-lg bg-[#ece9df] dark:bg-[#23262d] animate-pulse" />
        <div className="h-44 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
          <div className="lg:col-span-5 h-80 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !application) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-4xl mx-auto space-y-5">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] dark:text-[#f5c438] hover:underline"
        >
          <ArrowLeft size={16} />
          <span>Back to applications</span>
        </Link>
        <ErrorState
          title="Application not found"
          description={extractApiErrorMessage(
            error,
            "This application may have been deleted or belongs to another account.",
          )}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const timelineEntries = [...application.statusHistory].sort((a, b) => {
    const diff =
      new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime();
    return sortTimelineNewestFirst ? diff : -diff;
  });

  const canSchedule = isApplicationSchedulable(application.status);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f5c438] transition-colors"
        >
          <ArrowLeft size={16} />
          <span>Back to applications</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary-blue"
            size="sm"
            disabled={!canSchedule}
            title={
              canSchedule
                ? "Schedule an interview or assessment"
                : `Cannot schedule while status is ${getStatusMeta(application.status).label}`
            }
            onClick={() => {
              setEditingInterview(null);
              setIsInterviewModalOpen(true);
            }}
          >
            <CalendarClock size={14} />
            <span>Schedule</span>
          </Button>
          <Button variant="secondary" size="sm" asChild>
            <Link
              to={`/applications/${application.id}/edit`}
              state={{ from: `/applications/${application.id}` }}
            >
              <Pencil size={14} />
              <span>Edit details</span>
            </Link>
          </Button>
          <Button
            variant="red"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {/* Hero Summary Card */}
      <section className="hf-card-strong p-6 sm:p-7">
        <div className="flex items-start gap-4 min-w-0">
          <CompanyAvatar
            company={application.company}
            companyWebsite={application.companyWebsite}
            size="lg"
          />
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.025em]">
                {application.jobTitle}
              </h1>
              <StatusBadge status={application.status} size="md" />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[#474642] dark:text-[#c6c3b8]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#141413] dark:text-[#f2f0e8]">
                <Building2 size={15} />
                {application.company}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={15} />
                {application.location}
              </span>
              <Chip variant="neutral" size="xs">
                {WORK_TYPE_LABELS[application.workType]}
              </Chip>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-[#141413]/15 dark:border-[#e5e1d5]/15">
          <div className="space-y-1">
            <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
              <Calendar size={12} />
              Applied Date
            </span>
            <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
              {formatShortDate(application.appliedDate)}
            </p>
          </div>

          <div className="space-y-1">
            <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
              <Globe size={12} />
              Source
            </span>
            <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
              {application.source}
            </p>
          </div>

          <div className="space-y-1">
            <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
              <Wallet size={12} />
              Salary / Range
            </span>
            <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
              {application.salary || "Not specified"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
              <User size={12} />
              Contact Person
            </span>
            <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
              {application.contactPerson || "Not specified"}
            </p>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-[#141413]/15 dark:border-[#e5e1d5]/15 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-8 min-w-0 flex-1">
            <div className="space-y-1 min-w-0">
              <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
                <FileText size={12} />
                Resume Used
              </span>
              {application.resume ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      resumesApi.openPreview(application.resume!).catch((err) =>
                        toast.error(
                          "Could not open resume",
                          extractApiErrorMessage(err),
                        ),
                      )
                    }
                    className="text-sm font-semibold text-[#141413] dark:text-[#f5c438] hover:underline truncate cursor-pointer text-left"
                    title={`Open ${application.resume.name}`}
                  >
                    {application.resume.name}
                    {application.resume.format
                      ? `.${application.resume.format}`
                      : ""}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      resumesApi.download(application.resume!).catch((err) =>
                        toast.error(
                          "Could not download resume",
                          extractApiErrorMessage(err),
                        ),
                      )
                    }
                    aria-label="Download attached resume"
                    title="Download attached resume"
                    className="p-1 rounded-md text-[#5c5a54] hover:text-[#141413] dark:text-[#9e9b91] dark:hover:text-[#f5c438] hover:bg-[#ece9df] dark:hover:bg-[#23262d] transition-colors cursor-pointer shrink-0"
                  >
                    <Download size={13} />
                  </button>
                </div>
              ) : (
                <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
                  Not specified
                </p>
              )}
            </div>

            <div className="space-y-1 min-w-0">
              <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
                <ScrollText size={12} />
                Cover Letter
              </span>
              {application.coverLetterLink ? (
                <a
                  href={application.coverLetterLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] dark:text-[#f5c438] hover:underline max-w-full"
                  title={application.coverLetterLink}
                >
                  <span className="truncate">Open cover letter</span>
                  <ExternalLink size={13} className="shrink-0" />
                </a>
              ) : (
                <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
                  Not specified
                </p>
              )}
            </div>
          </div>

          {(application.companyWebsite ||
            application.jobLink ||
            application.postLink) && (
            <div className="space-y-1.5 shrink-0">
              <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91] flex items-center gap-1">
                <Link2 size={12} />
                Links
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {application.jobLink && (
                  <Button variant="secondary-blue" size="sm" asChild>
                    <a
                      href={application.jobLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink size={14} />
                      <span>View job posting</span>
                    </a>
                  </Button>
                )}
                {application.companyWebsite && (
                  <Button variant="secondary" size="sm" asChild>
                    <a
                      href={application.companyWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Globe size={14} />
                      <span>Company site</span>
                    </a>
                  </Button>
                )}
                {application.postLink && (
                  <Button variant="secondary" size="sm" asChild>
                    <a
                      href={application.postLink}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Link2 size={14} />
                      <span>Post link</span>
                    </a>
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Visual Application Pipeline Flow */}
      <ApplicationFlowTimeline
        application={application}
        onSelectNextStage={handleSelectUpcomingStage}
      />

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Status History Timeline & Notes */}
        <div className="lg:col-span-7 min-w-0 space-y-6">
          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-6 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]">
            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#f5b700]/25 dark:bg-[#f5c438]/20 text-[#141413] dark:text-[#f5c438] border border-[#141413]/25 dark:border-[#f5c438]/40 flex items-center justify-center">
                  <History size={17} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8]">
                    Status History
                  </h2>
                  <p className="font-mono-label text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    {timelineEntries.length} recorded event
                    {timelineEntries.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="xs"
                onClick={() => setSortTimelineNewestFirst((prev) => !prev)}
              >
                {sortTimelineNewestFirst ? "Newest first" : "Oldest first"}
              </Button>
            </div>

            <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-[#141413]/20 dark:before:bg-[#e5e1d5]/20">
              {timelineEntries.map((entry, idx) => {
                const toMeta = getStatusMeta(entry.toStatus);
                const isLatest = sortTimelineNewestFirst
                  ? idx === 0
                  : idx === timelineEntries.length - 1;

                return (
                  <li key={entry.id} className="relative pl-10">
                    <span
                      className={`absolute left-2 top-2 w-3.5 h-3.5 rounded-full ring-4 ring-[#ffffff] dark:ring-[#1b1d22] ${toMeta.dotClass} ${
                        isLatest ? "scale-110" : "opacity-85"
                      }`}
                      aria-hidden="true"
                    />

                    <div className="rounded-xl bg-[#f6f4ed] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {entry.fromStatus ? (
                            <>
                              <StatusBadge
                                status={entry.fromStatus}
                                size="xs"
                              />
                              <ArrowRight
                                size={13}
                                className="text-[#5c5a54] dark:text-[#9e9b91]"
                                aria-hidden="true"
                              />
                              <StatusBadge status={entry.toStatus} size="xs" />
                            </>
                          ) : (
                            <>
                              <span className="font-mono-label text-[11px] font-medium text-[#5c5a54] dark:text-[#9e9b91]">
                                Started in
                              </span>
                              <StatusBadge status={entry.toStatus} size="xs" />
                            </>
                          )}
                        </div>

                        <time
                          dateTime={entry.changedAt}
                          className="font-mono-label inline-flex items-center gap-1 text-[11px] text-[#5c5a54] dark:text-[#9e9b91]"
                        >
                          <Clock size={11} />
                          {formatDateTime(entry.changedAt)}
                        </time>
                      </div>

                      {entry.note && (
                        <p className="text-xs sm:text-sm text-[#474642] dark:text-[#c6c3b8] whitespace-pre-wrap wrap-anywhere leading-relaxed">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-6 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]">
            <h2 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8] mb-3">
              Application Notes
            </h2>
            {application.notes ? (
              <p className="text-sm text-[#474642] dark:text-[#c6c3b8] whitespace-pre-wrap wrap-anywhere leading-relaxed">
                {application.notes}
              </p>
            ) : (
              <p className="text-sm text-[#5c5a54] dark:text-[#9e9b91] italic">
                No notes added yet. Click &ldquo;Edit details&rdquo; to add
                interview prep or role notes.
              </p>
            )}
          </section>

          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-6 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h2 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8]">
                Job Description (JD)
              </h2>
              {application.jobDescription && (
                <button
                  type="button"
                  onClick={handleCopyJd}
                  title={isJdCopied ? "Copied" : "Copy job description"}
                  aria-label={
                    isJdCopied
                      ? "Job description copied"
                      : "Copy job description"
                  }
                  className="p-1.5 rounded-md text-[#5c5a54] hover:text-[#141413] dark:text-[#9e9b91] dark:hover:text-[#f5c438] hover:bg-[#ece9df] dark:hover:bg-[#23262d] transition-colors cursor-pointer shrink-0"
                >
                  {isJdCopied ? (
                    <Check
                      size={14}
                      className="text-emerald-700 dark:text-emerald-400"
                    />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              )}
            </div>
            {application.jobDescription ? (
              <div className="max-h-96 overflow-y-auto hf-scrollbar pr-2 text-sm text-[#474642] dark:text-[#c6c3b8] whitespace-pre-wrap wrap-anywhere leading-relaxed">
                {application.jobDescription}
              </div>
            ) : (
              <p className="text-sm text-[#5c5a54] dark:text-[#9e9b91] italic">
                No job description saved yet. Click &ldquo;Edit details&rdquo;
                to paste the JD.
              </p>
            )}
          </section>
        </div>

        {/* Right: Update Status Form & Scheduled Interviews / Assessments */}
        <div className="lg:col-span-5 min-w-0 space-y-6">
          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-6 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#f5b700]/25 dark:bg-[#f5c438]/20 text-[#141413] dark:text-[#f5c438] border border-[#141413]/25 dark:border-[#f5c438]/40 flex items-center justify-center shrink-0">
                  <CalendarClock size={16} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8] truncate">
                    Interviews &amp; Assessments
                  </h2>
                  <p className="font-mono-label text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    {appInterviews.length} item
                    {appInterviews.length === 1 ? "" : "s"}
                  </p>
                </div>
              </div>

              <Button
                variant="secondary"
                size="xs"
                disabled={!canSchedule}
                title={
                  canSchedule
                    ? "Schedule interview or assessment"
                    : `Move out of ${getStatusMeta(application.status).label} to schedule`
                }
                onClick={() => {
                  setEditingInterview(null);
                  setIsInterviewModalOpen(true);
                }}
              >
                <Plus size={13} />
                <span>Add</span>
              </Button>
            </div>

            {!canSchedule && (
              <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91] bg-[#f6f4ed] dark:bg-[#181a1f] border border-[#141413]/12 dark:border-[#e5e1d5]/12 rounded-lg px-3 py-2 mb-3">
                Scheduling is disabled for{" "}
                <strong>{getStatusMeta(application.status).label}</strong>{" "}
                applications. Move to an active stage to schedule an interview
                or assessment.
              </p>
            )}

            {appInterviews.length === 0 ? (
              <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] italic">
                No interviews or assessments scheduled for this role yet.
              </p>
            ) : (
              <div className="space-y-3">
                {appInterviews.map((item) => {
                  const isAssessment = item.eventType === "assessment";
                  const tile = formatDateTile(item.scheduledAt);
                  const countdown = formatCountdownLabel(
                    item.scheduledAt,
                    item.durationMinutes,
                  );
                  const isActive = isActiveScheduleStatus(item.status);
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
                    <div
                      key={item.id}
                      className={`rounded-xl bg-[#f6f4ed] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 border-l-4 ${
                        isAssessment
                          ? "border-l-violet-600 dark:border-l-violet-400"
                          : "border-l-[#f5b700] dark:border-l-[#f5c438]"
                      } p-3.5 space-y-2.5`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-11 h-12 rounded-lg bg-[#ffffff] dark:bg-[#1b1d22] border border-[#141413]/25 dark:border-[#e5e1d5]/25 flex flex-col items-center justify-center shrink-0 leading-none">
                          <span className="font-mono-label text-[9px] uppercase text-[#5c5a54] dark:text-[#9e9b91]">
                            {isAssessment ? "DUE" : tile.month}
                          </span>
                          <span className="text-base font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                            {tile.day}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] leading-snug">
                            {item.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5">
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
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#474642] dark:text-[#c6c3b8]">
                        <span className="font-mono-label inline-flex items-center gap-1">
                          <Clock size={11} />
                          {formatTimeRange(
                            item.scheduledAt,
                            item.durationMinutes,
                          )}{" "}
                          ({formatDuration(item.durationMinutes)})
                        </span>
                        {isAssessment ? (
                          item.platform && (
                            <span className="inline-flex items-center gap-1">
                              <Code2 size={11} />
                              {item.platform}
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <ModeIcon size={11} />
                            {INTERVIEW_MODE_LABELS[item.mode]}
                          </span>
                        )}
                        {isActive && countdown.label && (
                          <span className="font-mono-label font-semibold text-[#5c4300] dark:text-[#f5c438]">
                            • {countdown.label}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#141413]/10 dark:border-[#e5e1d5]/10">
                        <div>
                          {actionLink && isActive && (
                            <Button variant="secondary-blue" size="xs" asChild>
                              <a
                                href={actionLink}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <ExternalLink size={12} />
                                <span>{isAssessment ? "Open" : "Join"}</span>
                              </a>
                            </Button>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingInterview(item);
                              setIsInterviewModalOpen(true);
                            }}
                            aria-label={`Edit ${item.title}`}
                            className="p-1.5 rounded-md text-[#474642] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:bg-[#23262d] cursor-pointer"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteInterviewTarget(item)}
                            aria-label={`Delete ${item.title}`}
                            className="p-1.5 rounded-md text-[#474642] hover:text-red-700 hover:bg-red-500/12 dark:text-[#c6c3b8] dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <aside
            ref={moveFormRef}
            className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-6 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]"
          >
          <h2 className="text-base font-bold text-[#141413] dark:text-[#f2f0e8]">
            Move to Next Stage
          </h2>
          <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-1 mb-4">
            Every status change is saved with a timestamp and optional note.
          </p>

          <form onSubmit={handleStatusSubmit} className="space-y-4">
            {statusError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-red-500/12 border border-red-600/35 text-xs font-semibold text-red-800 dark:text-rose-300"
              >
                {statusError}
              </div>
            )}

            <SelectField
              label="New status"
              required
              value={nextStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value as ApplicationStatus);
                setStatusError(null);
              }}
              options={APPLICATION_STATUSES.map((s) => ({
                value: s.key,
                label:
                  s.key === application.status
                    ? `${s.label} (current)`
                    : s.label,
              }))}
              disabled={changeStatusMutation.isPending}
            />

            <TextBox
              label="Event date & time (optional)"
              type="datetime-local"
              value={changedAt}
              onChange={(e) => setChangedAt(e.target.value)}
              helperText="Leave blank to record the current timestamp."
              disabled={changeStatusMutation.isPending}
            />

            <TextArea
              label="Note (optional)"
              rows={3}
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="e.g. Technical interview with engineering lead on Dec 14, went well on system design."
              disabled={changeStatusMutation.isPending}
            />

            <Button
              type="submit"
              variant="primary-blue"
              size="md"
              className="w-full"
              loading={changeStatusMutation.isPending}
              disabled={nextStatus === application.status}
            >
              Update status & add to timeline
            </Button>
          </form>
        </aside>
        </div>
      </div>

      <InterviewModal
        isOpen={isInterviewModalOpen}
        onClose={() => {
          setIsInterviewModalOpen(false);
          setEditingInterview(null);
        }}
        interview={editingInterview}
        defaultApplicationId={application.id}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteInterviewTarget)}
        onClose={() => setDeleteInterviewTarget(null)}
        onConfirm={handleConfirmDeleteInterview}
        isLoading={deleteInterviewMutation.isPending}
        title={
          deleteInterviewTarget?.eventType === "assessment"
            ? "Delete assessment?"
            : "Delete scheduled interview?"
        }
        description={
          deleteInterviewTarget
            ? `This will permanently remove "${deleteInterviewTarget.title}" from your schedule.`
            : ""
        }
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        isLoading={deleteMutation.isPending}
        title="Delete job application?"
        description={`This will permanently remove ${application.company} — ${application.jobTitle} and its entire status history.`}
      />
    </div>
  );
}

export default ApplicationDetailPage;
