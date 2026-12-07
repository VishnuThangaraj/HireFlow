import { useEffect, useRef, useState } from "react";
import { Check, Copy, KeyRound, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

export interface DemoCredential {
  label: string;
  email: string;
  password: string;
}

interface DemoCredentialsTagProps {
  credentials: DemoCredential[];
  onAutoFill: (email: string, password: string) => void;
  disabled?: boolean;
}

/**
 * Floating hanging demo-credentials card pinned to the top-right of the login screen.
 */
export function DemoCredentialsTag({
  credentials,
  onAutoFill,
  disabled = false,
}: DemoCredentialsTagProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filled, setFilled] = useState(false);
  const [copiedField, setCopiedField] = useState<"email" | "password" | null>(
    null,
  );
  const fillTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (fillTimerRef.current) window.clearTimeout(fillTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  if (credentials.length === 0) return null;

  const activeCred = credentials[selectedIndex] ?? credentials[0];

  const handleAutoFill = () => {
    onAutoFill(activeCred.email, activeCred.password);
    setFilled(true);
    if (fillTimerRef.current) window.clearTimeout(fillTimerRef.current);
    fillTimerRef.current = window.setTimeout(() => setFilled(false), 1800);
  };

  const handleCopy = async (value: string, field: "email" | "password") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedField(null), 1500);
    } catch {
      // Clipboard API may be unavailable in non-secure contexts.
    }
  };

  return (
    <div className="fixed top-0 right-4 sm:right-10 z-30 flex flex-col items-center animate-hanging-card pointer-events-auto">
      {/* Hanging Thread */}
      <div className="w-[1.5px] h-5 sm:h-7 bg-[#141413]/75 dark:bg-[#e5e1d5]/70" />

      {/* Pin / Eyelet Ring */}
      <div className="w-3 h-3 -mt-1 rounded-full border-2 border-[#141413] dark:border-[#e5e1d5] bg-[#f5b700] dark:bg-[#f5c438] z-10 shadow-2xs" />

      {/* Hanging Card */}
      <div className="-mt-1.5 w-64 sm:w-72 rounded-2xl bg-[#ffffff] dark:bg-[#1b1d22] border-2 border-[#141413] dark:border-[#e5e1d5] shadow-[4px_4px_0_0_#141413] dark:shadow-[4px_4px_0_0_#070809] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5]">
              <ShieldCheck size={14} />
            </div>
            <span className="font-mono-label text-[11px] font-semibold uppercase tracking-[0.12em] text-[#141413] dark:text-[#f2f0e8] truncate">
              {activeCred.label}
            </span>
          </div>
        </div>

        {credentials.length > 1 && (
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-[10px] bg-[#ece9df] dark:bg-[#181a1f] border border-[#141413]/15 dark:border-[#e5e1d5]/15">
            {credentials.map((cred, index) => {
              const active = index === selectedIndex;
              return (
                <button
                  key={cred.label}
                  type="button"
                  onClick={() => {
                    setSelectedIndex(index);
                    setFilled(false);
                  }}
                  className={cn(
                    "py-1 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer truncate",
                    active
                      ? "bg-[#ffffff] dark:bg-[#23262d] text-[#141413] dark:text-[#f2f0e8] border border-[#141413]/20 dark:border-[#e5e1d5]/20 shadow-2xs"
                      : "text-[#474642] dark:text-[#c6c3b8] hover:text-[#141413] dark:hover:text-[#f2f0e8]",
                  )}
                >
                  {cred.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="space-y-1.5 text-xs">
          <CredentialRow
            label="Email"
            value={activeCred.email}
            copied={copiedField === "email"}
            onCopy={() => handleCopy(activeCred.email, "email")}
          />
          <CredentialRow
            label="Password"
            value={activeCred.password}
            copied={copiedField === "password"}
            onCopy={() => handleCopy(activeCred.password, "password")}
          />
        </div>

        <Button
          type="button"
          variant="primary-blue"
          size="sm"
          onClick={handleAutoFill}
          disabled={disabled}
          className="w-full"
        >
          {filled ? <Check size={13} /> : <KeyRound size={13} />}
          <span>{filled ? "Filled" : "Auto-fill"}</span>
        </Button>
      </div>
    </div>
  );
}

interface CredentialRowProps {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}

function CredentialRow({ label, value, copied, onCopy }: CredentialRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-[10px] bg-[#ece9df]/70 dark:bg-[#181a1f] border-[1.5px] border-[#141413]/20 dark:border-[#e5e1d5]/20 px-2.5 py-1.5">
      <div className="min-w-0">
        <span className="block font-mono-label text-[10px] font-semibold uppercase tracking-[0.1em] text-[#5c5a54] dark:text-[#9e9b91]">
          {label}
        </span>
        <span className="block font-mono-label text-[11px] font-medium text-[#141413] dark:text-[#f2f0e8] truncate">
          {value}
        </span>
      </div>
      <button
        type="button"
        onClick={onCopy}
        title={`Copy ${label.toLowerCase()}`}
        aria-label={`Copy ${label.toLowerCase()}`}
        className="p-1 rounded-md text-[#474642] dark:text-[#c6c3b8] hover:bg-[#141413]/8 dark:hover:bg-[#f2f0e8]/10 hover:text-[#141413] dark:hover:text-[#f2f0e8] transition-colors cursor-pointer shrink-0"
      >
        {copied ? (
          <Check size={12} className="text-emerald-700 dark:text-emerald-400" />
        ) : (
          <Copy size={12} />
        )}
      </button>
    </div>
  );
}
