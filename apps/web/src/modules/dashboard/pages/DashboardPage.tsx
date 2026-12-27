import { useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Calendar, Columns3, Plus } from "lucide-react";
import { Button, EmptyState, ErrorState } from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useAuth } from "@/modules/auth/hooks/use-auth.hooks";
import { UpcomingInterviewsCard } from "@/modules/interviews/components/UpcomingInterviewsCard";
import { InterviewModal } from "@/modules/interviews/components/InterviewModal";
import { useDashboardOverview } from "../hooks/use-dashboard.hooks";
import { SummaryStrip } from "../components/SummaryStrip";
import { StatusBreakdownChart } from "../components/StatusBreakdownChart";
import { ApplicationsOverTimeChart } from "../components/ApplicationsOverTimeChart";
import { RecentActivityCard } from "../components/RecentActivityCard";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function DashboardPage() {
  const { user } = useAuth();
  const [isInterviewModalOpen, setIsInterviewModalOpen] = useState(false);
  const {
    data: overview,
    isLoading,
    isError,
    error,
    refetch,
  } = useDashboardOverview();

  const firstName = user?.name?.split(" ")[0] || "there";
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 space-y-7 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">01 / Pipeline Overview</div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
              <span>{getGreeting()}, </span>
              <span className="inline-block px-2 py-0.5 bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] rounded-md border-[1.5px] border-[#141413] dark:border-[#e5e1d5]">
                {firstName}
              </span>
            </h1>

            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#5c5a54] dark:text-[#9e9b91]">
              <span className="font-mono-label inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ece9df] dark:bg-[#1b1d22] border border-[#141413]/15 dark:border-[#e5e1d5]/15 text-[#141413] dark:text-[#f2f0e8]">
                <Calendar size={12} />
                <span>{formattedDate}</span>
              </span>
              <span>Track progress, velocity, and recent transitions.</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" asChild>
              <Link to="/applications">
                <Briefcase size={15} />
                <span>Applications</span>
              </Link>
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <Link to="/board">
                <Columns3 size={15} />
                <span>Board</span>
              </Link>
            </Button>
            <Button variant="primary-blue" size="md" asChild>
              <Link to="/applications/new" state={{ from: "/dashboard" }}>
                <Plus size={16} strokeWidth={2.4} />
                <span>Add application</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {isError ? (
        <ErrorState
          title="Could not load dashboard overview"
          description={extractApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : (
        <>
          <SummaryStrip overview={overview} isLoading={isLoading} />

          {!isLoading && overview && overview.totalApplications === 0 ? (
            <EmptyState
              icon={<Briefcase size={24} />}
              title="Welcome to HireFlow"
              description="You haven't tracked any job applications yet. Add your first role to unlock status breakdowns, response rates, and your activity timeline."
              action={
                <Button variant="primary-blue" size="md" asChild>
                  <Link to="/applications/new" state={{ from: "/dashboard" }}>
                    <Plus size={16} strokeWidth={2.4} />
                    <span>Add your first application</span>
                  </Link>
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-12 lg:col-span-6">
                <ApplicationsOverTimeChart
                  buckets={overview?.applicationsOverTime ?? []}
                  countsByWorkType={
                    overview?.countsByWorkType ?? {
                      remote: 0,
                      hybrid: 0,
                      onsite: 0,
                    }
                  }
                  isLoading={isLoading}
                />
              </div>

              <div className="col-span-12 lg:col-span-6">
                <StatusBreakdownChart
                  counts={overview?.countsByStatus ?? []}
                  totalApplications={overview?.totalApplications ?? 0}
                  isLoading={isLoading}
                />
              </div>

              <div className="col-span-12">
                <UpcomingInterviewsCard
                  interviews={overview?.upcomingInterviews ?? []}
                  totalCount={overview?.upcomingInterviewsCount ?? 0}
                  isLoading={isLoading}
                  onScheduleClick={() => setIsInterviewModalOpen(true)}
                />
              </div>

              <div className="col-span-12">
                <RecentActivityCard
                  activities={overview?.recentActivity ?? []}
                  isLoading={isLoading}
                />
              </div>
            </div>
          )}
        </>
      )}

      <InterviewModal
        isOpen={isInterviewModalOpen}
        onClose={() => setIsInterviewModalOpen(false)}
      />
    </div>
  );
}

export default DashboardPage;
