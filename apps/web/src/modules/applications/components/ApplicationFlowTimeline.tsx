import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  GitCommitHorizontal,
  Sparkles,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  getStatusMeta,
  type ApplicationStatus,
} from "@hireflow/shared";
import { StatusBadge } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { JobApplication } from "../types/application.types";
import { formatDateTime, formatShortDate } from "../utils/date.utils";

interface ApplicationFlowTimelineProps {
  application: JobApplication;
  onSelectNextStage?: (status: ApplicationStatus) => void;
}

const TERMINAL_STATUSES = new Set<ApplicationStatus>([
  "selected",
  "rejected",
  "ghosted",
  "withdrawn",
]);

function formatDurationBetween(fromIso: string, toIso: string): string {
  const start = new Date(fromIso).getTime();
  const end = new Date(toIso).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return "";

  const diffMs = Math.max(0, end - start);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 60) return diffMins <= 1 ? "Instant" : `+${diffMins}m`;
  if (diffHours < 24) return `+${diffHours}h`;
  return `+${diffDays}d`;
}

function getPipelineDays(application: JobApplication): number {
  const appliedMs = new Date(application.appliedDate).getTime();
  if (Number.isNaN(appliedMs)) return 0;
  const endMs = TERMINAL_STATUSES.has(application.status)
    ? new Date(application.updatedAt).getTime()
    : Date.now();
  return Math.max(0, Math.floor((endMs - appliedMs) / 86400000));
}

export function ApplicationFlowTimeline({
  application,
  onSelectNextStage,
}: ApplicationFlowTimelineProps) {
  // Reconstruct chronological steps (oldest -> newest)
  const chronologicalSteps = [...application.statusHistory].sort(
    (a, b) => new Date(a.changedAt).getTime() - new Date(b.changedAt).getTime(),
  );

  const currentMeta = getStatusMeta(application.status);
  const isTerminal = TERMINAL_STATUSES.has(application.status);

  // Upcoming active stages after current stage order (excluding closed outcomes)
  const upcomingStages = isTerminal
    ? []
    : APPLICATION_STATUSES.filter(
        (s) =>
          s.order > currentMeta.order &&
          (s.stage === "active" ||
            s.stage === "interview" ||
            s.stage === "positive"),
      );

  const nextExpected = upcomingStages[0] ?? null;
  const pipelineDays = getPipelineDays(application);

  return (
    <section
      aria-label="Application pipeline flow"
      className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden"
    >
      {/* Top Bar */}
      <div className="px-5 sm:px-6 py-4 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
            <GitCommitHorizontal size={18} />
          </div>
          <div>
            <h2 className="text-[15px] font-bold text-[#141413] dark:text-[#f2f0e8]">
              Application Flow
            </h2>
            <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
              End-to-end progression from application to next round
            </p>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono-label inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ffffff] dark:bg-[#1b1d22] border border-[#141413]/15 dark:border-[#e5e1d5]/15 text-[#141413] dark:text-[#f2f0e8]">
            <Calendar size={12} />
            Applied {formatShortDate(application.appliedDate)}
          </span>
          <span className="font-mono-label inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ffffff] dark:bg-[#1b1d22] border border-[#141413]/15 dark:border-[#e5e1d5]/15 text-[#141413] dark:text-[#f2f0e8]">
            <Clock size={12} />
            {pipelineDays} {pipelineDays === 1 ? "day" : "days"} in flow
          </span>
          {nextExpected ? (
            <span className="font-mono-label inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#f5b700]/25 dark:bg-[#f5c438]/20 border border-[#141413]/25 dark:border-[#f5c438]/40 text-[#141413] dark:text-[#f5c438] font-semibold">
              <Sparkles size={12} />
              Next: {nextExpected.label}
            </span>
          ) : (
            <span className="font-mono-label px-2.5 py-1 rounded-md bg-[#ece9df] dark:bg-[#23262d] border border-[#141413]/20 text-[#474642] dark:text-[#c6c3b8]">
              Stage: {currentMeta.label}
            </span>
          )}
        </div>
      </div>

      {/* Horizontal Flow Stepper */}
      <div className="p-5 sm:p-6 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex items-stretch gap-2.5 min-w-max">
          {chronologicalSteps.map((step, idx) => {
            const meta = getStatusMeta(step.toStatus);
            const isCurrent = idx === chronologicalSteps.length - 1;
            const prevStep = idx > 0 ? chronologicalSteps[idx - 1] : null;
            const elapsed = prevStep
              ? formatDurationBetween(prevStep.changedAt, step.changedAt)
              : null;

            return (
              <div key={step.id} className="flex items-center gap-2.5">
                {idx > 0 && (
                  <div className="flex flex-col items-center gap-0.5 px-0.5 shrink-0">
                    {elapsed && (
                      <span className="font-mono-label text-[10px] font-semibold text-[#5c5a54] dark:text-[#9e9b91]">
                        {elapsed}
                      </span>
                    )}
                    <ArrowRight
                      size={16}
                      className="text-[#141413]/60 dark:text-[#e5e1d5]/60"
                      aria-hidden="true"
                    />
                  </div>
                )}

                <div
                  className={cn(
                    "w-52 rounded-xl p-3.5 border-[1.5px] flex flex-col justify-between gap-2.5 transition-all",
                    isCurrent
                      ? "bg-[#fef9e7] dark:bg-[#222018] border-[#141413] dark:border-[#f5c438] shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]"
                      : "bg-[#f6f4ed] dark:bg-[#181a1f] border-[#141413]/25 dark:border-[#e5e1d5]/20",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-label text-[10px] font-bold text-[#5c5a54] dark:text-[#9e9b91]">
                      STEP {String(idx + 1).padStart(2, "0")}
                    </span>
                    {isCurrent ? (
                      <span className="font-mono-label text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413]">
                        Current
                      </span>
                    ) : (
                      <span className="w-5 h-5 rounded-full bg-emerald-500/18 text-emerald-800 dark:text-emerald-300 border border-emerald-600/35 flex items-center justify-center">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <div>
                    <StatusBadge status={meta.key} size="sm" />
                  </div>

                  <div className="space-y-1">
                    <p className="font-mono-label text-[11px] text-[#474642] dark:text-[#c6c3b8]">
                      {formatDateTime(step.changedAt)}
                    </p>
                    {step.note && (
                      <p
                        title={step.note}
                        className="text-xs text-[#141413] dark:text-[#f2f0e8] line-clamp-2 leading-snug"
                      >
                        {step.note}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Upcoming Stages in Flow */}
          {upcomingStages.map((stage, uIdx) => {
            const isImmediateNext = uIdx === 0;
            const clickable = Boolean(onSelectNextStage);

            return (
              <div key={stage.key} className="flex items-center gap-2.5">
                <div className="flex flex-col items-center gap-0.5 px-0.5 shrink-0">
                  <ArrowRight
                    size={16}
                    className="text-[#5c5a54]/50 dark:text-[#9e9b91]/50"
                    aria-hidden="true"
                  />
                </div>

                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => onSelectNextStage?.(stage.key)}
                  title={
                    clickable
                      ? `Select "${stage.label}" in Move to Next Stage`
                      : stage.label
                  }
                  className={cn(
                    "w-44 text-left rounded-xl p-3.5 border-[1.5px] border-dashed flex flex-col justify-between gap-2 transition-all",
                    isImmediateNext
                      ? "border-[#d99b00] dark:border-[#f5c438]/70 bg-[#f5b700]/8 dark:bg-[#f5c438]/6 hover:bg-[#f5b700]/18 cursor-pointer"
                      : "border-[#141413]/20 dark:border-[#e5e1d5]/18 bg-transparent opacity-70 hover:opacity-100 hover:border-[#141413]/45 cursor-pointer",
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-label text-[10px] font-semibold text-[#5c5a54] dark:text-[#9e9b91]">
                      UPCOMING
                    </span>
                    {isImmediateNext && (
                      <span className="font-mono-label text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f5c438] border border-[#141413]/20 dark:border-[#f5c438]/30">
                        Next
                      </span>
                    )}
                  </div>

                  <div>
                    <StatusBadge status={stage.key} size="xs" />
                  </div>

                  <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91] leading-snug">
                    {clickable ? "Click to schedule / log" : stage.description}
                  </p>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
