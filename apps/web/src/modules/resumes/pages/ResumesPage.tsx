import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  ArrowDownUp,
  Briefcase,
  Check,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  Filter,
  FolderOpen,
  Lock,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  Button,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Modal,
  SelectField,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import {
  formatRelativeTime,
  formatShortDate,
} from "@/modules/applications/utils/date.utils";
import { cn } from "@/lib/utils";
import { resumesApi } from "../api/resumes.api";
import {
  useDeleteResume,
  useRenameResume,
  useResumesList,
  useUploadResume,
} from "../hooks/use-resumes.hooks";
import type { ResumeItem } from "../types/resume.types";

const ACCEPTED_EXTENSIONS = ".pdf,.doc,.docx,.txt,.rtf";
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const TABLE_VISIBLE_ROWS = 10;
const ESTIMATED_ROW_HEIGHT = 69;
const DEFAULT_HEADER_HEIGHT = 45;

type UsageFilter = "" | "used" | "unused";
type SortField = "createdAt" | "name" | "usageCount" | "bytes";

const SORT_OPTIONS = [
  { value: "createdAt", label: "Sort: Upload date" },
  { value: "name", label: "Sort: Name" },
  { value: "usageCount", label: "Sort: Jobs linked" },
  { value: "bytes", label: "Sort: File size" },
] as const;

const USAGE_FILTER_OPTIONS = [
  { value: "used", label: "Attached to jobs" },
  { value: "unused", label: "Unused only" },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf(".");
  return idx > 0 ? filename.slice(0, idx) : filename;
}

export function ResumesPage() {
  const {
    data: resumes = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useResumesList();
  const uploadMutation = useUploadResume();
  const renameMutation = useRenameResume();
  const deleteMutation = useDeleteResume();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const theadRef = useRef<HTMLTableSectionElement>(null);
  const [headerHeight, setHeaderHeight] = useState(DEFAULT_HEADER_HEIGHT);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState("");
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [search, setSearch] = useState("");
  const [usageFilter, setUsageFilter] = useState<UsageFilter>("");
  const [formatFilter, setFormatFilter] = useState("");
  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ResumeItem | null>(null);
  const [busyFileActionId, setBusyFileActionId] = useState<string | null>(null);

  const availableFormats = useMemo(() => {
    const set = new Set<string>();
    for (const r of resumes) {
      if (r.format) set.add(r.format.toLowerCase());
    }
    return Array.from(set)
      .sort()
      .map((fmt) => ({ value: fmt, label: fmt.toUpperCase() }));
  }, [resumes]);

  const stats = useMemo(() => {
    const inUse = resumes.filter((r) => r.usageCount > 0).length;
    const totalLinks = resumes.reduce((sum, r) => sum + r.usageCount, 0);
    return {
      total: resumes.length,
      inUse,
      unused: resumes.length - inUse,
      totalLinks,
    };
  }, [resumes]);

  const hasActiveFilters = Boolean(search.trim() || usageFilter || formatFilter);

  const filteredResumes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = resumes.filter((r) => {
      if (usageFilter === "used" && r.usageCount === 0) return false;
      if (usageFilter === "unused" && r.usageCount > 0) return false;
      if (formatFilter && r.format.toLowerCase() !== formatFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.originalFilename.toLowerCase().includes(q) ||
        r.linkedApplications.some(
          (app) =>
            app.company.toLowerCase().includes(q) ||
            app.jobTitle.toLowerCase().includes(q),
        )
      );
    });

    const direction = sortOrder === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name) * direction;
      }
      if (sortBy === "usageCount") {
        return (a.usageCount - b.usageCount) * direction;
      }
      if (sortBy === "bytes") {
        return (a.bytes - b.bytes) * direction;
      }
      return (
        (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) *
        direction
      );
    });
  }, [resumes, search, usageFilter, formatFilter, sortBy, sortOrder]);

  const rowVirtualizer = useVirtualizer({
    count: filteredResumes.length,
    getScrollElement: () => tableScrollRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    getItemKey: (index) => filteredResumes[index]?.id ?? index,
    overscan: 8,
  });

  useEffect(() => {
    const thead = theadRef.current;
    if (!thead) return;

    const observer = new ResizeObserver((entries) => {
      const height =
        entries[0]?.borderBoxSize?.[0]?.blockSize ?? thead.offsetHeight;
      if (height > 0) {
        setHeaderHeight(Math.ceil(height));
      }
    });

    observer.observe(thead);
    return () => observer.disconnect();
  }, [filteredResumes.length]);

  useEffect(() => {
    tableScrollRef.current?.scrollTo({ top: 0 });
  }, [search, usageFilter, formatFilter, sortBy, sortOrder]);

  const virtualRows = rowVirtualizer.getVirtualItems();
  const totalVirtualSize = rowVirtualizer.getTotalSize();
  const paddingTop = virtualRows.length > 0 ? virtualRows[0].start : 0;
  const paddingBottom =
    virtualRows.length > 0
      ? totalVirtualSize - virtualRows[virtualRows.length - 1].end
      : 0;

  const firstTenCount = Math.min(filteredResumes.length, TABLE_VISIBLE_ROWS);
  const tenthMeasurement =
    firstTenCount > 0
      ? rowVirtualizer.measurementsCache[firstTenCount - 1]
      : undefined;
  const firstTenRowsHeight = tenthMeasurement
    ? tenthMeasurement.end
    : firstTenCount * ESTIMATED_ROW_HEIGHT;
  const tableMaxHeight = headerHeight + firstTenRowsHeight;

  const clearFilters = () => {
    setSearch("");
    setUsageFilter("");
    setFormatFilter("");
  };

  const resetUploadModal = () => {
    setSelectedFile(null);
    setCustomName("");
    setIsDraggingOver(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const closeUploadModal = () => {
    if (uploadMutation.isPending) return;
    resetUploadModal();
    setIsUploadModalOpen(false);
  };

  const handleSelectFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size === 0) {
      toast.error("Empty file", "Please choose a non-empty resume file.");
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      toast.error("File too large", "Resume must be 10 MB or smaller.");
      return;
    }
    setSelectedFile(file);
    setCustomName(stripExtension(file.name));
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      fileInputRef.current?.click();
      return;
    }
    uploadMutation.mutate(
      { file: selectedFile, name: customName.trim() || undefined },
      {
        onSuccess: (created) => {
          toast.success("Resume uploaded", {
            description: `${created.name}${created.format ? `.${created.format}` : ""}`,
          });
          resetUploadModal();
          setIsUploadModalOpen(false);
        },
        onError: (err) => {
          toast.error("Upload failed", extractApiErrorMessage(err));
        },
      },
    );
  };

  const startRename = (resume: ResumeItem) => {
    setEditingId(resume.id);
    setEditingName(resume.name);
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingName("");
  };

  const submitRename = (resume: ResumeItem) => {
    const trimmed = editingName.trim();
    if (!trimmed) {
      toast.error("Invalid name", "Resume name cannot be empty.");
      return;
    }
    if (trimmed === resume.name) {
      cancelRename();
      return;
    }
    renameMutation.mutate(
      { id: resume.id, name: trimmed },
      {
        onSuccess: (updated) => {
          toast.success("Resume renamed", { description: updated.name });
          cancelRename();
        },
        onError: (err) => {
          toast.error("Could not rename resume", extractApiErrorMessage(err));
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success("Resume deleted", { description: deleteTarget.name });
        setDeleteTarget(null);
      },
      onError: (err) => {
        toast.error("Could not delete resume", extractApiErrorMessage(err));
      },
    });
  };

  const handlePreview = async (resume: ResumeItem) => {
    setBusyFileActionId(resume.id);
    try {
      await resumesApi.openPreview(resume);
    } catch (err) {
      toast.error("Could not open resume", extractApiErrorMessage(err));
    } finally {
      setBusyFileActionId(null);
    }
  };

  const handleDownload = async (resume: ResumeItem) => {
    setBusyFileActionId(resume.id);
    try {
      await resumesApi.download(resume);
    } catch (err) {
      toast.error("Could not download resume", extractApiErrorMessage(err));
    } finally {
      setBusyFileActionId(null);
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 space-y-6 max-w-7xl mx-auto">
      {/* Editorial Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">04 / Resume Library</div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
                Resumes
              </h1>
              {!isLoading && (
                <span className="font-mono-label px-2.5 py-0.5 rounded-md bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] text-xs font-bold">
                  {filteredResumes.length}
                </span>
              )}
            </div>
            <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
              Upload tailored resume versions, rename them cleanly, and link
              them to job applications.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" asChild>
              <Link to="/applications">
                <Briefcase size={15} />
                <span>Applications</span>
              </Link>
            </Button>
            <Button
              variant="primary-blue"
              size="md"
              onClick={() => setIsUploadModalOpen(true)}
            >
              <Plus size={16} strokeWidth={2.4} />
              <span>Upload resume</span>
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Summary Strip */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={`resume-kpi-skeleton-${i}`}
              className="h-24 bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse p-4 flex items-center gap-3.5"
            >
              <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 rounded bg-[#ece9df] dark:bg-[#23262d]" />
                <div className="h-6 w-14 rounded bg-[#ece9df] dark:bg-[#23262d]" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        !isError && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-linear-to-br from-[#ffffff] to-[#fef9e7] dark:from-[#1b1d22] dark:to-[#222018] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                <FileText size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Total Resumes
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.total}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  Stored via Cloudinary
                </p>
              </div>
            </div>

            <div className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/25 flex items-center justify-center shrink-0">
                <FileCheck2 size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Attached to Jobs
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.inUse}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  {stats.totalLinks} total job{" "}
                  {stats.totalLinks === 1 ? "link" : "links"}
                </p>
              </div>
            </div>

            <div className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f2f0e8] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/25 flex items-center justify-center shrink-0">
                <FolderOpen size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                  Unused Versions
                </p>
                <p className="text-2xl font-bold text-[#141413] dark:text-[#f2f0e8] mt-0.5 tabular-nums">
                  {stats.unused}
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] mt-0.5">
                  Eligible for deletion
                </p>
              </div>
            </div>
          </div>
        )
      )}

      {/* Filter & Sort Card (mirrors ApplicationsFilterCard) */}
      <section
        aria-label="Filter and sort resumes"
        className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 sm:p-5 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-6">
            <TextBox
              label="Search"
              size="sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Resume name, filename, or linked company..."
              startAdornment={<Search size={15} />}
            />
          </div>

          <div className="lg:col-span-3">
            <SelectField
              label="Usage"
              size="sm"
              value={usageFilter}
              onChange={(e) => setUsageFilter(e.target.value as UsageFilter)}
              placeholder="All resumes"
              options={USAGE_FILTER_OPTIONS}
            />
          </div>

          <div className="lg:col-span-3">
            <SelectField
              label="Format"
              size="sm"
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              placeholder="All formats"
              options={availableFormats}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12">
          <div className="flex items-center gap-2 text-xs text-[#474642] dark:text-[#c6c3b8]">
            <Filter size={13} />
            <span className="font-mono-label">
              {hasActiveFilters
                ? `${filteredResumes.length} FILTERED RESULT${filteredResumes.length === 1 ? "" : "S"}`
                : `${filteredResumes.length} TOTAL RESUME${filteredResumes.length === 1 ? "" : "S"}`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-md bg-[#f5b700]/25 hover:bg-[#f5b700]/40 text-[#141413] dark:text-[#f5c438] border border-[#141413]/20 dark:border-[#f5c438]/30 font-semibold cursor-pointer transition-colors"
              >
                <X size={12} />
                <span>Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <SelectField
              aria-label="Sort resumes by"
              size="sm"
              containerClassName="w-44"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              options={SORT_OPTIONS}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() =>
                setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
              }
              aria-label={`Sort order: ${sortOrder === "desc" ? "descending" : "ascending"}`}
              title={`Toggle sort direction (currently ${sortOrder === "desc" ? "descending" : "ascending"})`}
              className="rounded-[10px] h-9.5 px-3"
            >
              <ArrowDownUp size={14} />
              <span className="font-mono-label text-[11px] uppercase">
                {sortOrder}
              </span>
            </Button>
          </div>
        </div>
      </section>

      {/* Content */}
      {isLoading ? (
        <div className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 p-5 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={`resume-row-skeleton-${i}`}
              className="h-14 rounded-xl bg-[#ece9df] dark:bg-[#23262d] animate-pulse"
            />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Could not load resumes"
          description={extractApiErrorMessage(error)}
          onRetry={() => refetch()}
        />
      ) : filteredResumes.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} />}
          title={
            hasActiveFilters ? "No matching resumes" : "No resumes uploaded yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting your search or clearing one or more filters."
              : "Upload your first resume so you can attach it whenever you apply to a role."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary-blue" size="sm" onClick={clearFilters}>
                Clear all filters
              </Button>
            ) : (
              <Button
                variant="primary-blue"
                size="md"
                onClick={() => setIsUploadModalOpen(true)}
              >
                <Plus size={16} strokeWidth={2.4} />
                <span>Upload your first resume</span>
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop Table View (mirrors ApplicationsPage) */}
          <div className="hidden lg:block bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
            <div
              ref={tableScrollRef}
              style={
                filteredResumes.length > TABLE_VISIBLE_ROWS
                  ? { maxHeight: `${tableMaxHeight}px` }
                  : undefined
              }
              className="overflow-auto scrollbar-none [&::-webkit-scrollbar]:hidden"
            >
              <table className="w-full text-left border-separate border-spacing-0">
                <thead ref={theadRef} className="sticky top-0 z-10">
                  <tr className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#474642] dark:text-[#c6c3b8]">
                    <th className="py-3.5 px-5 bg-[#f2f0e9] dark:bg-[#181a1f] border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
                      Resume
                    </th>
                    <th className="py-3.5 px-4 bg-[#f2f0e9] dark:bg-[#181a1f] border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
                      Format &amp; Size
                    </th>
                    <th className="py-3.5 px-4 bg-[#f2f0e9] dark:bg-[#181a1f] border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
                      Jobs Linked
                    </th>
                    <th className="py-3.5 px-4 bg-[#f2f0e9] dark:bg-[#181a1f] border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
                      Uploaded
                    </th>
                    <th className="py-3.5 px-5 text-right bg-[#f2f0e9] dark:bg-[#181a1f] border-b-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {paddingTop > 0 && (
                    <tr aria-hidden="true">
                      <td
                        colSpan={5}
                        style={{ height: `${paddingTop}px` }}
                        className="p-0 border-0"
                      />
                    </tr>
                  )}
                  {virtualRows.map((virtualRow) => {
                    const resume = filteredResumes[virtualRow.index];
                    if (!resume) return null;
                    const isEditing = editingId === resume.id;
                    const isInUse = resume.usageCount > 0;
                    const isFileBusy = busyFileActionId === resume.id;
                    const rowBorderClass =
                      virtualRow.index < filteredResumes.length - 1
                        ? "border-b border-[#141413]/10 dark:border-[#e5e1d5]/10"
                        : "";

                    return (
                      <tr
                        key={resume.id}
                        data-index={virtualRow.index}
                        ref={rowVirtualizer.measureElement}
                        className="hover:bg-[#f6f4ed] dark:hover:bg-[#23262d] transition-colors"
                      >
                        <td className={`py-3.5 px-5 max-w-md ${rowBorderClass}`}>
                          <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-lg bg-[#f5b700]/25 dark:bg-[#f5c438]/20 border border-[#141413]/30 dark:border-[#f5c438]/40 text-[#141413] dark:text-[#f5c438] flex items-center justify-center shrink-0 mt-0.5">
                              <FileText size={16} />
                            </div>
                            <div className="min-w-0 flex-1">
                              {isEditing ? (
                                <div className="flex items-center gap-1.5">
                                  <TextBox
                                    size="sm"
                                    autoFocus
                                    value={editingName}
                                    onChange={(e) =>
                                      setEditingName(e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") {
                                        e.preventDefault();
                                        submitRename(resume);
                                      } else if (e.key === "Escape") {
                                        cancelRename();
                                      }
                                    }}
                                    disabled={renameMutation.isPending}
                                    aria-label="New resume name"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => submitRename(resume)}
                                    disabled={renameMutation.isPending}
                                    aria-label="Save resume name"
                                    className="p-2 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413] cursor-pointer shrink-0"
                                  >
                                    <Check size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={cancelRename}
                                    disabled={renameMutation.isPending}
                                    aria-label="Cancel rename"
                                    className="p-2 rounded-lg text-[#474642] hover:bg-[#ece9df] dark:text-[#c6c3b8] dark:hover:bg-[#23262d] cursor-pointer shrink-0"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handlePreview(resume)}
                                    className="font-bold text-[#141413] dark:text-[#f2f0e8] hover:underline underline-offset-2 block truncate text-left cursor-pointer max-w-full"
                                    title={`Open ${resume.name}`}
                                  >
                                    {resume.name}
                                  </button>
                                  <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] truncate mt-0.5">
                                    {resume.originalFilename}
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        </td>

                        <td
                          className={`py-3.5 px-4 whitespace-nowrap ${rowBorderClass}`}
                        >
                          <div className="flex flex-col items-start gap-1">
                            <Chip variant="amber" size="xs">
                              {resume.format
                                ? resume.format.toUpperCase()
                                : "FILE"}
                            </Chip>
                            <span className="font-mono-label text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                              {formatFileSize(resume.bytes)}
                            </span>
                          </div>
                        </td>

                        <td className={`py-3.5 px-4 ${rowBorderClass}`}>
                          {isInUse ? (
                            <div className="flex flex-wrap items-center gap-1.5 max-w-xs">
                              <Chip variant="blue" size="xs">
                                {resume.usageCount}{" "}
                                {resume.usageCount === 1 ? "job" : "jobs"}
                              </Chip>
                              {resume.linkedApplications
                                .slice(0, 2)
                                .map((app) => (
                                  <Link
                                    key={app.id}
                                    to={`/applications/${app.id}`}
                                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#f6f4ed] dark:bg-[#181a1f] border border-[#141413]/15 dark:border-[#e5e1d5]/15 hover:border-[#141413] dark:hover:border-[#f5c438] text-xs font-medium text-[#141413] dark:text-[#f2f0e8] truncate max-w-32 transition-colors"
                                    title={`${app.company} — ${app.jobTitle}`}
                                  >
                                    <span className="truncate">
                                      {app.company}
                                    </span>
                                  </Link>
                                ))}
                              {resume.linkedApplications.length > 2 && (
                                <span className="font-mono-label text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                                  +{resume.linkedApplications.length - 2}
                                </span>
                              )}
                            </div>
                          ) : (
                            <Chip variant="neutral" size="xs">
                              Unused
                            </Chip>
                          )}
                        </td>

                        <td
                          className={`py-3.5 px-4 whitespace-nowrap ${rowBorderClass}`}
                        >
                          <div className="font-mono-label text-xs text-[#474642] dark:text-[#c6c3b8]">
                            {formatShortDate(resume.createdAt)}
                          </div>
                          <div className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                            {formatRelativeTime(resume.updatedAt)}
                          </div>
                        </td>

                        <td
                          className={`py-3.5 px-5 text-right ${rowBorderClass}`}
                        >
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handlePreview(resume)}
                              disabled={isFileBusy}
                              title="Open resume preview"
                              aria-label={`Open ${resume.name}`}
                              className="p-2 rounded-lg text-[#474642] hover:text-[#141413] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:text-[#f2f0e8] dark:hover:bg-[#23262d] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <ExternalLink size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownload(resume)}
                              disabled={isFileBusy}
                              title="Download resume"
                              aria-label={`Download ${resume.name}`}
                              className="p-2 rounded-lg text-[#474642] hover:text-[#141413] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:text-[#f2f0e8] dark:hover:bg-[#23262d] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Download size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => startRename(resume)}
                              disabled={isEditing}
                              title="Rename resume"
                              aria-label={`Rename ${resume.name}`}
                              className="p-2 rounded-lg text-[#474642] hover:text-[#141413] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:text-[#f2f0e8] dark:hover:bg-[#23262d] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(resume)}
                              disabled={isInUse}
                              title={
                                isInUse
                                  ? `Attached to ${resume.usageCount} job${resume.usageCount === 1 ? "" : "s"} — unlink before deleting`
                                  : "Delete resume"
                              }
                              aria-label={`Delete ${resume.name}`}
                              className="p-2 rounded-lg text-[#474642] hover:text-red-700 hover:bg-red-500/12 dark:text-[#c6c3b8] dark:hover:text-rose-400 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-[#474642]"
                            >
                              {isInUse ? (
                                <Lock size={15} />
                              ) : (
                                <Trash2 size={15} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {paddingBottom > 0 && (
                    <tr aria-hidden="true">
                      <td
                        colSpan={5}
                        style={{ height: `${paddingBottom}px` }}
                        className="p-0 border-0"
                      />
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List (mirrors ApplicationsPage) */}
          <div className="lg:hidden space-y-3">
            {filteredResumes.map((resume) => {
              const isEditing = editingId === resume.id;
              const isInUse = resume.usageCount > 0;
              const isFileBusy = busyFileActionId === resume.id;

              return (
                <article
                  key={resume.id}
                  className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-lg bg-[#f5b700]/25 dark:bg-[#f5c438]/20 border border-[#141413]/30 dark:border-[#f5c438]/40 text-[#141413] dark:text-[#f5c438] flex items-center justify-center shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <TextBox
                              size="sm"
                              autoFocus
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  submitRename(resume);
                                } else if (e.key === "Escape") {
                                  cancelRename();
                                }
                              }}
                              disabled={renameMutation.isPending}
                              aria-label="New resume name"
                            />
                            <button
                              type="button"
                              onClick={() => submitRename(resume)}
                              disabled={renameMutation.isPending}
                              aria-label="Save resume name"
                              className="p-2 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border border-[#141413] cursor-pointer shrink-0"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={cancelRename}
                              disabled={renameMutation.isPending}
                              aria-label="Cancel rename"
                              className="p-2 rounded-lg text-[#474642] hover:bg-[#ece9df] dark:text-[#c6c3b8] dark:hover:bg-[#23262d] cursor-pointer shrink-0"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handlePreview(resume)}
                              className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] hover:underline truncate block text-left max-w-full cursor-pointer"
                            >
                              {resume.name}
                            </button>
                            <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] truncate">
                              {resume.originalFilename}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {isInUse ? (
                      <Chip variant="blue" size="xs">
                        {resume.usageCount}{" "}
                        {resume.usageCount === 1 ? "job" : "jobs"}
                      </Chip>
                    ) : (
                      <Chip variant="neutral" size="xs">
                        Unused
                      </Chip>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5c5a54] dark:text-[#9e9b91]">
                    <Chip variant="amber" size="xs">
                      {resume.format ? resume.format.toUpperCase() : "FILE"}
                    </Chip>
                    <span className="font-mono-label text-[11px]">
                      {formatFileSize(resume.bytes)}
                    </span>
                    <span>•</span>
                    <span className="font-mono-label text-[11px]">
                      {formatShortDate(resume.createdAt)}
                    </span>
                  </div>

                  {isInUse && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {resume.linkedApplications.slice(0, 3).map((app) => (
                        <Link
                          key={app.id}
                          to={`/applications/${app.id}`}
                          className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#f6f4ed] dark:bg-[#181a1f] border border-[#141413]/15 dark:border-[#e5e1d5]/15 text-[11px] font-medium text-[#141413] dark:text-[#f2f0e8] truncate max-w-40"
                        >
                          {app.company}
                        </Link>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12">
                    <button
                      type="button"
                      onClick={() => handlePreview(resume)}
                      disabled={isFileBusy}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] dark:text-[#f5c438] cursor-pointer"
                    >
                      <ExternalLink size={13} />
                      <span>Open preview</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownload(resume)}
                        disabled={isFileBusy}
                        aria-label={`Download ${resume.name}`}
                        className="p-1.5 rounded-lg text-[#474642] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:bg-[#23262d] cursor-pointer"
                      >
                        <Download size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => startRename(resume)}
                        disabled={isEditing}
                        aria-label={`Rename ${resume.name}`}
                        className="p-1.5 rounded-lg text-[#474642] hover:bg-[#f5b700]/25 dark:text-[#c6c3b8] dark:hover:bg-[#23262d] cursor-pointer"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(resume)}
                        disabled={isInUse}
                        aria-label={`Delete ${resume.name}`}
                        title={
                          isInUse
                            ? `Attached to ${resume.usageCount} job${resume.usageCount === 1 ? "" : "s"} — unlink before deleting`
                            : "Delete resume"
                        }
                        className="p-1.5 rounded-lg text-[#474642] hover:text-red-700 hover:bg-red-500/12 dark:text-[#c6c3b8] dark:hover:bg-red-950/40 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {isInUse ? <Lock size={14} /> : <Trash2 size={14} />}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Upload Resume Modal */}
      <Modal
        isOpen={isUploadModalOpen}
        onClose={closeUploadModal}
        maxWidthClass="max-w-lg"
        showCloseButton={false}
        title="Upload resume"
        description="Store a resume version in Cloudinary so you can attach it to applications."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={closeUploadModal}
              disabled={uploadMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="resume-upload-form"
              variant="primary-blue"
              size="sm"
              loading={uploadMutation.isPending}
            >
              <UploadCloud size={15} />
              <span>{selectedFile ? "Upload resume" : "Choose file"}</span>
            </Button>
          </>
        }
      >
        <form
          id="resume-upload-form"
          onSubmit={handleUploadSubmit}
          className="space-y-4"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            className="hidden"
            onChange={(e) => handleSelectFile(e.target.files?.[0])}
          />

          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingOver(false);
              handleSelectFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              "flex flex-col items-center justify-center text-center gap-2.5 border-2 border-dashed rounded-xl p-6 cursor-pointer transition-colors bg-[#f6f4ed]/70 dark:bg-[#181a1f]/70",
              isDraggingOver
                ? "border-[#141413] dark:border-[#f5c438] bg-[#f5b700]/15 dark:bg-[#f5c438]/12"
                : "border-[#141413]/25 dark:border-[#e5e1d5]/25 hover:border-[#141413] dark:hover:border-[#f5c438]",
            )}
          >
            <div className="w-11 h-11 rounded-xl bg-[#f5b700]/25 dark:bg-[#f5c438]/20 border-[1.5px] border-[#141413] dark:border-[#f5c438]/50 flex items-center justify-center text-[#141413] dark:text-[#f5c438]">
              <UploadCloud size={20} />
            </div>

            {selectedFile ? (
              <div className="space-y-0.5 max-w-full">
                <p className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8] truncate">
                  {selectedFile.name}
                </p>
                <p className="font-mono-label text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                  {formatFileSize(selectedFile.size)} • Click or drop to replace
                </p>
              </div>
            ) : (
              <div className="space-y-0.5">
                <p className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                  Drop your resume here, or click to browse
                </p>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91]">
                  PDF, DOC, DOCX, TXT, or RTF up to 10 MB
                </p>
              </div>
            )}
          </div>

          <TextBox
            label="Display name"
            size="sm"
            placeholder="e.g. Frontend Staff Resume 2026"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            disabled={uploadMutation.isPending}
            helperText="You can rename this anytime without affecting linked applications."
          />
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete resume?"
        description={
          deleteTarget
            ? `This will permanently delete "${deleteTarget.name}" from HireFlow and Cloudinary.`
            : ""
        }
        confirmLabel="Delete resume"
        destructive
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}

export default ResumesPage;
