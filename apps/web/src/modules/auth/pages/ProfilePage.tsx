import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AUTO_GHOSTING_INACTIVITY_MONTHS,
  PROFILE_IMAGE_ALLOWED_EXTENSIONS,
  PROFILE_IMAGE_ALLOWED_MIME_TYPES,
  PROFILE_IMAGE_MAX_BYTES,
  PROFILE_IMAGE_MAX_MB,
} from "@hireflow/shared";
import {
  Ban,
  Calendar,
  Camera,
  Check,
  Clock,
  Ghost,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  TextBox,
  toast,
} from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useTheme } from "@/common/theme/useTheme";
import type { Theme } from "@/common/theme/theme.types";
import { cn } from "@/lib/utils";
import { SignOutConfirmDialog } from "../components/SignOutConfirmDialog";
import { UserAvatar } from "../components/UserAvatar";
import {
  useAuth,
  useChangePassword,
  useDeleteProfileImage,
  useUpdateProfile,
  useUpdateProfileImage,
} from "../hooks/use-auth.hooks";

const profileFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name cannot exceed 80 characters"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address")
    .max(160, "Email cannot exceed 160 characters"),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

const passwordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters")
      .max(128, "Password cannot exceed 128 characters"),
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type PasswordFormValues = z.infer<typeof passwordFormSchema>;

const THEME_OPTIONS: Array<{
  value: Theme;
  label: string;
  icon: typeof Sun;
}> = [
  { value: "light", label: "Paper", icon: Sun },
  { value: "dark", label: "Graphite", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const AUTO_GHOSTING_OPTIONS: Array<{
  value: boolean;
  label: string;
  icon: typeof Check;
}> = [
  { value: true, label: "Enable", icon: Check },
  { value: false, label: "Disable", icon: Ban },
];

const PROFILE_IMAGE_ACCEPT = PROFILE_IMAGE_ALLOWED_EXTENSIONS.map(
  (ext) => `.${ext}`,
)
  .concat(PROFILE_IMAGE_ALLOWED_MIME_TYPES)
  .join(",");

function formatImageSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateProfileImageFile(file: File): string | null {
  if (file.size === 0) {
    return "Please choose a non-empty image file.";
  }

  if (file.size > PROFILE_IMAGE_MAX_BYTES) {
    return `Profile image must be ${PROFILE_IMAGE_MAX_MB} MB or smaller (selected file is ${formatImageSize(file.size)}).`;
  }

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const mime = file.type.toLowerCase();
  const allowedExts = PROFILE_IMAGE_ALLOWED_EXTENSIONS as readonly string[];
  const allowedMimes = PROFILE_IMAGE_ALLOWED_MIME_TYPES as readonly string[];

  const extAllowed = ext.length > 0 && allowedExts.includes(ext);
  const mimeAllowed = mime.length > 0 && allowedMimes.includes(mime);

  if (
    !(
      extAllowed &&
      (mimeAllowed || mime === "" || mime === "application/octet-stream")
    )
  ) {
    return "Unsupported file format. Please choose a JPG, JPEG, PNG, or WebP image.";
  }

  return null;
}

function formatMemberSince(iso?: string): string {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function ProfilePage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const updateProfileMutation = useUpdateProfile();
  const updateAutoGhostingMutation = useUpdateProfile();
  const updateProfileImageMutation = useUpdateProfileImage();
  const deleteProfileImageMutation = useDeleteProfileImage();
  const changePasswordMutation = useChangePassword();

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isRemoveImageDialogOpen, setIsRemoveImageDialogOpen] = useState(false);
  const [isSignOutDialogOpen, setIsSignOutDialogOpen] = useState(false);
  const [profileServerError, setProfileServerError] = useState<string | null>(
    null,
  );
  const [passwordServerError, setPasswordServerError] = useState<string | null>(
    null,
  );
  const [showPasswords, setShowPasswords] = useState(false);
  const autoGhostingEnabled = Boolean(user?.autoGhostingEnabled);

  const handleAutoGhostingChange = (enabled: boolean) => {
    if (
      enabled === autoGhostingEnabled ||
      updateAutoGhostingMutation.isPending
    ) {
      return;
    }

    updateAutoGhostingMutation.mutate(
      { autoGhostingEnabled: enabled },
      {
        onSuccess: () => {
          toast.success(
            enabled ? "Auto Ghosting enabled" : "Auto Ghosting disabled",
            {
              description: enabled
                ? `Stale applications will be marked as ghosted daily at 00:00 IST after ${AUTO_GHOSTING_INACTIVITY_MONTHS} months of inactivity.`
                : "Applications will no longer be automatically marked as ghosted.",
            },
          );
        },
        onError: (err) => {
          toast.error(
            "Update failed",
            extractApiErrorMessage(
              err,
              "Failed to update auto ghosting setting",
            ),
          );
        },
      },
    );
  };

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfileForm,
    formState: { errors: profileErrors, isDirty: isProfileDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
    },
  });

  useEffect(() => {
    if (user) {
      resetProfileForm({
        name: user.name,
        email: user.email,
      });
    }
  }, [user, resetProfileForm]);

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const onProfileSubmit = (values: ProfileFormValues) => {
    setProfileServerError(null);
    updateProfileMutation.mutate(values, {
      onSuccess: (data) => {
        resetProfileForm({
          name: data.user.name,
          email: data.user.email,
        });
        toast.success("Profile updated", {
          description: "Your account details have been saved.",
        });
      },
      onError: (err) => {
        setProfileServerError(
          extractApiErrorMessage(err, "Failed to update profile"),
        );
      },
    });
  };

  const onPasswordSubmit = (values: PasswordFormValues) => {
    setPasswordServerError(null);
    changePasswordMutation.mutate(
      {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      },
      {
        onSuccess: () => {
          resetPasswordForm();
          setShowPasswords(false);
          toast.success("Password updated", {
            description: "Use your new password the next time you sign in.",
          });
        },
        onError: (err) => {
          setPasswordServerError(
            extractApiErrorMessage(err, "Failed to update password"),
          );
        },
      },
    );
  };

  const isAvatarBusy =
    updateProfileImageMutation.isPending ||
    deleteProfileImageMutation.isPending;

  const handleProfileImageSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const validationError = validateProfileImageFile(file);
    if (validationError) {
      setImageError(validationError);
      toast.error("Invalid profile image", validationError);
      return;
    }

    setImageError(null);
    updateProfileImageMutation.mutate(file, {
      onSuccess: () => {
        toast.success("Profile photo updated", {
          description: "Your new profile image has been saved.",
        });
      },
      onError: (err) => {
        const message = extractApiErrorMessage(
          err,
          "Failed to update profile image",
        );
        setImageError(message);
        toast.error("Upload failed", message);
      },
    });
  };

  const handleConfirmRemoveImage = () => {
    setImageError(null);
    deleteProfileImageMutation.mutate(undefined, {
      onSuccess: () => {
        setIsRemoveImageDialogOpen(false);
        toast.success("Profile photo removed", {
          description: "Your profile image has been deleted.",
        });
      },
      onError: (err) => {
        const message = extractApiErrorMessage(
          err,
          "Failed to remove profile image",
        );
        setImageError(message);
        toast.error("Remove failed", message);
      },
    });
  };

  const memberSince = formatMemberSince(user?.createdAt);

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-7 max-w-6xl mx-auto space-y-6">
      {/* Editorial Header */}
      <div className="space-y-3">
        <div className="hf-eyebrow">Account / Profile</div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#141413] dark:text-[#f2f0e8] tracking-[-0.03em]">
            Profile &amp; Settings
          </h1>
          <p className="text-sm text-[#474642] dark:text-[#c6c3b8] mt-1">
            Manage your personal details, login credentials, and workspace
            appearance.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Account Overview, Appearance, Session */}
        <div className="lg:col-span-5 space-y-6">
          <section className="hf-card-strong p-6 space-y-5">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isAvatarBusy}
                  aria-label="Update profile photo"
                  className="group relative block rounded-2xl cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5b700]"
                >
                  <UserAvatar
                    name={user?.name}
                    imageUrl={user?.profileImageUrl}
                    className="w-18 h-18 rounded-2xl border-2 border-[#141413] dark:border-[#e5e1d5] shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] text-xl"
                  />
                  <span
                    className={cn(
                      "absolute inset-0 rounded-2xl bg-[#141413]/55 text-[#ffffff] flex items-center justify-center transition-opacity",
                      isAvatarBusy
                        ? "opacity-100"
                        : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                    )}
                  >
                    {isAvatarBusy ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      <Camera size={20} />
                    )}
                  </span>
                </button>
              </div>

              <div className="min-w-0 space-y-1">
                <h2 className="text-lg font-bold text-[#141413] dark:text-[#f2f0e8] truncate">
                  {user?.name || "HireFlow User"}
                </h2>
                <p className="text-xs text-[#5c5a54] dark:text-[#9e9b91] truncate">
                  {user?.email}
                </p>
                <p className="font-mono-label text-[10px] text-[#5c5a54] dark:text-[#9e9b91]">
                  JPG, PNG, or WebP · Max {PROFILE_IMAGE_MAX_MB} MB
                </p>
              </div>
            </div>

            <input
              ref={avatarInputRef}
              type="file"
              accept={PROFILE_IMAGE_ACCEPT}
              onChange={handleProfileImageSelected}
              disabled={isAvatarBusy}
              className="sr-only"
            />

            {imageError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl bg-red-500/12 border-[1.5px] border-red-600/35 text-xs font-semibold text-red-800 dark:text-rose-300"
              >
                {imageError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => avatarInputRef.current?.click()}
                loading={updateProfileImageMutation.isPending}
                disabled={deleteProfileImageMutation.isPending}
              >
                <Upload size={13} />
                <span>
                  {user?.profileImageUrl ? "Change photo" : "Upload photo"}
                </span>
              </Button>

              {user?.profileImageUrl && (
                <Button
                  type="button"
                  variant="red"
                  size="xs"
                  onClick={() => setIsRemoveImageDialogOpen(true)}
                  disabled={isAvatarBusy}
                >
                  <Trash2 size={13} />
                  <span>Remove</span>
                </Button>
              )}
            </div>

            <div className="pt-4 border-t border-[#141413]/15 dark:border-[#e5e1d5]/15 flex items-center justify-between text-xs">
              <span className="font-mono-label uppercase tracking-wider text-[10px] text-[#5c5a54] dark:text-[#9e9b91]">
                Member since
              </span>
              <span className="font-mono-label inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#ece9df] dark:bg-[#23262d] border border-[#141413]/15 dark:border-[#e5e1d5]/15 font-semibold text-[#141413] dark:text-[#f2f0e8]">
                <Calendar size={12} />
                <span>{memberSince}</span>
              </span>
            </div>
          </section>

          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
              <div className="w-8 h-8 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                <Ghost size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                  Auto Ghosting
                </h2>
                <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                  Automatically mark stale applications as ghosted
                </p>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                {AUTO_GHOSTING_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = autoGhostingEnabled === option.value;

                  return (
                    <button
                      key={option.label}
                      type="button"
                      onClick={() => handleAutoGhostingChange(option.value)}
                      disabled={updateAutoGhostingMutation.isPending}
                      aria-pressed={active}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border-[1.5px] text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
                        active
                          ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[#141413] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809]"
                          : "bg-[#f6f4ed]/70 dark:bg-[#181a1f] text-[#474642] dark:text-[#c6c3b8] border-[#141413]/20 dark:border-[#e5e1d5]/20 hover:border-[#141413] dark:hover:border-[#f5c438]",
                      )}
                    >
                      <Icon size={15} />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12 flex items-center justify-between gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#5c5a54] dark:text-[#9e9b91]">
                  <Clock size={13} />
                  <span>
                    After {AUTO_GHOSTING_INACTIVITY_MONTHS} months · 00:00 IST
                  </span>
                </span>
                <span className="font-mono-label inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#ece9df] dark:bg-[#23262d] border border-[#141413]/15 dark:border-[#e5e1d5]/15 text-[10px] font-semibold uppercase tracking-wider text-[#141413] dark:text-[#f2f0e8]">
                  {updateAutoGhostingMutation.isPending ? (
                    <>
                      <Loader2 size={10} className="animate-spin" />
                      <span>Saving</span>
                    </>
                  ) : autoGhostingEnabled ? (
                    "Enabled"
                  ) : (
                    "Disabled"
                  )}
                </span>
              </div>
            </div>
          </section>

          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
              <div className="w-8 h-8 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                <Sun size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                  Appearance
                </h2>
                <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                  Choose your preferred workspace theme
                </p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {THEME_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = theme === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setTheme(option.value)}
                      aria-pressed={active}
                      className={cn(
                        "flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border-[1.5px] text-xs font-semibold transition-all cursor-pointer",
                        active
                          ? "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[#141413] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809]"
                          : "bg-[#f6f4ed]/70 dark:bg-[#181a1f] text-[#474642] dark:text-[#c6c3b8] border-[#141413]/20 dark:border-[#e5e1d5]/20 hover:border-[#141413] dark:hover:border-[#f5c438]",
                      )}
                    >
                      <Icon size={15} />
                      <span>{option.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-[#141413]/12 dark:border-[#e5e1d5]/12 flex items-center justify-between gap-3">
                <span className="text-xs text-[#5c5a54] dark:text-[#9e9b91]">
                  Active session
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsSignOutDialogOpen(true)}
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </Button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Edit Profile & Change Password */}
        <div className="lg:col-span-7 space-y-6">
          {/* 01 / Personal Information */}
          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
              <div className="w-8 h-8 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                <User size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                  01 / Personal Information
                </h2>
                <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                  Update your display name and email address
                </p>
              </div>
            </div>

            <form
              onSubmit={handleProfileSubmit(onProfileSubmit)}
              noValidate
              className="p-5 sm:p-6 space-y-4"
            >
              {profileServerError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-red-500/12 border-[1.5px] border-red-600/35 text-xs font-semibold text-red-800 dark:text-rose-300"
                >
                  {profileServerError}
                </div>
              )}

              <TextBox
                label="Full name"
                required
                autoComplete="name"
                placeholder="Alex Morgan"
                startAdornment={<User size={15} />}
                error={Boolean(profileErrors.name)}
                helperText={profileErrors.name?.message}
                disabled={updateProfileMutation.isPending}
                {...registerProfile("name")}
              />

              <TextBox
                label="Email address"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                startAdornment={<Mail size={15} />}
                error={Boolean(profileErrors.email)}
                helperText={profileErrors.email?.message}
                disabled={updateProfileMutation.isPending}
                {...registerProfile("email")}
              />

              <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
                {isProfileDirty && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setProfileServerError(null);
                      resetProfileForm({
                        name: user?.name ?? "",
                        email: user?.email ?? "",
                      });
                    }}
                    disabled={updateProfileMutation.isPending}
                  >
                    <RotateCcw size={14} />
                    <span>Reset</span>
                  </Button>
                )}

                <Button
                  type="submit"
                  variant="primary-blue"
                  size="md"
                  disabled={!isProfileDirty}
                  loading={updateProfileMutation.isPending}
                >
                  <Save size={15} />
                  <span>Save changes</span>
                </Button>
              </div>
            </form>
          </section>

          {/* 02 / Security & Password */}
          <section className="bg-[#ffffff] dark:bg-[#1b1d22] rounded-[14px] border-[1.5px] border-[#141413]/80 dark:border-[#e5e1d5]/30 shadow-[3px_3px_0_0_#141413] dark:shadow-[3px_3px_0_0_#070809] overflow-hidden">
            <div className="flex items-center gap-3 px-5 py-3.5 border-b-[1.5px] border-[#141413]/12 dark:border-[#e5e1d5]/12 bg-[#ece9df]/55 dark:bg-[#181a1f]">
              <div className="w-8 h-8 rounded-lg bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] flex items-center justify-center shrink-0">
                <KeyRound size={16} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#141413] dark:text-[#f2f0e8]">
                  02 / Security &amp; Password
                </h2>
                <p className="text-[11px] text-[#5c5a54] dark:text-[#9e9b91]">
                  Change your password to keep your workspace secure
                </p>
              </div>
            </div>

            <form
              onSubmit={handlePasswordSubmit(onPasswordSubmit)}
              noValidate
              className="p-5 sm:p-6 space-y-4"
            >
              {passwordServerError && (
                <div
                  role="alert"
                  className="px-4 py-3 rounded-xl bg-red-500/12 border-[1.5px] border-red-600/35 text-xs font-semibold text-red-800 dark:text-rose-300"
                >
                  {passwordServerError}
                </div>
              )}

              <TextBox
                label="Current password"
                type={showPasswords ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your current password"
                error={Boolean(passwordErrors.currentPassword)}
                helperText={passwordErrors.currentPassword?.message}
                disabled={changePasswordMutation.isPending}
                {...registerPassword("currentPassword")}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <TextBox
                  label="New password"
                  type={showPasswords ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  error={Boolean(passwordErrors.newPassword)}
                  helperText={passwordErrors.newPassword?.message}
                  disabled={changePasswordMutation.isPending}
                  {...registerPassword("newPassword")}
                />

                <TextBox
                  label="Confirm new password"
                  type={showPasswords ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  error={Boolean(passwordErrors.confirmPassword)}
                  helperText={passwordErrors.confirmPassword?.message}
                  disabled={changePasswordMutation.isPending}
                  {...registerPassword("confirmPassword")}
                />
              </div>

              <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                <Checkbox
                  id="profile-show-passwords"
                  label="Show passwords"
                  checked={showPasswords}
                  onCheckedChange={setShowPasswords}
                  disabled={changePasswordMutation.isPending}
                />

                <Button
                  type="submit"
                  variant="primary-blue"
                  size="md"
                  loading={changePasswordMutation.isPending}
                >
                  <KeyRound size={15} />
                  <span>Update password</span>
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
      <ConfirmDialog
        isOpen={isRemoveImageDialogOpen}
        onClose={() => setIsRemoveImageDialogOpen(false)}
        onConfirm={handleConfirmRemoveImage}
        title="Remove profile photo?"
        description="This will permanently delete your profile image from HireFlow and Cloudinary."
        confirmLabel="Remove photo"
        isLoading={deleteProfileImageMutation.isPending}
      />

      <SignOutConfirmDialog
        isOpen={isSignOutDialogOpen}
        onClose={() => setIsSignOutDialogOpen(false)}
      />
    </div>
  );
}

export default ProfilePage;
