import { useState } from "react";
import {
  INTERVIEW_DEFAULT_DURATION_MINUTES,
  INTERVIEW_DURATION_PRESETS,
  INTERVIEW_MODES,
  INTERVIEW_ROUND_TYPES,
  SCHEDULED_INTERVIEW_STATUSES,
  type InterviewMode,
  type InterviewRoundType,
  type InterviewStatus,
} from "@hireflow/shared";
import {
  Button,
  Modal,
  SelectField,
  TextArea,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useApplicationsList } from "@/modules/applications/hooks/use-applications.hooks";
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
}

function InterviewForm({
  interview,
  defaultApplicationId,
  onClose,
}: {
  interview?: ScheduledInterview | null;
  defaultApplicationId?: string;
  onClose: () => void;
}) {
  const isEditing = Boolean(interview);
  const { data: applications = [], isLoading: isAppsLoading } =
    useApplicationsList({
      sortBy: "updatedAt",
      sortOrder: "desc",
    });

  const createMutation = useCreateInterview();
  const updateMutation = useUpdateInterview();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [applicationId, setApplicationId] = useState(
    interview?.applicationId ?? defaultApplicationId ?? "",
  );
  const [title, setTitle] = useState(interview?.title ?? "");
  const [roundType, setRoundType] = useState<InterviewRoundType>(
    interview?.roundType ?? "technical",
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
  const [notes, setNotes] = useState(interview?.notes ?? "");
  const [status, setStatus] = useState<InterviewStatus>(
    interview?.status ?? "scheduled",
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedApplicationId =
    applicationId || defaultApplicationId || applications[0]?.id || "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedApplicationId) {
      setErrorMsg("Please link this interview to a job application.");
      return;
    }
    if (!title.trim()) {
      setErrorMsg("Interview title is required.");
      return;
    }
    if (!scheduledAt) {
      setErrorMsg("Please choose a date and time for the interview.");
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

    if (meetingLink.trim()) {
      try {
        const parsedUrl = new URL(meetingLink.trim());
        if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
          setErrorMsg("Meeting link must start with http:// or https://");
          return;
        }
      } catch {
        setErrorMsg("Please enter a valid meeting URL.");
        return;
      }
    }

    setErrorMsg(null);

    const payload = {
      applicationId: selectedApplicationId,
      title: title.trim(),
      roundType,
      scheduledAt: parsedDate.toISOString(),
      durationMinutes: Math.round(durationNum),
      mode,
      meetingLink: meetingLink.trim(),
      location: location.trim(),
      interviewer: interviewer.trim(),
      notes: notes.trim(),
      status: isEditing ? status : "scheduled",
    };

    if (isEditing && interview) {
      updateMutation.mutate(
        { id: interview.id, payload },
        {
          onSuccess: () => {
            toast.success("Interview updated", {
              description: payload.title,
            });
            onClose();
          },
          onError: (err) => {
            setErrorMsg(
              extractApiErrorMessage(err, "Could not update interview"),
            );
          },
        },
      );
      return;
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        toast.success("Interview scheduled", {
          description: payload.title,
        });
        onClose();
      },
      onError: (err) => {
        setErrorMsg(
          extractApiErrorMessage(err, "Could not schedule interview"),
        );
      },
    });
  };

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

      {!defaultApplicationId && (
        <SelectField
          label="Job application"
          required
          value={selectedApplicationId}
          onChange={(e) => setApplicationId(e.target.value)}
          disabled={isPending || isAppsLoading}
          placeholder={
            isAppsLoading ? "Loading applications..." : "Select application"
          }
          options={applications.map((app) => ({
            value: app.id,
            label: `${app.company} — ${app.jobTitle}`,
          }))}
        />
      )}

      <TextBox
        label="Interview title"
        required
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="e.g. Technical Round 1 — System Design"
        disabled={isPending}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <SelectField
          label="Round type"
          required
          value={roundType}
          onChange={(e) => setRoundType(e.target.value as InterviewRoundType)}
          options={INTERVIEW_ROUND_TYPES.map((r) => ({
            value: r.key,
            label: r.label,
          }))}
          disabled={isPending}
        />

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
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <TextBox
          label="Date & time"
          required
          type="datetime-local"
          value={scheduledAt}
          onChange={(e) => setScheduledAt(e.target.value)}
          disabled={isPending}
        />

        <SelectField
          label="Duration"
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

      {isEditing && (
        <SelectField
          label="Interview status"
          required
          value={status}
          onChange={(e) => setStatus(e.target.value as InterviewStatus)}
          options={SCHEDULED_INTERVIEW_STATUSES.map((s) => ({
            value: s.key,
            label: s.label,
          }))}
          disabled={isPending}
        />
      )}

      <TextArea
        label="Preparation notes (optional)"
        rows={3}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Topics to revise, questions to ask, or recruiter instructions..."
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
          disabled={!isEditing && applications.length === 0 && !defaultApplicationId}
        >
          {isEditing ? "Save changes" : "Schedule interview"}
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
}: InterviewModalProps) {
  const isEditing = Boolean(interview);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-xl"
      title={isEditing ? "Edit scheduled interview" : "Schedule an interview"}
      description={
        isEditing
          ? "Update timing, format, meeting details, or interview status."
          : "Keep upcoming interview rounds organized with links and prep notes."
      }
    >
      <InterviewForm
        key={`${interview?.id ?? "new"}-${defaultApplicationId ?? ""}-${isOpen ? "open" : "closed"}`}
        interview={interview}
        defaultApplicationId={defaultApplicationId}
        onClose={onClose}
      />
    </Modal>
  );
}
