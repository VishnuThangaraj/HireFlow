import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  COMMON_ASSESSMENT_PLATFORMS,
  INTERVIEW_DEFAULT_DURATION_MINUTES,
  INTERVIEW_DURATION_PRESETS,
  INTERVIEW_MODES,
  SCHEDULE_EVENT_TYPES,
  getInterviewRoundTypeMeta,
  getRoundTypesForEventType,
  getScheduleStatusLabel,
  getStatusMeta,
  getStatusesForEventType,
  getSuggestedApplicationStatus,
  isApplicationSchedulable,
  type ApplicationStatus,
  type InterviewMode,
  type InterviewRoundType,
  type InterviewStatus,
  type ScheduleEventType,
} from "@hireflow/shared";
import {
  Button,
  Modal,
  SelectField,
  StatusBadge,
  TextArea,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useApplicationsList } from "@/modules/applications/hooks/use-applications.hooks";
import { cn } from "@/lib/utils";
import {
  useCreateInterview,
  useUpdateInterview,
} from "../hooks/use-interviews.hooks";
import type { ScheduledInterview } from "../types/interview.types";
import { toDateTimeLocalValue } from "../utils/interview-date.utils";

interface InterviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  interview?: ScheduledInterview | null;
  defaultApplicationId?: string;
  defaultEventType?: ScheduleEventType;
}

function getDefaultRoundForType(eventType: ScheduleEventType): InterviewRoundType {
  return eventType === "assessment" ? "coding_test" : "technical";
}

function InterviewForm({
  interview,
  defaultApplicationId,
  defaultEventType = "interview",
  onClose,
}: {
  interview?: ScheduledInterview | null;
  defaultApplicationId?: string;
  defaultEventType?: ScheduleEventType;
  onClose: () => void;
}) {
  const isEditing = Boolean(interview);
  const { data: allApplications = [], isLoading: isAppsLoading } =
    useApplicationsList({
      sortBy: "updatedAt",
      sortOrder: "desc",
    });

  const eligibleApplications = useMemo(
    () => allApplications.filter((app) => isApplicationSchedulable(app.status)),
    [allApplications],
  );

  const lockedDefaultApp = useMemo(
    () =>
      defaultApplicationId
        ? allApplications.find((app) => app.id === defaultApplicationId)
        : undefined,
    [allApplications, defaultApplicationId],
  );

  const isLockedAppBlocked = Boolean(
    !isEditing &&
      lockedDefaultApp &&
      !isApplicationSchedulable(lockedDefaultApp.status),
  );

  const createMutation = useCreateInterview();
  const updateMutation = useUpdateInterview();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [eventType, setEventType] = useState<ScheduleEventType>(
    interview?.eventType ?? defaultEventType,
  );
  const [applicationId, setApplicationId] = useState(
    interview?.applicationId ?? defaultApplicationId ?? "",
  );
  const [title, setTitle] = useState(interview?.title ?? "");
  const [roundType, setRoundType] = useState<InterviewRoundType>(
    interview?.roundType ?? getDefaultRoundForType(defaultEventType),
  );
  const [scheduledAt, setScheduledAt] = useState(
    toDateTimeLocalValue(interview?.scheduledAt),
  );
  const [durationMinutes, setDurationMinutes] = useState(
    String(interview?.durationMinutes ?? INTERVIEW_DEFAULT_DURATION_MINUTES),
  );
  const [mode, setMode] = useState<InterviewMode>(interview?.mode ?? "video");
  const [meetingLink, setMeetingLink] = useState(interview?.meetingLink ?? "");
  const [location, setLocation] = useState(interview?.location ?? "");
  const [interviewer, setInterviewer] = useState(interview?.interviewer ?? "");
  const [platform, setPlatform] = useState(interview?.platform ?? "");
  const [assessmentLink, setAssessmentLink] = useState(
    interview?.assessmentLink ?? "",
  );
  const [notes, setNotes] = useState(interview?.notes ?? "");
  const [status, setStatus] = useState<InterviewStatus>(
    interview?.status ?? "scheduled",
  );
  // undefined = auto-suggested; "" = keep current; ApplicationStatus = explicit target
  const [customAppStatus, setCustomAppStatus] = useState<
    ApplicationStatus | "" | undefined
  >(undefined);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const roundOptions = useMemo(
    () => getRoundTypesForEventType(eventType),
    [eventType],
  );
  const statusOptions = useMemo(
    () => getStatusesForEventType(eventType),
    [eventType],
  );

  const selectedApplicationId =
    applicationId || defaultApplicationId || eligibleApplications[0]?.id || "";

  const selectedApplication = useMemo(
    () =>
      eligibleApplications.find((app) => app.id === selectedApplicationId) ??
      allApplications.find((app) => app.id === selectedApplicationId),
    [eligibleApplications, allApplications, selectedApplicationId],
  );

  const suggestedAppStatus = useMemo(() => {
    if (!selectedApplication) return null;
    return getSuggestedApplicationStatus(
      selectedApplication.status,
      eventType,
      roundType,
    );
  }, [selectedApplication, eventType, roundType]);

  const effectiveAppStatus: ApplicationStatus | "" =
    customAppStatus !== undefined
      ? customAppStatus
      : suggestedAppStatus &&
          selectedApplication &&
          suggestedAppStatus !== selectedApplication.status
        ? suggestedAppStatus
        : "";

  const schedulableAppStatusOptions = useMemo(
    () => APPLICATION_STATUSES.filter((s) => isApplicationSchedulable(s.key)),
    [],
  );

  const handleEventTypeChange = (nextType: ScheduleEventType) => {
    if (nextType === eventType) return;
    setEventType(nextType);
    const allowedRounds = getRoundTypesForEventType(nextType);
    if (!allowedRounds.some((r) => r.key === roundType)) {
      setRoundType(getDefaultRoundForType(nextType));
    }
    const allowedStatuses = getStatusesForEventType(nextType);
    if (!allowedStatuses.some((s) => s.key === status)) {
      setStatus("scheduled");
    }
    setErrorMsg(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (isLockedAppBlocked && lockedDefaultApp) {
      setErrorMsg(
        `Cannot schedule for "${getStatusMeta(lockedDefaultApp.status).label}" applications.`,
      );
      return;
    }

    if (!selectedApplicationId) {
      setErrorMsg("Please link this item to an eligible job application.");
      return;
    }

    if (
      selectedApplication &&
      !isEditing &&
      !isApplicationSchedulable(selectedApplication.status)
    ) {
      setErrorMsg(
        `Cannot schedule for an application in "${getStatusMeta(selectedApplication.status).label}" status.`,
      );
      return;
    }

    if (!title.trim()) {
      setErrorMsg(
        eventType === "assessment"
          ? "Assessment title is required."
          : "Interview title is required.",
      );
      return;
    }
    if (!scheduledAt) {
      setErrorMsg(
        eventType === "assessment"
          ? "Please choose a due date and time."
          : "Please choose a date and time for the interview.",
      );
      return;
    }

    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      setErrorMsg("Please enter a valid date and time.");
      return;
    }

    const durationNum = Number(durationMinutes);
    if (!Number.isFinite(durationNum) || durationNum < 5 || durationNum > 480) {
      setErrorMsg("Duration must be between 5 and 480 minutes.");
      return;
    }

    const linkToValidate =
      eventType === "assessment" ? assessmentLink.trim() : meetingLink.trim();
    if (linkToValidate) {
      try {
        const parsedUrl = new URL(linkToValidate);
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
          setErrorMsg("Link must start with http:// or https://");
          return;
        }
      } catch {
        setErrorMsg("Please enter a valid URL starting with http:// or https://");
        return;
      }
    }

    setErrorMsg(null);

    const commonPayload = {
      applicationId: selectedApplicationId,
      eventType,
      title: title.trim(),
      roundType,
      scheduledAt: parsedDate.toISOString(),
      durationMinutes: Math.round(durationNum),
      mode,
      meetingLink: eventType === "interview" ? meetingLink.trim() : "",
      location: eventType === "interview" ? location.trim() : "",
      interviewer: eventType === "interview" ? interviewer.trim() : "",
      platform: eventType === "assessment" ? platform.trim() : "",
      assessmentLink: eventType === "assessment" ? assessmentLink.trim() : "",
      notes: notes.trim(),
      status: isEditing ? status : "scheduled",
    };

    if (isEditing && interview) {
      updateMutation.mutate(
        { id: interview.id, payload: commonPayload },
        {
          onSuccess: () => {
            toast.success(
              eventType === "assessment"
                ? "Assessment updated"
                : "Interview updated",
              { description: commonPayload.title },
            );
            onClose();
          },
          onError: (err) => {
            setErrorMsg(
              extractApiErrorMessage(err, "Could not save changes"),
            );
          },
        },
      );
      return;
    }

    createMutation.mutate(
      {
        ...commonPayload,
        applicationStatus: effectiveAppStatus,
      },
      {
        onSuccess: (created) => {
          const movedTo =
            created.application &&
            selectedApplication &&
            created.application.status !== selectedApplication.status
              ? ` • Status moved to ${getStatusMeta(created.application.status).label}`
              : "";
          toast.success(
            eventType === "assessment"
              ? "Assessment added"
              : "Interview scheduled",
            {
              description: `${commonPayload.title}${movedTo}`,
            },
          );
          onClose();
        },
        onError: (err) => {
          setErrorMsg(
            extractApiErrorMessage(
              err,
              eventType === "assessment"
                ? "Could not add assessment"
                : "Could not schedule interview",
            ),
          );
        },
      },
    );
  };

  if (isLockedAppBlocked && lockedDefaultApp) {
    return (
      <div className="space-y-4">
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl bg-red-500/12 border-[1.5px] border-red-600/35 text-xs text-red-900 dark:text-rose-200"
        >
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Scheduling unavailable</p>
            <p className="leading-relaxed">
              Interviews and assessments cannot be scheduled while{" "}
              <strong>{lockedDefaultApp.company}</strong> is in{" "}
              <strong>{getStatusMeta(lockedDefaultApp.status).label}</strong>{" "}
              status. Move this application to an active stage first.
            </p>
          </div>
        </div>
        <div className="flex justify-end">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-red-500/12 border border-red-600/35 text-xs font-semibold text-red-800 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      {/* Event Type Switcher */}
      <div
        role="radiogroup"
        aria-label="Event type"
        className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#ece9df] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15"
      >
        {SCHEDULE_EVENT_TYPES.map((typeMeta) => {
          const active = eventType === typeMeta.key;
          const Icon =
            typeMeta.key === "assessment" ? ClipboardCheck : CalendarClock;
          return (
            <button
              key={typeMeta.key}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => handleEventTypeChange(typeMeta.key)}
              disabled={isPending}
              className={cn(
                "flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer",
                active
                  ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809]"
                  : "text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f2f0e8] border-[1.5px] border-transparent",
              )}
            >
              <Icon size={14} />
              <span>{typeMeta.label}</span>
            </button>
          );
        })}
      </div>

      {/* Application Selector */}
      {!defaultApplicationId &&
        (!isAppsLoading && eligibleApplications.length === 0 ? (
          <div className="p-3.5 rounded-xl bg-[#f5b700]/15 border-[1.5px] border-[#d99b00]/40 text-xs text-[#5c4300] dark:text-[#f5c438] space-y-2">
            <p className="font-semibold">
              No eligible applications available for scheduling.
            </p>
            <p className="text-[11px] opacity-90">
              Applications in Wishlist, Rejected, or Ghosted status cannot have
              interviews or assessments scheduled.
            </p>
            <Button variant="secondary" size="xs" asChild>
              <Link to="/applications" onClick={onClose}>
                Manage applications
              </Link>
            </Button>
          </div>
        ) : (
          <SelectField
            label="Job application"
            required
            value={selectedApplicationId}
            onChange={(e) => {
              setApplicationId(e.target.value);
              setCustomAppStatus(undefined);
            }}
            disabled={isPending || isAppsLoading}
            placeholder={
              isAppsLoading
                ? "Loading applications..."
                : "Select active application"
            }
            helperText="Wishlist, Rejected, and Ghosted roles are excluded."
            options={eligibleApplications.map((app) => ({
              value: app.id,
              label: `${app.company} — ${app.jobTitle} (${getStatusMeta(app.status).label})`,
            }))}
          />
        ))}

      <TextBox
        label={eventType === "assessment" ? "Assessment title" : "Interview title"}
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={
          eventType === "assessment"
            ? "e.g. HackerRank Backend Coding Test"
            : "e.g. Technical Round 1 — System Design"
        }
        disabled={isPending}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <SelectField
          label={eventType === "assessment" ? "Assessment type" : "Round type"}
          required
          value={roundType}
          onChange={(e) => {
            setRoundType(e.target.value as InterviewRoundType);
            setCustomAppStatus(undefined);
          }}
          options={roundOptions.map((r) => ({
            value: r.key,
            label: r.label,
          }))}
          disabled={isPending}
        />

        {eventType === "interview" ? (
          <SelectField
            label="Format"
            required
            value={mode}
            onChange={(e) => setMode(e.target.value as InterviewMode)}
            options={INTERVIEW_MODES.map((m) => ({
              value: m.key,
              label: m.label,
            }))}
            disabled={isPending}
          />
        ) : (
          <div>
            <TextBox
              label="Platform (optional)"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              placeholder="e.g. HackerRank, GitHub"
              list="hf-assessment-platforms"
              disabled={isPending}
            />
            <datalist id="hf-assessment-platforms">
              {COMMON_ASSESSMENT_PLATFORMS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <TextBox
          label={eventType === "assessment" ? "Due date & time" : "Date & time"}
          required
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          disabled={isPending}
        />

        <SelectField
          label={
            eventType === "assessment" ? "Time limit / Est. duration" : "Duration"
          }
          required
          value={
            INTERVIEW_DURATION_PRESETS.includes(
              Number(durationMinutes) as (typeof INTERVIEW_DURATION_PRESETS)[number],
            )
              ? durationMinutes
              : String(INTERVIEW_DEFAULT_DURATION_MINUTES)
          }
          onChange={(e) => setDurationMinutes(e.target.value)}
          options={INTERVIEW_DURATION_PRESETS.map((mins) => ({
            value: String(mins),
            label:
              mins < 60
                ? `${mins} minutes`
                : mins === 60
                  ? "1 hour"
                  : `${mins / 60} hours`,
          }))}
          disabled={isPending}
        />
      </div>

      {eventType === "interview" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {mode === "video" ? (
            <TextBox
              label="Meeting link"
              type="url"
              value={meetingLink}
              onChange={(e) => setMeetingLink(e.target.value)}
              placeholder="https://meet.google.com/..."
              disabled={isPending}
            />
          ) : (
            <TextBox
              label={mode === "phone" ? "Phone / Dial-in" : "Office location"}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={
                mode === "phone"
                  ? "+91 80-4000-1234"
                  : "HQ Building, Floor 4, Room B"
              }
              disabled={isPending}
            />
          )}

          <TextBox
            label="Interviewer (optional)"
            value={interviewer}
            onChange={(e) => setInterviewer(e.target.value)}
            placeholder="e.g. Priya Nair (Staff Engineer)"
            disabled={isPending}
          />
        </div>
      ) : (
        <TextBox
          label="Assessment link (optional)"
          type="url"
          value={assessmentLink}
          onChange={(e) => setAssessmentLink(e.target.value)}
          placeholder="https://www.hackerrank.com/..."
          disabled={isPending}
        />
      )}

      {/* Automatic Application Status Update Preview & Selector (on create) */}
      {!isEditing && selectedApplication && (
        <div className="rounded-xl bg-[#f6f4ed] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
              Application Status Update
            </span>
            <div className="flex items-center gap-1.5">
              <StatusBadge status={selectedApplication.status} size="xs" />
              {effectiveAppStatus &&
                effectiveAppStatus !== selectedApplication.status && (
                  <>
                    <ArrowRight
                      size={12}
                      className="text-[#5c5a54] dark:text-[#9e9b91]"
                      aria-hidden="true"
                    />
                    <StatusBadge status={effectiveAppStatus} size="xs" />
                  </>
                )}
            </div>
          </div>

          <SelectField
            aria-label="Update linked application status"
            size="sm"
            value={effectiveAppStatus}
            onChange={(e) =>
              setCustomAppStatus(e.target.value as ApplicationStatus | "")
            }
            disabled={isPending}
            options={[
              {
                value: "",
                label: `Keep current (${getStatusMeta(selectedApplication.status).label})`,
              },
              ...schedulableAppStatusOptions
                .filter((s) => s.key !== selectedApplication.status)
                .map((s) => ({
                  value: s.key,
                  label:
                    s.key === suggestedAppStatus
                      ? `Move to ${s.label} (recommended for ${getInterviewRoundTypeMeta(roundType).label})`
                      : `Move to ${s.label}`,
                })),
            ]}
          />
        </div>
      )}

      {isEditing && (
        <SelectField
          label={eventType === "assessment" ? "Assessment status" : "Interview status"}
          required
          value={status}
          onChange={(e) => setStatus(e.target.value as InterviewStatus)}
          options={statusOptions.map((s) => ({
            value: s.key,
            label: getScheduleStatusLabel(s.key, eventType),
          }))}
          disabled={isPending}
        />
      )}

      <TextArea
        label={
          eventType === "assessment"
            ? "Instructions & notes (optional)"
            : "Preparation notes (optional)"
        }
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={
          eventType === "assessment"
            ? "Scope, submission requirements, tech stack, or topics to review..."
            : "Topics to revise, questions to ask, or recruiter instructions..."
        }
        disabled={isPending}
      />

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={onClose}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary-blue"
          size="sm"
          loading={isPending}
          disabled={
            !isEditing &&
            eligibleApplications.length === 0 &&
            !defaultApplicationId
          }
        >
          {isEditing
            ? "Save changes"
            : eventType === "assessment"
              ? "Add assessment"
              : "Schedule interview"}
        </Button>
      </div>
    </form>
  );
}

export function InterviewModal({
  isOpen,
  onClose,
  interview,
  defaultApplicationId,
  defaultEventType = "interview",
}: InterviewModalProps) {
  const isEditing = Boolean(interview);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      title={
        isEditing
          ? interview?.eventType === "assessment"
            ? "Edit assessment"
            : "Edit scheduled interview"
          : "Schedule interview or assessment"
      }
      description={
        isEditing
          ? "Update timing, format, links, notes, or status."
          : "Scheduling automatically advances the linked application status."
      }
    >
      <InterviewForm
        key={`${interview?.id ?? "new"}-${defaultApplicationId ?? ""}-${defaultEventType}-${isOpen ? "open" : "closed"}`}
        interview={interview}
        defaultApplicationId={defaultApplicationId}
        defaultEventType={defaultEventType}
        onClose={onClose}
      />
    </Modal>
  );
}
