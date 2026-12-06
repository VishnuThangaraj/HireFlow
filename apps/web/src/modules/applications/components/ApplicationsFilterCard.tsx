import { ArrowDownUp, Filter, Search, X } from "lucide-react";
import {
  APPLICATION_SORT_FIELDS,
  WORK_TYPES,
  type ApplicationSortField,
  type WorkType,
} from "@hireflow/shared";
import {
  Button,
  SelectField,
  TextBox,
  type SelectOption,
} from "@/components/ui";

const SORT_LABELS: Record<ApplicationSortField, string> = {
  appliedDate: "Applied date",
  updatedAt: "Last updated",
  company: "Company",
  jobTitle: "Job title",
  status: "Pipeline status",
};

interface SecondaryFilterConfig {
  label: string;
  ariaLabel?: string;
  value: string;
  placeholder: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}

interface ApplicationsFilterCardProps {
  ariaLabel?: string;
  search: string;
  onSearchChange: (value: string) => void;
  secondaryFilter: SecondaryFilterConfig;
  workType: WorkType | "";
  onWorkTypeChange: (value: WorkType | "") => void;
  dateFrom: string;
  onDateFromChange: (value: string) => void;
  dateTo: string;
  onDateToChange: (value: string) => void;
  sortBy: ApplicationSortField;
  onSortByChange: (value: ApplicationSortField) => void;
  sortOrder: "asc" | "desc";
  onToggleSortOrder: () => void;
  resultCount: number;
  hasActiveFilters: boolean;
  onClearFilters: () => void;
}

/**
 * Shared editorial filter and sort card used by both ApplicationsPage and BoardPage.
 */
export function ApplicationsFilterCard({
  ariaLabel = "Filter and sort applications",
  search,
  onSearchChange,
  secondaryFilter,
  workType,
  onWorkTypeChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onToggleSortOrder,
  resultCount,
  hasActiveFilters,
  onClearFilters,
}: ApplicationsFilterCardProps) {
  return (
    <section
      aria-label={ariaLabel}
      className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 p-4 sm:p-5 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] space-y-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4">
          <TextBox
            label="Search"
            size="sm"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Company, role, location, source..."
            startAdornment={<Search size={15} />}
          />
        </div>

        <div className="lg:col-span-2">
          <SelectField
            label={secondaryFilter.label}
            aria-label={secondaryFilter.ariaLabel}
            size="sm"
            value={secondaryFilter.value}
            onChange={(e) => secondaryFilter.onChange(e.target.value)}
            placeholder={secondaryFilter.placeholder}
            options={secondaryFilter.options}
          />
        </div>

        <div className="lg:col-span-2">
          <SelectField
            label="Work type"
            size="sm"
            value={workType}
            onChange={(e) => onWorkTypeChange(e.target.value as WorkType | "")}
            placeholder="All work types"
            options={WORK_TYPES.map((w) => ({
              value: w.key,
              label: w.label,
            }))}
          />
        </div>

        <div className="lg:col-span-2">
          <TextBox
            label="Applied from"
            type="date"
            size="sm"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
          />
        </div>

        <div className="lg:col-span-2">
          <TextBox
            label="Applied to"
            type="date"
            size="sm"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12">
        <div className="flex items-center gap-2 text-xs text-[#474642] dark:text-[#c6c3b8]">
          <Filter size={13} />
          <span className="font-mono-label">
            {hasActiveFilters
              ? `${resultCount} FILTERED RESULT${resultCount === 1 ? "" : "S"}`
              : `${resultCount} TOTAL APPLICATION${resultCount === 1 ? "" : "S"}`}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1 ml-1 px-2.5 py-1 rounded-md bg-[#f5b700]/25 hover:bg-[#f5b700]/40 text-[#141413] dark:text-[#f5c438] border border-[#141413]/20 dark:border-[#f5c438]/30 font-semibold cursor-pointer transition-colors"
            >
              <X size={12} />
              <span>Clear</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <SelectField
            aria-label="Sort by"
            size="sm"
            containerClassName="w-44"
            value={sortBy}
            onChange={(e) =>
              onSortByChange(e.target.value as ApplicationSortField)
            }
            options={APPLICATION_SORT_FIELDS.map((field) => ({
              value: field,
              label: `Sort: ${SORT_LABELS[field]}`,
            }))}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={onToggleSortOrder}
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
  );
}
