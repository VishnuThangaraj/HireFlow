import { useState } from "react";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Check,
  Layers,
  MessageSquare,
} from "lucide-react";
import { getStatusMeta } from "@hireflow/shared";
import { cn } from "@/lib/utils";
import type { JobApplication } from "../types/application.types";

interface ApplicationsKpiStripProps {
  applications: JobApplication[];
  activeStatusFilter: string;
  onSelectStatusFilter: (status: string) => void;
  isLoading?: boolean;
}

const ACTIVE_STATUS_GROUP = "applied,screening";
const INTERVIEW_STATUS_GROUP = "round_1,round_2,round_3,hr_final";
const OFFER_STATUS_GROUP = "offer,selected";

export function ApplicationsKpiStrip({
  applications,
  activeStatusFilter,
  onSelectStatusFilter,
  isLoading = false,
}: ApplicationsKpiStripProps) {
  const [mountNow] = useState(() => Date.now());

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`apps-kpi-skeleton-${i}`}
            className="h-26 bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse p-4 flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-24 rounded bg-[#ece9df] dark:bg-[#23262d]" />
              <div className="h-6 w-14 rounded bg-[#ece9df] dark:bg-[#23262d]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;

  let wishlistCount = 0;
  let appliedCount = 0;
  let screeningCount = 0;
  let interviewCount = 0;
  let finalStageCount = 0;
  let offerCount = 0;
  let closedCount = 0;
  let addedLast7Days = 0;
  let remoteCount = 0;

  for (const app of applications) {
    const meta = getStatusMeta(app.status);
    if (app.status === "wishlist") wishlistCount += 1;
    else if (app.status === "applied") appliedCount += 1;
    else if (app.status === "screening") screeningCount += 1;
    else if (meta.stage === "interview") {
      interviewCount += 1;
      if (app.status === "hr_final") finalStageCount += 1;
    } else if (meta.stage === "positive") offerCount += 1;
    else if (meta.stage === "closed") closedCount += 1;

    if (app.workType === "remote") remoteCount += 1;
    if (mountNow - new Date(app.appliedDate).getTime() <= sevenDaysMs) {
      addedLast7Days += 1;
    }
  }

  const totalCount = applications.length;
  const activeCount = appliedCount + screeningCount;
  const submittedCount = totalCount - wishlistCount;
  const offerRate =
    submittedCount > 0 ? Math.round((offerCount / submittedCount) * 100) : 0;

  const cards = [
    {
      id: "total",
      label: "Total Applications",
      value: totalCount,
      subtext:
        totalCount === 0
          ? "No roles tracked yet"
          : `${addedLast7Days} this week • ${remoteCount} remote`,
      icon: Briefcase,
      highlight: true,
      filterValue: "",
      isSelected: activeStatusFilter === "",
      iconClass:
        "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5]",
    },
    {
      id: "active",
      label: "Applied & Screening",
      value: activeCount,
      subtext: `${appliedCount} applied • ${screeningCount} screening`,
      icon: Layers,
      highlight: false,
      filterValue: ACTIVE_STATUS_GROUP,
      isSelected: activeStatusFilter === ACTIVE_STATUS_GROUP,
      iconClass:
        "bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/25",
    },
    {
      id: "interviews",
      label: "Interview Rounds",
      value: interviewCount,
      subtext:
        interviewCount > 0
          ? `${finalStageCount} in HR / final • ${wishlistCount} wishlist`
          : `${wishlistCount} saved in wishlist`,
      icon: MessageSquare,
      highlight: false,
      filterValue: INTERVIEW_STATUS_GROUP,
      isSelected: activeStatusFilter === INTERVIEW_STATUS_GROUP,
      iconClass:
        "bg-indigo-500/15 text-indigo-900 dark:text-indigo-300 border-[1.5px] border-indigo-600/35",
    },
    {
      id: "offers",
      label: "Offers & Selected",
      value: offerCount,
      subtext: `${offerRate}% conversion • ${closedCount} closed`,
      icon: Award,
      highlight: false,
      filterValue: OFFER_STATUS_GROUP,
      isSelected: activeStatusFilter === OFFER_STATUS_GROUP,
      iconClass:
        "bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-[1.5px] border-emerald-600/35",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const canToggle = card.filterValue !== "";
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => {
              if (!canToggle) {
                onSelectStatusFilter("");
              } else {
                onSelectStatusFilter(
                  card.isSelected ? "" : card.filterValue,
                );
              }
            }}
            aria-pressed={card.isSelected}
            title={
              canToggle
                ? card.isSelected
                  ? `Clear ${card.label} filter`
                  : `Filter by ${card.label}`
                : "Show all applications"
            }
            className={cn(
              "group relative bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 text-left shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#141413] dark:hover:shadow-[4px_4px_0_0_#070809] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all duration-150 cursor-pointer flex items-start justify-between gap-3",
              card.highlight &&
                "bg-gradient-to-br from-[#ffffff] to-[#fef9e7] dark:from-[#1b1d22] dark:to-[#222018]",
              card.isSelected &&
                canToggle &&
                "ring-2 ring-[#f5b700] dark:ring-[#f5c438] border-[#141413] dark:border-[#f5c438]",
            )}
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={cn(
                  "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105",
                  card.iconClass,
                )}
              >
                <Icon size={19} />
              </div>

              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5c5a54] dark:text-[#9e9b91] truncate">
                  {card.label}
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] leading-tight mt-0.5 tabular-nums">
                  {card.value}
                </p>
                <p className="text-[11px] text-[#474642] dark:text-[#c6c3b8] truncate mt-1">
                  {card.subtext}
                </p>
              </div>
            </div>

            {card.isSelected && canToggle ? (
              <span className="w-5 h-5 rounded-md bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413] flex items-center justify-center shrink-0">
                <Check size={12} strokeWidth={2.8} />
              </span>
            ) : (
              <ArrowUpRight
                size={15}
                className="text-[#5c5a54] dark:text-[#9e9b91] group-hover:text-[#141413] dark:group-hover:text-[#f5c438] shrink-0 transition-colors"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
