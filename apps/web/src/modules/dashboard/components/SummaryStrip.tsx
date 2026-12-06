import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Award,
  Briefcase,
  Layers,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { DashboardOverview } from "../types/dashboard.types";

interface SummaryStripProps {
  overview?: DashboardOverview;
  isLoading?: boolean;
}

export function SummaryStrip({ overview, isLoading = false }: SummaryStripProps) {
  const navigate = useNavigate();

  if (isLoading || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={`kpi-skeleton-${i}`}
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

  const cards = [
    {
      id: "total",
      label: "Total Applications",
      value: overview.totalApplications,
      subtext: `${overview.submittedApplications} submitted`,
      icon: Briefcase,
      highlight: true,
      iconClass:
        "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5]",
      to: "/applications",
    },
    {
      id: "active",
      label: "Active Pipeline",
      value: overview.activeApplications,
      subtext: "In progress right now",
      icon: Layers,
      highlight: false,
      iconClass:
        "bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/25",
      to: "/board",
    },
    {
      id: "response",
      label: "Response Rate",
      value: `${overview.responseRate}%`,
      subtext: `${overview.respondedCount} responded • ${overview.interviewRate}% rounds`,
      icon: TrendingUp,
      highlight: false,
      iconClass:
        "bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/25",
      to: "/applications",
    },
    {
      id: "offers",
      label: "Offers & Selected",
      value: overview.offerCount,
      subtext: `${overview.interviewedCount} reached interview rounds`,
      icon: Award,
      highlight: false,
      iconClass:
        "bg-emerald-500/15 text-emerald-900 dark:text-emerald-300 border-[1.5px] border-emerald-600/35",
      to: "/applications?status=offer,selected",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <button
            key={card.id}
            type="button"
            onClick={() => navigate(card.to)}
            className={cn(
              "group relative bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 text-left shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_#141413] dark:hover:shadow-[4px_4px_0_0_#070809] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all duration-150 cursor-pointer flex items-start justify-between gap-3",
              card.highlight &&
                "bg-gradient-to-br from-[#ffffff] to-[#fef9e7] dark:from-[#1b1d22] dark:to-[#222018]",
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

            <ArrowUpRight
              size={15}
              className="text-[#5c5a54] dark:text-[#9e9b91] group-hover:text-[#141413] dark:group-hover:text-[#f5c438] shrink-0 transition-colors"
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
