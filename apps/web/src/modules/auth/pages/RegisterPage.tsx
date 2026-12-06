import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { HireFlowLogo } from "@/common/components/HireFlowLogo";
import { ThemeToggle } from "@/common/components/ThemeToggle";
import { Button, Checkbox, TextBox, toast } from "@/components/ui";
import { extractApiErrorMessage } from "@/common/service/api";
import { useRegister } from "../hooks/use-auth.hooks";

const registerFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be at most 80 characters"),
    email: z
      .string()
      .trim()
      .min(1, "Email is required")
      .email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(100, "Password must be at most 100 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerFormSchema>;

export function RegisterPage() {
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = (values: RegisterFormValues) => {
    setServerError(null);
    registerMutation.mutate(
      {
        name: values.name,
        email: values.email,
        password: values.password,
      },
      {
        onSuccess: () => {
          toast.success("Account created! Welcome to HireFlow.");
          navigate("/dashboard", { replace: true });
        },
        onError: (err) => {
          setServerError(
            extractApiErrorMessage(err, "Could not create account"),
          );
        },
      },
    );
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-[#f6f4ed] dark:bg-[#131417] text-[#141413] dark:text-[#f2f0e8] hf-grid-bg p-4 sm:p-6">
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between py-2">
        <HireFlowLogo size={34} />
        <ThemeToggle />
      </header>

      <main className="w-full max-w-5xl mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-5 space-y-6">
          <div className="hf-eyebrow">New Workspace</div>

          <h1 className="text-4xl sm:text-5xl font-bold tracking-[-0.03em] leading-[1.05]">
            Build your{" "}
            <span className="inline-block px-2 py-0.5 bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] rounded-md border-[1.5px] border-[#141413]">
              job search
            </span>{" "}
            command center.
          </h1>

          <p className="text-sm sm:text-base text-[#474642] dark:text-[#c6c3b8] leading-relaxed">
            Log every role, track interview feedback, and measure response rates
            without spreadsheets.
          </p>

          <ul className="space-y-2.5 text-xs sm:text-sm font-medium text-[#474642] dark:text-[#c6c3b8]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                size={16}
                className="text-[#d99b00] dark:text-[#f5c438] shrink-0"
              />
              <span>12 pipeline stages from Wishlist to Offer, Ghosted &amp; Selected</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2
                size={16}
                className="text-[#d99b00] dark:text-[#f5c438] shrink-0"
              />
              <span>Per-user JWT sessions & encrypted credentials</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit(onSubmit)}
            noValidate
            className="hf-card-strong p-6 sm:p-8 space-y-4"
          >
            <div className="space-y-1">
              <span className="font-mono-label text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5c5a54] dark:text-[#9e9b91]">
                01 / Create account
              </span>
              <h2 className="text-2xl font-bold tracking-tight">
                Start tracking today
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
              label="Full name"
              autoComplete="name"
              placeholder="Alex Morgan"
              autoFocus
              error={Boolean(errors.name)}
              helperText={errors.name?.message}
              disabled={registerMutation.isPending}
              {...register("name")}
            />

            <TextBox
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="alex@example.com"
              error={Boolean(errors.email)}
              helperText={errors.email?.message}
              disabled={registerMutation.isPending}
              {...register("email")}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextBox
                label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Min. 8 characters"
                error={Boolean(errors.password)}
                helperText={errors.password?.message}
                disabled={registerMutation.isPending}
                {...register("password")}
              />

              <TextBox
                label="Confirm password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Repeat password"
                error={Boolean(errors.confirmPassword)}
                helperText={errors.confirmPassword?.message}
                disabled={registerMutation.isPending}
                {...register("confirmPassword")}
              />
            </div>

            <Checkbox
              id="register-show-password"
              label="Show passwords"
              checked={showPassword}
              onCheckedChange={setShowPassword}
            />

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <Link
                to="/login"
                className="text-xs sm:text-sm font-semibold text-[#141413] dark:text-[#f5c438] underline underline-offset-4 hover:opacity-80"
              >
                Sign in instead
              </Link>

              <Button
                type="submit"
                variant="primary-blue"
                size="lg"
                loading={registerMutation.isPending}
              >
                <span>Create account</span>
                <ArrowRight size={16} />
              </Button>
            </div>
          </form>
        </div>
      </main>

      <footer className="w-full max-w-5xl mx-auto flex items-center justify-between text-xs text-[#5c5a54] dark:text-[#9e9b91] py-2">
        <span className="font-mono-label">HIREFLOW // JOB TRACKER</span>
        <span>Paper & Graphite Theme</span>
      </footer>
    </div>
  );
}

export default RegisterPage;
