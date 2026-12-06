import { useState } from "react";
import { cn } from "@/lib/utils";

interface CompanyAvatarProps {
  company: string;
  companyWebsite?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

interface FaviconCandidate {
  src: string;
  minExpectedPx?: number;
}

const ATS_OR_JOB_BOARD_HOSTS = [
  "myworkdayjobs.com",
  "greenhouse.io",
  "lever.co",
  "ashbyhq.com",
  "workable.com",
  "icims.com",
  "smartrecruiters.com",
  "bamboohr.com",
  "jobvite.com",
  "brassring.com",
  "taleo.net",
  "linkedin.com",
  "indeed.com",
  "wellfound.com",
  "naukri.com",
];

const SHARED_PLATFORM_HOSTS = [
  "github.io",
  "gitlab.io",
  "vercel.app",
  "netlify.app",
  "herokuapp.com",
  "pages.dev",
  "web.app",
  "firebaseapp.com",
  "notion.site",
  "webflow.io",
  "wixsite.com",
  "blogspot.com",
  "wordpress.com",
  "medium.com",
  "substack.com",
];

const SECOND_LEVEL_TLDS = new Set(["co", "com", "org", "net", "gov", "edu"]);

function matchesHostList(hostname: string, list: readonly string[]): boolean {
  const lower = hostname.toLowerCase();
  return list.some((item) => lower === item || lower.endsWith(`.${item}`));
}

function getParentCorporateDomain(hostname: string): string | null {
  const clean = hostname.toLowerCase().replace(/^www\./, "");
  if (matchesHostList(clean, SHARED_PLATFORM_HOSTS)) {
    return null;
  }

  const parts = clean.split(".").filter(Boolean);
  if (parts.length <= 2) return null;

  const secondLast = parts[parts.length - 2];
  const isMultiPartTld =
    SECOND_LEVEL_TLDS.has(secondLast) && parts[parts.length - 1].length === 2;
  const apexPartsCount = isMultiPartTld ? 3 : 2;
  if (parts.length <= apexPartsCount) return null;

  const subdomainPrefix = parts.slice(0, parts.length - apexPartsCount).join(".");
  if (!/^(careers?|jobs?|apply|talent|recruiting|work)$/i.test(subdomainPrefix)) {
    return null;
  }

  return parts.slice(-apexPartsCount).join(".");
}

function getFaviconCandidates(website?: string): FaviconCandidate[] {
  if (!website?.trim()) return [];
  const raw = website.trim();
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return [];
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return [];
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!host || matchesHostList(host, ATS_OR_JOB_BOARD_HOSTS)) {
    return [];
  }

  const domains = [host];
  const corporateParent = getParentCorporateDomain(host);
  if (corporateParent && corporateParent !== host) {
    domains.push(corporateParent);
  }

  const candidates: FaviconCandidate[] = [];
  for (const domain of domains) {
    candidates.push({
      src: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`,
      // Google S2 returns a 16x16 generic globe when no real icon exists
      minExpectedPx: 17,
    });
    candidates.push({
      src: `https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`,
    });
  }

  candidates.push({ src: `${parsed.origin}/favicon.ico` });
  return candidates;
}

const sizeClasses: Record<NonNullable<CompanyAvatarProps["size"]>, string> = {
  xs: "w-6 h-6 rounded-md text-[10px]",
  sm: "w-8 h-8 rounded-lg text-[11px]",
  md: "w-9 h-9 rounded-lg text-xs",
  lg: "w-14 h-14 rounded-xl text-lg",
};

export function CompanyAvatar({
  company,
  companyWebsite,
  size = "md",
  className,
}: CompanyAvatarProps) {
  const normalizedWebsite = companyWebsite?.trim() ?? "";
  const candidates = getFaviconCandidates(normalizedWebsite);
  const [failedState, setFailedState] = useState<{
    website: string;
    attempt: number;
  }>({ website: normalizedWebsite, attempt: 0 });

  const activeAttempt =
    failedState.website === normalizedWebsite ? failedState.attempt : 0;
  const activeCandidate = candidates[activeAttempt];
  const initials = company.trim().slice(0, 2).toUpperCase() || "?";

  const advanceAttempt = () => {
    setFailedState({
      website: normalizedWebsite,
      attempt: activeAttempt + 1,
    });
  };

  if (activeCandidate) {
    return (
      <div
        className={cn(
          "bg-[#ffffff] dark:bg-[#181a1f] border-[1.5px] border-[#141413]/25 dark:border-[#e5e1d5]/25 flex items-center justify-center shrink-0 overflow-hidden p-1",
          size === "lg" &&
            "border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809] p-2",
          sizeClasses[size],
          className,
        )}
      >
        <img
          key={activeCandidate.src}
          src={activeCandidate.src}
          alt={`${company} favicon`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            const minPx = activeCandidate.minExpectedPx;
            if (
              minPx &&
              e.currentTarget.naturalWidth < minPx &&
              e.currentTarget.naturalHeight < minPx
            ) {
              advanceAttempt();
            }
          }}
          onError={advanceAttempt}
          className="w-full h-full object-contain rounded-[3px]"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "bg-[#f5b700]/25 dark:bg-[#f5c438]/20 text-[#141413] dark:text-[#f5c438] border border-[#141413]/25 dark:border-[#f5c438]/35 flex items-center justify-center shrink-0 font-bold",
        size === "lg" &&
          "bg-[#f5b700] dark:bg-[#f5c438] text-[#141413] border-[1.5px] border-[#141413] dark:border-[#e5e1d5] shadow-[2px_2px_0_0_#141413] dark:shadow-[2px_2px_0_0_#070809]",
        sizeClasses[size],
        className,
      )}
    >
      {initials}
    </div>
  );
}
