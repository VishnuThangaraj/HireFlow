import { Link } from "react-router-dom";
import {
  CalendarClock,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  MapPin,
  Phone,
  Plus,
  Video,
} from "lucide-react";
import { INTERVIEW_MODE_LABELS } from "@hireflow/shared";
import { Button } from "@/components/ui";
import { CompanyAvatar } from "@/modules/applications/components/CompanyAvatar";
import { cn } from "@/lib/utils";
import type { ScheduledInterview } from "../types/interview.types";
import {
  formatCountdownLabel,
  formatDateTile,
  formatTimeRange,
} from "../utils/interview-date.utils";
import {
  InterviewRoundBadge,
  ScheduleEventTypeBadge,
} from "./InterviewBadge";

interface UpcomingInterviewsCardProps {
  interviews: ScheduledInterview[];
  totalCount?: number;
  isLoading?: boolean;
  onScheduleClick?: () => void;
}

export function UpcomingInterviewsCard({
  interviews,
  totalCount = interviews.length,
  isLoading = false,
  onScheduleClick,
}: UpcomingInterviewsCardProps) {
  return (
    <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/45 dark:bg-[#181a1f]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-[#f5b700]/25 dark:bg-[#f5c438]/20 text-[#141413] dark:text-[#f5c438] border-[1.5px] border-[#141413]/40 dark:border-[#f5c438]/40 flex items-center justify-center shrink-0">
            <CalendarClock size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-bold text-[#141413] dark:text-[#f2f0e8] truncate">
                Upcoming Interviews &amp; Assessments
              </h2>
              {!isLoading && totalCount > 0 && (
                <span className="font-mono-label text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413]/60">
                  {totalCount}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91] truncate">
              Your next scheduled calls, coding tests, and take-homes
            </p>
          </div>
        </div>

        <Link
          to="/interviews"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] dark:text-[#f5c438] px-2.5 py-1.5 rounded-lg hover:bg-[#f5b700]/20 dark:hover:bg-[#f5c438]/15 transition-colors shrink-0"
        >
          <span>View all</span>
          <ChevronRight size={14} />
        </Link>
      </div>

      <div className="p-5 sm:p-6">
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={`int-skel-${i}`}
                className="h-18 rounded-xl bg-[#ece9df] dark:bg-[#23262d]"
              />
            ))}
          </div>
        ) : interviews.length === 0 ? (
          <div className="py-8 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] text-[#5c5a54] dark:text-[#9e9b91] flex items-center justify-center mx-auto">
              <CalendarClock size={20} />
            </div>
            <p className="text-sm font-semibold text-[#141413] dark:text-[#f2f0e8]">
              No upcoming interviews or assessments
            </p>
            <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] max-w-sm mx-auto">
              Schedule your next round or assessment deadline to keep links,
              timing, and prep notes together.
            </p>
            <div className="pt-1">
              {onScheduleClick ? (
                <Button variant="secondary-blue" size="xs" onClick={onScheduleClick}>
                  <Plus size={13} />
                  <span>Schedule interview / assessment</span>
                </Button>
              ) : (
                <Button variant="secondary-blue" size="xs" asChild>
                  <Link to="/interviews">
                    <Plus size={13} />
                    <span>Schedule interview / assessment</span>
                  </Link>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#141413]/10 dark:divide-[#e5e1d5]/10">
            {interviews.map((item) => {
              const isAssessment = item.eventType === "assessment";
              const tile = formatDateTile(item.scheduledAt);
              const countdown = formatCountdownLabel(
                item.scheduledAt,
                item.durationMinutes,
              );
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Compact Calendar Tile */}
                    <div
                      className={cn(
                        "w-13 h-14 rounded-xl border-[1.5px] flex flex-col items-center justify-center shrink-0 leading-none",
                        countdown.isUrgent
                          ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809]"
                          : isAssessment
                            ? "bg-violet-500/12 dark:bg-violet-500/15 text-violet-950 dark:text-violet-200 border-violet-500/35"
                            : "bg-[#f6f4ed] dark:bg-[#181a1f] text-[#141413] dark:text-[#f2f0e8] border-[#141413]/25 dark:border-[#e5e1d5]/25",
                      )}
                    >
                      <span className="font-mono-label text-[9px] font-bold uppercase tracking-wider opacity-80">
                        {isAssessment ? "DUE" : tile.month}
                      </span>
                      <span className="text-lg font-bold mt-0.5 tabular-nums">
                        {tile.day}
                      </span>
                      <span className="font-mono-label text-[9px] uppercase opacity-75">
                        {isAssessment ? tile.month : tile.weekday}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/applications/${item.applicationId}`}
                          className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] hover:underline underline-offset-2 truncate"
                        >
                          {item.title}
                        </Link>
                        <ScheduleEventTypeBadge
                          eventType={item.eventType}
                          size="xs"
                        />
                        <InterviewRoundBadge roundType={item.roundType} size="xs" />
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#5c5a54] dark:text-[#9e9b91]">
                        {item.application && (
                          <Link
                            to={`/applications/${item.applicationId}`}
                            className="inline-flex items-center gap-1.5 font-semibold text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f5c438]"
                          >
                            <CompanyAvatar
                              company={item.application.company}
                              companyWebsite={item.application.companyWebsite}
                              size="xs"
                              className="w-4.5 h-4.5 rounded"
                            />
                            <span>{item.application.company}</span>
                          </Link>
                        )}
                        <span className="inline-flex items-center gap-1 font-mono-label text-[11px]">
                          <Clock size={11} />
                          {formatTimeRange(
                            item.scheduledAt,
                            item.durationMinutes,
                          )}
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
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 sm:pl-2">
                    <span
                      className={cn(
                        "font-mono-label text-[11px] font-semibold px-2.5 py-1 rounded-md border whitespace-nowrap",
                        countdown.isUrgent
                          ? "bg-[#f5b700]/25 text-[#5c4300] border-[#d99b00]/45 dark:bg-[#f5c438]/18 dark:text-[#f5c438] dark:border-[#f5c438]/40"
                          : "bg-[#ece9df] text-[#474642] border-[#141413]/15 dark:bg-[#23262d] dark:text-[#c6c3b8] dark:border-[#e5e1d5]/15",
                      )}
                    >
                      {countdown.label}
                    </span>

                    {actionLink && (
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
