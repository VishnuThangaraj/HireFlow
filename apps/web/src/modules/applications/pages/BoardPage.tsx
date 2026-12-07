import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import {
  Columns3,
  GripVertical,
  List,
  MapPin,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  WORK_TYPE_LABELS,
  getStatusMeta,
  type ApplicationSortField,
  type ApplicationStatus,
  type StatusStage,
  type WorkType,
} from "@hireflow/shared";
import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import {
  useApplicationsList,
  useChangeApplicationStatus,
} from "../hooks/use-applications.hooks";
import type { JobApplication } from "../types/application.types";
import { StatusUpdateModal } from "../components/StatusUpdateModal";
import { CompanyAvatar } from "../components/CompanyAvatar";
import { ApplicationsFilterCard } from "../components/ApplicationsFilterCard";
import { formatShortDate } from "../utils/date.utils";
import { cn } from "@/lib/utils";

const STAGE_OPTIONS: readonly { value: StatusStage; label: string }[] = [
  { value: "planned", label: "Planned" },
  { value: "active", label: "Active" },
  { value: "interview", label: "Interview" },
  { value: "positive", label: "Offer / Selected" },
  { value: "closed", label: "Closed" },
];

interface KanbanCardProps {
  application: JobApplication;
  onOpenMoveModal: (app: JobApplication) => void;
  isOverlay?: boolean;
}

function KanbanCardContent({
  application,
  onOpenMoveModal,
  dragHandleProps,
  isDragging = false,
  isOverlay = false,
}: KanbanCardProps & {
  dragHandleProps?: Record<string, unknown>;
  isDragging?: boolean;
}) {
  return (
    <div
      className={cn(
        "bg-[#ffffff] dark:bg-[#1b1d22] rounded-xl border-[1.5px] border-[#141413]/75 dark:border-[#e5e1d5]/25 p-3.5 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[3px_3px_0_0_#141413] dark:hover:shadow-[3px_3px_0_0_#070809] transition-all space-y-2.5",
        isDragging && "opacity-35",
        isOverlay &&
          "shadow-[5px_5px_0_0_#141413] ring-2 ring-[#f5b700] rotate-[1deg]",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <CompanyAvatar
            company={application.company}
            companyWebsite={application.companyWebsite}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <Link
              to={`/applications/${application.id}`}
              className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] hover:underline underline-offset-2 line-clamp-2 leading-snug"
            >
              {application.jobTitle}
            </Link>
            <p className="text-xs text-[#474642] dark:text-[#c6c3b8] mt-0.5 truncate font-medium">
              {application.company}
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label={`Drag ${application.company} ${application.jobTitle}`}
          className="p-1 -mr-1 rounded-md text-[#5c5a54] hover:text-[#141413] dark:hover:text-[#f5c438] hover:bg-[#ece9df] dark:hover:bg-[#23262d] cursor-grab active:cursor-grabbing shrink-0"
          {...dragHandleProps}
        >
          <GripVertical size={15} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
        <Chip variant="neutral" size="xs">
          {WORK_TYPE_LABELS[application.workType]}
        </Chip>
        <span className="inline-flex items-center gap-1 truncate max-w-36">
          <MapPin size={10} className="shrink-0" />
          <span className="truncate">{application.location}</span>
        </span>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12 text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
        <span className="font-mono-label">
          {formatShortDate(application.appliedDate)}
        </span>

        {!isOverlay && (
          <button
            type="button"
            onClick={() => onOpenMoveModal(application)}
            aria-label={`Move status for ${application.company}`}
            title="Move status or add note"
            className="inline-flex items-center gap-1 font-bold text-[#141413] dark:text-[#f5c438] hover:underline cursor-pointer"
          >
            <RefreshCw size={11} />
            <span>Move</span>
          </button>
        )}
      </div>
    </div>
  );
}

function DraggableKanbanCard({
  application,
  onOpenMoveModal,
}: KanbanCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: application.id,
      data: { status: application.status },
    });

  const style = transform
    ? {
        transform: CSS.Translate.toString(transform),
      }
    : undefined;

  return (
    <div ref={setNodeRef} style={style}>
      <KanbanCardContent
        application={application}
        onOpenMoveModal={onOpenMoveModal}
        dragHandleProps={{ ...attributes, ...listeners }}
        isDragging={isDragging}
      />
    </div>
  );
}

function KanbanColumn({
  statusKey,
  items,
  onOpenMoveModal,
  onAddInColumn,
  isExpanded = false,
}: {
  statusKey: ApplicationStatus;
  items: JobApplication[];
  onOpenMoveModal: (app: JobApplication) => void;
  onAddInColumn: (status: ApplicationStatus) => void;
  isExpanded?: boolean;
}) {
  const meta = getStatusMeta(statusKey);
  const { setNodeRef, isOver } = useDroppable({
    id: statusKey,
  });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${meta.label} column (${items.length})`}
      className={cn(
        "shrink-0 flex flex-col rounded-[14px] bg-[#ece9df]/80 dark:bg-[#181a1f] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 border-t-4 transition-colors min-h-64",
        isExpanded
          ? "w-80 h-full max-h-full"
          : "w-74 max-h-[calc(100vh-18rem)]",
        meta.columnAccentClass,
        isOver &&
          "ring-2 ring-[#f5b700] dark:ring-[#f5c438] bg-[#f5b700]/15 dark:bg-[#f5c438]/12",
      )}
    >
      <header className="px-4 py-3 flex items-center justify-between gap-2 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn("w-2.5 h-2.5 rounded-full shrink-0", meta.dotClass)}
            aria-hidden="true"
          />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413] dark:text-[#f2f0e8] truncate">
            {meta.label}
          </h3>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="font-mono-label px-2 py-0.5 rounded-md bg-[#ffffff] dark:bg-[#1b1d22] text-xs font-bold text-[#141413] dark:text-[#f2f0e8] border border-[#141413]/20 dark:border-[#e5e1d5]/20">
            {items.length}
          </span>
          <button
            type="button"
            onClick={() => onAddInColumn(statusKey)}
            aria-label={`Add application in ${meta.label}`}
            title={`Add in ${meta.label}`}
            className="w-6 h-6 rounded-md flex items-center justify-center text-[#5c5a54] dark:text-[#9e9b91] hover:text-[#141413] dark:hover:text-[#f5c438] hover:bg-[#ffffff] dark:hover:bg-[#23262d] border border-transparent hover:border-[#141413]/20 dark:hover:border-[#e5e1d5]/20 transition-colors cursor-pointer"
          >
            <Plus size={13} strokeWidth={2.5} />
          </button>
        </div>
      </header>

      <div className="p-2.5 flex-1 overflow-y-auto hf-scrollbar space-y-2.5 min-h-32">
        {items.length === 0 ? (
          <div className="h-24 rounded-xl border-[1.5px] border-dashed border-[#141413]/20 dark:border-[#e5e1d5]/20 flex flex-col items-center justify-center text-center px-3">
            <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91]">
              Drop cards here
            </p>
            <button
              type="button"
              onClick={() => onAddInColumn(statusKey)}
              className="mt-1 text-[11px] font-bold text-[#141413] dark:text-[#f5c438] hover:underline cursor-pointer"
            >
              + Add
            </button>
          </div>
        ) : (
          items.map((app) => (
            <DraggableKanbanCard
              key={app.id}
              application={app}
              onOpenMoveModal={onOpenMoveModal}
            />
          ))
        )}
      </div>
    </section>
  );
}

export function BoardPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [stageFilter, setStageFilter] = useState<StatusStage | "">("");
  const [workTypeFilter, setWorkTypeFilter] = useState<WorkType | "">("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<ApplicationSortField>("updatedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [moveModalApp, setMoveModalApp] = useState<JobApplication | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const navigate = useNavigate();
  const changeStatusMutation = useChangeApplicationStatus();

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!isExpanded) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !moveModalApp) {
        setIsExpanded(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [isExpanded, moveModalApp]);

  const {
    data: applications = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useApplicationsList({
    search: debouncedSearch.trim() || undefined,
    workType: workTypeFilter || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    sortBy,
    sortOrder,
  });

  const hasActiveFilters = Boolean(
    search.trim() || stageFilter || workTypeFilter || dateFrom || dateTo,
  );

  const clearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setStageFilter("");
    setWorkTypeFilter("");
    setDateFrom("");
    setDateTo("");
  };

  const visibleStatuses = useMemo(
    () =>
      stageFilter
        ? APPLICATION_STATUSES.filter((s) => s.stage === stageFilter)
        : APPLICATION_STATUSES,
    [stageFilter],
  );

  const visibleApplications = useMemo(
    () =>
      stageFilter
        ? applications.filter(
            (app) => getStatusMeta(app.status).stage === stageFilter,
          )
        : applications,
    [applications, stageFilter],
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor),
  );

  const groupedByStatus = useMemo(() => {
    const map = new Map<ApplicationStatus, JobApplication[]>();
    for (const s of visibleStatuses) {
      map.set(s.key, []);
    }
    for (const app of visibleApplications) {
      const list = map.get(app.status);
      if (list) list.push(app);
    }
    return map;
  }, [visibleApplications, visibleStatuses]);

  const activeStageCount = useMemo(
    () =>
      visibleStatuses.filter(
        (s) => (groupedByStatus.get(s.key)?.length ?? 0) > 0,
      ).length,
    [visibleStatuses, groupedByStatus],
  );

  const activeDragApp = useMemo(
    () => visibleApplications.find((a) => a.id === activeDragId) ?? null,
    [visibleApplications, activeDragId],
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDragId(null);
    const { active, over } = event;
    if (!over) return;

    const appId = String(active.id);
    const targetStatus = String(over.id) as ApplicationStatus;
    const draggedApp = applications.find((a) => a.id === appId);
    if (!draggedApp || draggedApp.status === targetStatus) return;

    const targetLabel = getStatusMeta(targetStatus).label;
    changeStatusMutation.mutate(
      {
        id: appId,
        payload: {
          status: targetStatus,
          note: `Moved to ${targetLabel} via Kanban board`,
        },
      },
      {
        onSuccess: () => {
          toast.success(`Moved to ${targetLabel}`, {
            description: `${draggedApp.company} — ${draggedApp.jobTitle}`,
          });
        },
        onError: (err) => {
          toast.error("Could not move card", extractApiErrorMessage(err));
        },
      },
    );
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 space-y-6 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">03 / Pipeline Kanban</div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
                Pipeline Board
              </h1>
              {!isLoading && (
                <span className="font-mono-label px-2.5 py-0.5 rounded-md bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] text-xs font-bold">
                  {visibleApplications.length}
                </span>
              )}
            </div>
            <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
              Drag cards between stages or click &ldquo;Move&rdquo; to update
              status with a note.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" asChild>
              <Link to="/applications">
                <List size={15} />
                <span>List view</span>
              </Link>
            </Button>
            <Button variant="primary-blue" size="md" asChild>
              <Link to="/applications/new" state={{ from: "/board" }}>
                <Plus size={16} strokeWidth={2.4} />
                <span>Add application</span>
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Filters & Sorting Card */}
      <ApplicationsFilterCard
        ariaLabel="Filter and sort board applications"
        search={search}
        onSearchChange={setSearch}
        secondaryFilter={{
          label: "Pipeline stage",
          ariaLabel: "Filter board by pipeline stage",
          value: stageFilter,
          placeholder: "All stages",
          options: STAGE_OPTIONS,
          onChange: (value) => setStageFilter(value as StatusStage | ""),
        }}
        workType={workTypeFilter}
        onWorkTypeChange={setWorkTypeFilter}
        dateFrom={dateFrom}
        onDateFromChange={setDateFrom}
        dateTo={dateTo}
        onDateToChange={setDateTo}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        sortOrder={sortOrder}
        onToggleSortOrder={() =>
          setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
        }
        resultCount={visibleApplications.length}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      {/* Kanban Board Content */}
      {isLoading ? (
        <div className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 p-5 overflow-hidden">
          <div className="flex gap-4 overflow-x-auto pb-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={`board-skeleton-${i}`}
                className="w-74 shrink-0 rounded-[14px] bg-[#ece9df]/70 dark:bg-[#181a1f] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 p-3 space-y-3 animate-pulse"
              >
                <div className="h-6 w-32 rounded-md bg-[#ffffff] dark:bg-[#23262d]" />
                <div className="h-28 rounded-xl bg-[#ffffff] dark:bg-[#23262d]" />
                <div className="h-28 rounded-xl bg-[#ffffff] dark:bg-[#23262d]" />
              </div>
            ))}
          </div>
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load pipeline board"
          description={extractApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : visibleApplications.length === 0 ? (
        <EmptyState
          icon={<Columns3 size={24} />}
          title={
            hasActiveFilters
              ? "No matching applications"
              : "Your Kanban board is empty"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search or clearing one or more filters."
              : "Add your first job application to organize opportunities across all 12 pipeline stages."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary-blue" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            ) : (
              <Button variant="primary-blue" size="md" asChild>
                <Link to="/applications/new" state={{ from: "/board" }}>
                  <Plus size={16} strokeWidth={2.4} />
                  <span>Add your first application</span>
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          {isExpanded && (
            <div
              aria-hidden="true"
              onClick={() => setIsExpanded(false)}
              className="fixed inset-0 z-40 bg-[#141413]/55 dark:bg-black/70 backdrop-blur-[2px]"
            />
          )}

          <section
            aria-label="Kanban pipeline stages"
            className={cn(
              "bg-[#ffffff] dark:bg-[#1b1d22] overflow-hidden flex flex-col",
              isExpanded
                ? "fixed inset-3 sm:inset-5 z-40 rounded-[16px] border-2 border-[#141413] dark:border-[#e5e1d5]/70 shadow-[6px_6px_0_0_#141413] dark:shadow-[6px_6px_0_0_#070809]"
                : "rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809]",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f] shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                  <Columns3 size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                    Pipeline Stages
                  </h2>
                  <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    Showing {visibleStatuses.length} stage
                    {visibleStatuses.length === 1 ? "" : "s"} • Drag &amp; drop
                    cards to update status
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-label text-[11px] font-semibold px-2.5 py-1 rounded-md bg-[#ffffff] dark:bg-[#1b1d22] text-[#474642] dark:text-[#c6c3b8] border border-[#141413]/15 dark:border-[#e5e1d5]/15">
                  {activeStageCount} ACTIVE STAGE
                  {activeStageCount === 1 ? "" : "S"}
                </span>

                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-pressed={isExpanded}
                >
                  {isExpanded ? (
                    <Minimize2 size={14} />
                  ) : (
                    <Maximize2 size={14} />
                  )}
                  <span>{isExpanded ? "Collapse view" : "Expand view"}</span>
                </Button>
              </div>
            </div>

            <div
              className={cn(
                "p-4 sm:p-5 bg-[#f6f4ed]/60 dark:bg-[#131417]/40",
                isExpanded && "flex-1 min-h-0 flex flex-col",
              )}
            >
              <DndContext
                sensors={sensors}
                collisionDetection={closestCorners}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              >
                <div
                  className={cn(
                    "flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                    isExpanded
                      ? "items-stretch flex-1 min-h-0"
                      : "items-start",
                  )}
                >
                  {visibleStatuses.map((statusMeta) => (
                    <KanbanColumn
                      key={statusMeta.key}
                      statusKey={statusMeta.key}
                      items={groupedByStatus.get(statusMeta.key) ?? []}
                      isExpanded={isExpanded}
                      onOpenMoveModal={(app) => setMoveModalApp(app)}
                      onAddInColumn={(status) =>
                        navigate(
                          `/applications/new?status=${encodeURIComponent(status)}`,
                          { state: { from: "/board" } },
                        )
                      }
                    />
                  ))}
                </div>

                <DragOverlay>
                  {activeDragApp ? (
                    <div className={isExpanded ? "w-80" : "w-72"}>
                      <KanbanCardContent
                        application={activeDragApp}
                        onOpenMoveModal={() => {}}
                        isOverlay
                      />
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>
          </section>
        </>
      )}

      <StatusUpdateModal
        isOpen={Boolean(moveModalApp)}
        onClose={() => setMoveModalApp(null)}
        application={moveModalApp}
      />
    </div>
  );
}

export default BoardPage;
