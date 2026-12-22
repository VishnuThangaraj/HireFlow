import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Briefcase,
  Check,
  FileText,
  GitCommitHorizontal,
  StickyNote,
} from "lucide-react";
import {
  APPLICATION_STATUSES,
  APPLICATION_STATUS_KEYS,
  COMMON_JOB_SOURCES,
  WORK_TYPES,
  WORK_TYPE_KEYS,
  type ApplicationStatus,
} from "@hireflow/shared";
import {
  Button,
  ErrorState,
  SelectField,
  TextArea,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useResumesList } from "@/modules/resumes/hooks/use-resumes.hooks";
import {
  useApplicationDetail,
  useCreateApplication,
  useUpdateApplication,
} from "../hooks/use-applications.hooks";

const optionalHttpUrl = (label: string) =>
  z
    .string()
    .trim()
    .max(500, `${label} must be at most 500 characters`)
    .refine(
      (val) => {
        if (!val) return true;
        try {
          const parsed = new URL(val);
          return parsed.protocol === "http:" || parsed.protocol === "https:";
        } catch {
          return false;
        }
      },
      { message: "Enter a valid URL starting with http:// or https://" },
    );

const applicationFormSchema = z.object({
  company: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(120, "Company must be at most 120 characters"),
  companyWebsite: optionalHttpUrl("Company website"),
  jobTitle: z
    .string()
    .trim()
    .min(1, "Job title is required")
    .max(140, "Job title must be at most 140 characters"),
  jobLink: optionalHttpUrl("Job link"),
  postLink: optionalHttpUrl("Post link"),
  coverLetterLink: optionalHttpUrl("Cover letter link"),
  jobDescription: z
    .string()
    .trim()
    .max(20000, "Job description must be at most 20000 characters"),
  location: z
    .string()
    .trim()
    .min(1, "Location is required")
    .max(120, "Location must be at most 120 characters"),
  workType: z.enum(WORK_TYPE_KEYS),
  salary: z
    .string()
    .trim()
    .max(120, "Salary must be at most 120 characters"),
  source: z
    .string()
    .trim()
    .min(1, "Source is required")
    .max(100, "Source must be at most 100 characters"),
  appliedDate: z.string().min(1, "Applied date is required"),
  contactPerson: z
    .string()
    .trim()
    .max(120, "Contact person must be at most 120 characters"),
  status: z.enum(APPLICATION_STATUS_KEYS),
  statusNote: z
    .string()
    .trim()
    .max(1000, "Status note must be at most 1000 characters"),
  notes: z
    .string()
    .trim()
    .max(5000, "Notes must be at most 5000 characters"),
  resumeId: z.string().trim(),
});

type ApplicationFormValues = z.infer<typeof applicationFormSchema>;

interface FormLocationState {
  from?: string;
}

function toDateInputValue(iso?: string): string {
  if (!iso) return new Date().toISOString().slice(0, 10);
  return iso.slice(0, 10);
}

function resolveDefaultStatus(rawStatus: string | null): ApplicationStatus {
  if (
    rawStatus &&
    (APPLICATION_STATUS_KEYS as readonly string[]).includes(rawStatus)
  ) {
    return rawStatus as ApplicationStatus;
  }
  return "applied";
}

export function ApplicationFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const locationState = (location.state as FormLocationState | null) ?? null;
  const fallbackReturnTo = isEdit ? `/applications/${id}` : "/applications";
  const returnTo = locationState?.from || fallbackReturnTo;

  const defaultStatus = useMemo(
    () => resolveDefaultStatus(searchParams.get("status")),
    [searchParams],
  );

  const {
    data: application,
    isLoading: isApplicationLoading,
    isError: isApplicationError,
    error: applicationError,
    refetch,
  } = useApplicationDetail(isEdit ? id : undefined);

  const createMutation = useCreateApplication();
  const updateMutation = useUpdateApplication();
  const { data: resumes = [] } = useResumesList();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationFormSchema),
    defaultValues: {
      company: "",
      companyWebsite: "",
      jobTitle: "",
      jobLink: "",
      postLink: "",
      coverLetterLink: "",
      jobDescription: "",
      location: "",
      workType: "onsite",
      salary: "",
      source: "LinkedIn",
      appliedDate: new Date().toISOString().slice(0, 10),
      contactPerson: "",
      status: defaultStatus,
      statusNote: "",
      notes: "",
      resumeId: "",
    },
  });

  useEffect(() => {
    if (isEdit) {
      if (!application) return;
      reset({
        company: application.company,
        companyWebsite: application.companyWebsite ?? "",
        jobTitle: application.jobTitle,
        jobLink: application.jobLink ?? "",
        postLink: application.postLink ?? "",
        coverLetterLink: application.coverLetterLink ?? "",
        jobDescription: application.jobDescription ?? "",
        location: application.location,
        workType: application.workType,
        salary: application.salary ?? "",
        source: application.source,
        appliedDate: toDateInputValue(application.appliedDate),
        contactPerson: application.contactPerson ?? "",
        status: application.status,
        statusNote: "",
        notes: application.notes ?? "",
        resumeId: application.resumeId ?? "",
      });
    } else {
      reset({
        company: "",
        companyWebsite: "",
        jobTitle: "",
        jobLink: "",
        postLink: "",
        coverLetterLink: "",
        jobDescription: "",
        location: "",
        workType: "onsite",
        salary: "",
        source: "LinkedIn",
        appliedDate: new Date().toISOString().slice(0, 10),
        contactPerson: "",
        status: defaultStatus,
        statusNote: "",
        notes: "",
        resumeId: "",
      });
    }
  }, [isEdit, application, defaultStatus, reset]);

  const watchedStatus = useWatch({ control, name: "status" });
  const isStatusChanging =
    isEdit && application ? watchedStatus !== application.status : false;
  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = (values: ApplicationFormValues) => {
    setServerError(null);
    const optionalField = (value: string) =>
      isEdit ? value : value || undefined;
    const payload = {
      company: values.company,
      companyWebsite: optionalField(values.companyWebsite),
      jobTitle: values.jobTitle,
      jobLink: optionalField(values.jobLink),
      postLink: optionalField(values.postLink),
      coverLetterLink: optionalField(values.coverLetterLink),
      jobDescription: optionalField(values.jobDescription),
      location: values.location,
      workType: values.workType,
      salary: optionalField(values.salary),
      source: values.source,
      appliedDate: values.appliedDate,
      contactPerson: optionalField(values.contactPerson),
      notes: optionalField(values.notes),
      resumeId: isEdit ? values.resumeId || "" : values.resumeId || undefined,
      status: values.status,
      statusNote: values.statusNote || undefined,
    };

    if (isEdit && application) {
      updateMutation.mutate(
        { id: application.id, payload },
        {
          onSuccess: () => {
            toast.success("Application updated", {
              description: `${values.company} — ${values.jobTitle}`,
            });
            navigate(returnTo, { replace: true });
          },
          onError: (err) => {
            setServerError(
              extractApiErrorMessage(err, "Failed to update application"),
            );
          },
        },
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: (created) => {
          toast.success("Application added", {
            description: `${values.company} — ${values.jobTitle}`,
          });
          navigate(`/applications/${created.id}`, { replace: true });
        },
        onError: (err) => {
          setServerError(
            extractApiErrorMessage(err, "Failed to create application"),
          );
        },
      });
    }
  };

  if (isEdit && isApplicationLoading) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-7xl mx-auto space-y-6">
        <div className="h-5 w-40 rounded-md bg-[#ece9df] dark:bg-[#23262d] animate-pulse" />
        <div className="h-14 w-80 rounded-lg bg-[#ece9df] dark:bg-[#23262d] animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-6">
            <div className="h-72 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
            <div className="h-80 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
          </div>
          <div className="lg:col-span-5 space-y-6">
            <div className="h-96 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
            <div className="h-52 rounded-[14px] bg-[#ffffff] dark:bg-[#1b1d22] border-[1.5px] border-[#141413]/15 dark:border-[#e5e1d5]/15 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (isEdit && (isApplicationError || !application)) {
    return (
      <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-4xl mx-auto space-y-5">
        <Link
          to="/applications"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#141413] dark:text-[#f5c438] hover:underline"
        >
          <ArrowLeft size={16} />
          <span>Back to applications</span>
        </Link>
        <ErrorState
          title="Application not found"
          description={extractApiErrorMessage(
            applicationError,
            "This application may have been deleted or belongs to another account.",
          )}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">
          {isEdit ? "02 / Edit Application" : "02 / New Application"}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
            {isEdit ? "Edit Job Application" : "Add Job Application"}
          </h1>
          <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
            {isEdit
              ? `Update role details, links, or status for ${application?.company}.`
              : "Capture all role details, links, resume, and job description in one organized workspace."}
          </p>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="px-4 py-3.5 rounded-xl bg-red-500/12 border-[1.5px] border-red-600/35 text-sm font-semibold text-red-800 dark:text-rose-300"
        >
          {serverError}
        </div>
      )}

      <form
        id="application-page-form"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start lg:items-stretch">
          {/* Left Column: Structured Core Details & Pipeline Metadata */}
          <div className="lg:col-span-7 space-y-6">
            {/* Section 1: Role & Company */}
            <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
                <div className="w-8 h-8 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                  <Briefcase size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                    Role &amp; Company
                  </h2>
                  <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    Core position information, location, and compensation
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextBox
                    label="Company"
                    required
                    placeholder="e.g. Stripe"
                    error={Boolean(errors.company)}
                    helperText={errors.company?.message}
                    disabled={isPending}
                    {...register("company")}
                  />

                  <TextBox
                    label="Job title"
                    required
                    placeholder="e.g. Senior Frontend Engineer"
                    error={Boolean(errors.jobTitle)}
                    helperText={errors.jobTitle?.message}
                    disabled={isPending}
                    {...register("jobTitle")}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextBox
                    label="Location"
                    required
                    placeholder="e.g. San Francisco, CA or Remote"
                    error={Boolean(errors.location)}
                    helperText={errors.location?.message}
                    disabled={isPending}
                    {...register("location")}
                  />

                  <SelectField
                    label="Work type"
                    required
                    options={WORK_TYPES.map((w) => ({
                      value: w.key,
                      label: w.label,
                    }))}
                    error={Boolean(errors.workType)}
                    helperText={errors.workType?.message}
                    disabled={isPending}
                    {...register("workType")}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextBox
                    label="Salary / range (optional)"
                    placeholder="e.g. $140k - $170k"
                    error={Boolean(errors.salary)}
                    helperText={errors.salary?.message}
                    disabled={isPending}
                    {...register("salary")}
                  />

                  <TextBox
                    label="Contact person (optional)"
                    placeholder="e.g. Jordan Lee (Recruiter)"
                    error={Boolean(errors.contactPerson)}
                    helperText={errors.contactPerson?.message}
                    disabled={isPending}
                    {...register("contactPerson")}
                  />
                </div>
              </div>
            </section>

            {/* Section 2: Application Tracking & Links */}
            <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
                <div className="w-8 h-8 rounded-lg bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f5c438] border-[1.5px] border-[#141413]/30 dark:border-[#e5e1d5]/30 flex items-center justify-center shrink-0">
                  <GitCommitHorizontal size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                    Pipeline Tracking &amp; Links
                  </h2>
                  <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    Current stage, source, attached resume, and reference URLs
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <SelectField
                    label="Status"
                    required
                    options={APPLICATION_STATUSES.map((s) => ({
                      value: s.key,
                      label: s.label,
                    }))}
                    error={Boolean(errors.status)}
                    helperText={errors.status?.message}
                    disabled={isPending}
                    {...register("status")}
                  />

                  <TextBox
                    label="Applied date"
                    type="date"
                    required
                    error={Boolean(errors.appliedDate)}
                    helperText={errors.appliedDate?.message}
                    disabled={isPending}
                    {...register("appliedDate")}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <TextBox
                      label="Source"
                      required
                      list="hireflow-job-sources"
                      placeholder="e.g. LinkedIn, Referral, Careers page"
                      error={Boolean(errors.source)}
                      helperText={errors.source?.message}
                      disabled={isPending}
                      {...register("source")}
                    />
                    <datalist id="hireflow-job-sources">
                      {COMMON_JOB_SOURCES.map((src) => (
                        <option key={src} value={src} />
                      ))}
                    </datalist>
                  </div>

                  <SelectField
                    label="Resume used (optional)"
                    options={[
                      {
                        value: "",
                        label:
                          resumes.length > 0
                            ? "No resume selected"
                            : "No resumes uploaded yet",
                      },
                      ...resumes.map((r) => ({
                        value: r.id,
                        label: r.format ? `${r.name} (.${r.format})` : r.name,
                      })),
                    ]}
                    error={Boolean(errors.resumeId)}
                    helperText={errors.resumeId?.message}
                    disabled={isPending}
                    {...register("resumeId")}
                  />
                </div>

                {(!isEdit || isStatusChanging) && (
                  <TextBox
                    label={
                      isEdit
                        ? "Status change note (optional)"
                        : "Initial status note (optional)"
                    }
                    placeholder="e.g. Referred by Sam, recruiter screen scheduled next week"
                    error={Boolean(errors.statusNote)}
                    helperText={errors.statusNote?.message}
                    disabled={isPending}
                    {...register("statusNote")}
                  />
                )}

                <div className="pt-2 border-t border-[#141413]/10 dark:border-[#e5e1d5]/10 space-y-3">
                  <p className="font-mono-label text-[10px] font-semibold uppercase tracking-[0.12em] text-[#5c5a54] dark:text-[#9e9b91]">
                    Reference Links
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <TextBox
                      label="Company website (optional)"
                      type="url"
                      placeholder="https://company.com"
                      error={Boolean(errors.companyWebsite)}
                      helperText={errors.companyWebsite?.message}
                      disabled={isPending}
                      {...register("companyWebsite")}
                    />

                    <TextBox
                      label="Job link (optional)"
                      type="url"
                      placeholder="https://company.com/careers/role"
                      error={Boolean(errors.jobLink)}
                      helperText={errors.jobLink?.message}
                      disabled={isPending}
                      {...register("jobLink")}
                    />

                    <TextBox
                      label="Post link (optional)"
                      type="url"
                      placeholder="https://linkedin.com/posts/..."
                      error={Boolean(errors.postLink)}
                      helperText={errors.postLink?.message}
                      disabled={isPending}
                      {...register("postLink")}
                    />

                    <TextBox
                      label="Cover letter link (optional)"
                      type="url"
                      placeholder="https://docs.google.com/document/..."
                      error={Boolean(errors.coverLetterLink)}
                      helperText={errors.coverLetterLink?.message}
                      disabled={isPending}
                      {...register("coverLetterLink")}
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Job Description & Notes */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            {/* Section 3: Job Description */}
            <section className="flex-1 flex flex-col bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
                <div className="w-8 h-8 rounded-lg bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f5c438] border-[1.5px] border-[#141413]/30 dark:border-[#e5e1d5]/30 flex items-center justify-center shrink-0">
                  <FileText size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                    Job Description / JD
                  </h2>
                  <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    Paste the role responsibilities and requirements (optional)
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col">
                <TextArea
                  id="application-jd-input"
                  label="Full job description (optional)"
                  rows={18}
                  placeholder="Paste the full job description, responsibilities, qualifications, and perks here..."
                  containerClassName="flex-1 flex flex-col"
                  className="flex-1 min-h-72 p-3.5 text-sm leading-relaxed"
                  error={Boolean(errors.jobDescription)}
                  helperText={errors.jobDescription?.message}
                  disabled={isPending}
                  {...register("jobDescription")}
                />
              </div>
            </section>

            {/* Section 4: Notes */}
            <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
                <div className="w-8 h-8 rounded-lg bg-[#ece9df] dark:bg-[#23262d] text-[#141413] dark:text-[#f5c438] border-[1.5px] border-[#141413]/30 dark:border-[#e5e1d5]/30 flex items-center justify-center shrink-0">
                  <StickyNote size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                    Personal Notes
                  </h2>
                  <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                    Prep checklist, referrals, or follow-up reminders (optional)
                  </p>
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <TextArea
                  id="application-notes-input"
                  label="Notes (optional)"
                  rows={5}
                  placeholder="Key requirements, tech stack, interview prep notes..."
                  className="p-3.5 text-sm leading-relaxed"
                  error={Boolean(errors.notes)}
                  helperText={errors.notes?.message}
                  disabled={isPending}
                  {...register("notes")}
                />
              </div>
            </section>
          </div>
        </div>

        {/* Bottom Action Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12">
          <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91]">
            Fields marked with <span className="text-red-600 font-bold">*</span>{" "}
            are required.
          </p>

          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => navigate(returnTo)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary-blue"
              size="md"
              loading={isPending}
            >
              <Check size={16} strokeWidth={2.4} />
              <span>{isEdit ? "Save changes" : "Add application"}</span>
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default ApplicationFormPage;
