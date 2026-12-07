import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { HireFlowLogo } from "@/common/components/HireFlowLogo";
import { ThemeToggle } from "@/common/components/ThemeToggle";
import { Button, Checkbox, TextBox, toast } from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import {
  DemoCredentialsTag,
  type DemoCredential,
} from "../components/DemoCredentialsTag";
import { useLogin } from "../hooks/use-auth.hooks";

const loginFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLogin();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const redirectPath =
    (location.state as { from?: { pathname?: string } })?.from?.pathname ||
    "/dashboard";

  const {
    register,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  const envEmail = import.meta.env.VITE_EMAIL?.trim();
  const envPassword = import.meta.env.VITE_PASSWORD?.trim();

  const demoCredentials: DemoCredential[] =
    envEmail && envPassword
      ? [
          {
            label: "Demo Access",
            email: envEmail,
            password: envPassword,
          },
        ]
      : [];

  const handleAutoFillDemo = (email: string, password: string) => {
    setServerError(null);
    clearErrors();
    setValue("email", email, { shouldValidate: true, shouldDirty: true });
    setValue("password", password, { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = (values: LoginFormValues) => {
    setServerError(null);
    loginMutation.mutate(values, {
      onSuccess: () => {
        toast.success("Welcome back!");
        navigate(redirectPath, { replace: true });
      },
      onError: (err) => {
        setServerError(extractApiErrorMessage(err, "Invalid email or password"));
      },
    });
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between bg-[#f6f4ed] dark:bg-[#131417] text-[#141413] dark:text-[#f2f0e8] hf-grid-bg p-4 sm:p-6">
      {demoCredentials.length > 0 && (
        <DemoCredentialsTag
          credentials={demoCredentials}
          onAutoFill={handleAutoFillDemo}
          disabled={loginMutation.isPending}
        />
      )}

      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-2">
        <HireFlowLogo size={34} />
        {demoCredentials.length === 0 && <ThemeToggle />}
      </header>

      {/* Main Split Editorial Layout */}
      <main className="w-full max-w-5xl mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="hf-eyebrow">Personal Hiring Pipeline</div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05]">
            Track every application,{" "}
            <span className="inline-block px-2 py-0.5 bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] rounded-md border-[1.5px] border-[#141413]">
              never miss
            </span>{" "}
            a round.
          </h1>

          <p className="text-sm sm:text-base text-[#474642] dark:text-[#c6c3b8] leading-relaxed max-w-lg">
            Keep every opportunity organized from Wishlist to Offer with
            automatic status history, notes, Kanban columns, and response
            analytics.
          </p>

          <ul className="space-y-2.5 text-xs sm:text-sm font-medium text-[#474642] dark:text-[#c6c3b8]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                size={16}
                className="text-[#d99b00] dark:text-[#f5c438] shrink-0"
              />
              <span>Timestamped status timeline for every transition</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                size={16}
                className="text-[#d99b00] dark:text-[#f5c438] shrink-0"
              />
              <span>Searchable table & drag-and-drop 11-stage Kanban board</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                size={16}
                className="text-[#d99b00] dark:text-[#f5c438] shrink-0"
              />
              <span>Private workspace isolated to your account</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="hf-card-strong p-6 sm:p-8 space-y-5"
          >
            <div className="space-y-1">
              <span className="font-mono-label text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c5a54] dark:text-[#9e9b91]">
                01 / Sign in
              </span>
              <h2 className="text-2xl font-bold tracking-tight">
                Access your workspace
              </h2>
            </div>

            {serverError && (
              <div
                role="alert"
                className="px-4 py-3 rounded-xl bg-red-500/12 border-[1.5px] border-red-600/40 text-xs font-semibold text-red-800 dark:text-rose-300"
              >
                {serverError}
              </div>
            )}

            <TextBox
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              autoFocus
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              disabled={loginMutation.isPending}
              {...register("email")}
            />

            <TextBox
              label="Password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              error={Boolean(errors.password)}
              helperText={errors.password?.message}
              disabled={loginMutation.isPending}
              {...register("password")}
            />

            <Checkbox
              id="login-show-password"
              label="Show password"
              checked={showPassword}
              onCheckedChange={setShowPassword}
            />

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Link
                to="/register"
                className="text-xs sm:text-sm font-semibold text-[#141413] dark:text-[#f5c438] underline underline-offset-4 hover:opacity-80"
              >
                Create an account
              </Link>

              <Button
                type="submit"
                variant="primary-blue"
                size="lg"
                loading={loginMutation.isPending}
              >
                <span>Sign in</span>
                <ArrowRight size={16} />
              </Button>
            </div>
          </form>
        </div>
      </main>

      <footer className="w-full max-w-5xl mx-auto flex items-center justify-between text-xs text-[#5c5a54] dark:text-[#9e9b91] py-2">
        <span className="font-mono-label">HIREFLOW // JOB TRACKER</span>
        {demoCredentials.length > 0 && <ThemeToggle />}
      </footer>
    </div>
  );
}

export default LoginPage;
