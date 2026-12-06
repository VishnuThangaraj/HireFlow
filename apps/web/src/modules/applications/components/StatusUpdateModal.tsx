import { useState } from "react";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@hireflow/shared";
import {
  Button,
  Modal,
  SelectField,
  StatusBadge,
  TextArea,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useChangeApplicationStatus } from "../hooks/use-applications.hooks";
import type { JobApplication } from "../types/application.types";

interface StatusUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
  application: JobApplication | null;
  initialTargetStatus?: ApplicationStatus;
}

function StatusUpdateForm({
  application,
  initialTargetStatus,
  onClose,
}: {
  application: JobApplication;
  initialTargetStatus?: ApplicationStatus;
  onClose: () => void;
}) {
  const changeStatusMutation = useChangeApplicationStatus();

  const defaultTarget =
    initialTargetStatus && initialTargetStatus !== application.status
      ? initialTargetStatus
      : (APPLICATION_STATUSES.find((s) => s.key !== application.status)?.key ??
        application.status);

  const [targetStatus, setTargetStatus] =
    useState<ApplicationStatus>(defaultTarget);
  const [note, setNote] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isSameStatus = targetStatus === application.status;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSameStatus) {
      setErrorMsg("Choose a different status to record a transition.");
      return;
    }

    setErrorMsg(null);
    changeStatusMutation.mutate(
      {
        id: application.id,
        payload: {
          status: targetStatus,
          note: note.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          toast.success("Status updated", {
            description: `${application.company} moved to ${
              APPLICATION_STATUSES.find((s) => s.key === targetStatus)?.label ??
              targetStatus
            }`,
          });
          onClose();
        },
        onError: (err) => {
          setErrorMsg(extractApiErrorMessage(err, "Failed to update status"));
        },
      },
    );
  };

  return (
    <form
      id="status-update-form"
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      {errorMsg && (
        <div
          role="alert"
          className="px-3.5 py-2.5 rounded-xl bg-red-500/12 border border-red-600/35 text-xs font-semibold text-red-800 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#f6f4ed] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
        <span className="font-mono-label text-[11px] font-semibold uppercase tracking-wider text-[#5c5a54] dark:text-[#9e9b91]">
          Current status
        </span>
        <StatusBadge status={application.status} />
      </div>

      <SelectField
        label="New status"
        required
        value={targetStatus}
        onChange={(e) => setTargetStatus(e.target.value as ApplicationStatus)}
        options={APPLICATION_STATUSES.map((s) => ({
          value: s.key,
          label:
            s.key === application.status ? `${s.label} (current)` : s.label,
        }))}
        disabled={changeStatusMutation.isPending}
      />

      <TextArea
        label="Note (optional)"
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Interview date, interviewer feedback, offer details..."
        disabled={changeStatusMutation.isPending}
      />

      <div className="flex items-center justify-end gap-2.5 pt-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={onClose}
          disabled={changeStatusMutation.isPending}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary-blue"
          size="sm"
          loading={changeStatusMutation.isPending}
          disabled={isSameStatus}
        >
          Save status
        </Button>
      </div>
    </form>
  );
}

export function StatusUpdateModal({
  isOpen,
  onClose,
  application,
  initialTargetStatus,
}: StatusUpdateModalProps) {
  if (!application) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-md"
      title="Update application status"
      description={`${application.company} — ${application.jobTitle}`}
    >
      <StatusUpdateForm
        key={`${application.id}-${application.status}-${initialTargetStatus ?? ""}`}
        application={application}
        initialTargetStatus={initialTargetStatus}
        onClose={onClose}
      />
    </Modal>
  );
}
