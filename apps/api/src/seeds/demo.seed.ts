import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import type {
  ApplicationStatus,
  InterviewMode,
  InterviewRoundType,
  InterviewStatus,
  WorkType,
} from "@hireflow/shared";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import "../config/env.js";
import { ApplicationModel } from "../modules/applications/application.model.js";
import { UserModel } from "../modules/auth/user.model.js";
import { InterviewModel } from "../modules/interviews/interview.model.js";
import { ResumeModel } from "../modules/resumes/resume.model.js";

const SALT_ROUNDS = 12;

const SEED_USER = {
  name: "Vishnu Thangaraj",
  email: "connect@vishnuthangaraj.in",
  password: "vishnuthangaraj@123",
  role: "user" as const,
};

interface SeedResumeInput {
  key: "v1" | "v2";
  name: string;
  originalFilename: string;
  mimeType: string;
  format: string;
  bytes: number;
  cloudinaryPublicId: string;
  cloudinaryAssetId: string;
  resourceType: "raw" | "image" | "video";
  deliveryType: "upload" | "authenticated" | "private";
  version: number;
  fileUrl: string;
  createdAt: Date;
  updatedAt: Date;
}

const SEED_RESUMES: readonly SeedResumeInput[] = [
  {
    key: "v1",
    name: "SDE version-1",
    originalFilename: "version-1.pdf",
    mimeType: "application/pdf",
    format: "pdf",
    bytes: 112676,
    cloudinaryPublicId: "portfolio/resumes/version-1_sxmzom.pdf",
    cloudinaryAssetId: "ddaf554d4c5f408861889175de9c9887",
    resourceType: "raw",
    deliveryType: "upload",
    version: 1796571039,
    fileUrl:
      "https://res.cloudinary.com/vishnuthangaraj/raw/upload/v1796571039/portfolio/resumes/version-1_sxmzom.pdf",
    createdAt: new Date("2026-12-06T15:30:40.223Z"),
    updatedAt: new Date("2026-12-06T15:30:40.223Z"),
  },
  {
    key: "v2",
    name: "SDE version-2",
    originalFilename: "version-2.pdf",
    mimeType: "application/pdf",
    format: "pdf",
    bytes: 112692,
    cloudinaryPublicId: "portfolio/resumes/version-2_rfjgxe.pdf",
    cloudinaryAssetId: "53ef3b52ef0fa38569b4198dd618eec4",
    resourceType: "raw",
    deliveryType: "upload",
    version: 1796571842,
    fileUrl:
      "https://res.cloudinary.com/vishnuthangaraj/raw/upload/v1796571842/portfolio/resumes/version-2_rfjgxe.pdf",
    createdAt: new Date("2026-12-06T15:44:03.513Z"),
    updatedAt: new Date("2026-12-06T15:44:03.513Z"),
  },
];

interface SeedHistoryStep {
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string;
  daysAgo: number;
  hourOffset?: number;
}

interface SeedApplicationInput {
  company: string;
  companyWebsite: string;
  jobTitle: string;
  jobLink: string;
  jobDescription: string;
  location: string;
  workType: WorkType;
  salary: string;
  source: string;
  appliedDaysAgo: number;
  contactPerson: string;
  notes: string;
  resumeKey: "v1" | "v2" | null;
  status: ApplicationStatus;
  history: SeedHistoryStep[];
}

function daysAgo(days: number, hourOffset = 10): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  date.setUTCHours(hourOffset, 15, 0, 0);
  return date;
}

const SEED_APPLICATIONS: readonly SeedApplicationInput[] = [
  {
    company: "Razorpay",
    companyWebsite: "https://razorpay.com",
    jobTitle: "Senior Software Engineer — Payments Platform",
    jobLink: "https://razorpay.com/jobs/",
    jobDescription:
      "Design and scale high-throughput payment orchestration APIs using Node.js, TypeScript, and distributed queues. Own reliability, idempotency, and latency SLAs across checkout services.",
    location: "Bengaluru, India",
    workType: "hybrid",
    salary: "₹32–38 LPA",
    source: "Referral",
    appliedDaysAgo: 31,
    contactPerson: "Ananya Krishnan (Tech Recruiter)",
    notes:
      "Strong alignment with distributed transaction handling and TypeScript backend experience. Offer discussion scheduled for compensation breakdown.",
    resumeKey: "v2",
    status: "offer",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Submitted application via employee referral.",
        daysAgo: 31,
        hourOffset: 9,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Recruiter call covered backend architecture and notice period.",
        daysAgo: 26,
        hourOffset: 11,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "DSA & async concurrency coding round — solved rate limiter & idempotency key problem.",
        daysAgo: 20,
        hourOffset: 14,
      },
      {
        fromStatus: "round_1",
        toStatus: "round_2",
        note: "Low-level & high-level system design for webhook delivery at scale.",
        daysAgo: 12,
        hourOffset: 15,
      },
      {
        fromStatus: "round_2",
        toStatus: "hr_final",
        note: "Hiring Manager & Engineering Director discussion on ownership and team fit.",
        daysAgo: 6,
        hourOffset: 16,
      },
      {
        fromStatus: "hr_final",
        toStatus: "offer",
        note: "Received verbal & written offer letter with joining bonus.",
        daysAgo: 2,
        hourOffset: 13,
      },
    ],
  },
  {
    company: "Vercel",
    companyWebsite: "https://vercel.com",
    jobTitle: "Software Engineer, Next.js & Developer Experience",
    jobLink: "https://vercel.com/careers",
    jobDescription:
      "Build full-stack developer tooling, edge runtime diagnostics, and React/TypeScript dashboard experiences used by millions of developers.",
    location: "Remote (APAC / Global)",
    workType: "remote",
    salary: "$145,000 – $170,000",
    source: "Company Careers Page",
    appliedDaysAgo: 28,
    contactPerson: "Marcus Chen (Engineering Lead)",
    notes:
      "Built a small Next.js App Router benchmark demo prior to Round 2. Final executive chat coming up this week.",
    resumeKey: "v2",
    status: "hr_final",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Applied directly on Vercel careers portal with portfolio links.",
        daysAgo: 28,
        hourOffset: 8,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Initial culture and async remote communication screen.",
        daysAgo: 22,
        hourOffset: 10,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "TypeScript & React performance debugging live session.",
        daysAgo: 15,
        hourOffset: 12,
      },
      {
        fromStatus: "round_1",
        toStatus: "round_2",
        note: "Architecture deep dive on build caching and streaming SSR.",
        daysAgo: 8,
        hourOffset: 15,
      },
      {
        fromStatus: "round_2",
        toStatus: "hr_final",
        note: "Final leadership & compensation alignment round scheduled.",
        daysAgo: 3,
        hourOffset: 11,
      },
    ],
  },
  {
    company: "Stripe",
    companyWebsite: "https://stripe.com",
    jobTitle: "Full Stack Engineer, Billing & Invoicing",
    jobLink: "https://stripe.com/jobs",
    jobDescription:
      "Work across TypeScript, React, and backend APIs to deliver self-serve subscription billing workflows, tax calculation integrations, and merchant dashboards.",
    location: "Bengaluru, India",
    workType: "hybrid",
    salary: "₹38–46 LPA",
    source: "Recruiter Outreach",
    appliedDaysAgo: 24,
    contactPerson: "Priya Nair (Technical Sourcer)",
    notes:
      "Practical integration round went smoothly; preparing for architecture + bug-squash Round 2.",
    resumeKey: "v2",
    status: "round_2",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Recruiter reached out on LinkedIn; submitted updated SDE v2 resume.",
        daysAgo: 24,
        hourOffset: 10,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "60-minute HackerRank practical API integration assessment.",
        daysAgo: 18,
        hourOffset: 14,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "Live coding: implement invoice proration & webhook retry queue.",
        daysAgo: 10,
        hourOffset: 16,
      },
      {
        fromStatus: "round_1",
        toStatus: "round_2",
        note: "Advanced to virtual onsite Round 2 (Bug Squash & System Design).",
        daysAgo: 4,
        hourOffset: 12,
      },
    ],
  },
  {
    company: "Postman",
    companyWebsite: "https://postman.com",
    jobTitle: "Software Engineer II — API Client & Collaboration",
    jobLink: "https://www.postman.com/company/careers/",
    jobDescription:
      "Develop real-time collaborative workspaces, schema validation pipelines, and high-performance TypeScript services powering Postman API Platform.",
    location: "Bengaluru, India",
    workType: "hybrid",
    salary: "₹26–32 LPA",
    source: "LinkedIn",
    appliedDaysAgo: 19,
    contactPerson: "Rohan Deshmukh (Staff Engineer)",
    notes:
      "Discussed WebSocket state sync and optimistic UI updates. Waiting on Round 1 feedback.",
    resumeKey: "v2",
    status: "round_1",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Applied via LinkedIn Easy Apply and followed up with hiring lead.",
        daysAgo: 19,
        hourOffset: 9,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Recruiter screen & take-home API collection diffing exercise.",
        daysAgo: 13,
        hourOffset: 11,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "Completed Round 1 technical pairing on Node.js & React state sync.",
        daysAgo: 5,
        hourOffset: 15,
      },
    ],
  },
  {
    company: "Linear",
    companyWebsite: "https://linear.app",
    jobTitle: "Product Engineer",
    jobLink: "https://linear.app/careers",
    jobDescription:
      "Craft fast, keyboard-first web interfaces with local-first sync engines, clean data models, and relentless attention to UI polish.",
    location: "Remote",
    workType: "remote",
    salary: "$140,000 – $165,000",
    source: "Wellfound",
    appliedDaysAgo: 17,
    contactPerson: "Elena Rostova (Hiring Team)",
    notes:
      "Shared HireFlow Kanban board interaction architecture during intro screen.",
    resumeKey: "v2",
    status: "round_1",
    history: [
      {
        fromStatus: null,
        toStatus: "wishlist",
        note: "Saved role after reading Linear's engineering blog on sync engines.",
        daysAgo: 21,
        hourOffset: 10,
      },
      {
        fromStatus: "wishlist",
        toStatus: "applied",
        note: "Sent tailored cover note and SDE v2 resume.",
        daysAgo: 17,
        hourOffset: 11,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "30-minute product engineering portfolio walkthrough.",
        daysAgo: 11,
        hourOffset: 14,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "Scheduled technical deep-dive on optimistic UI & IndexedDB caching.",
        daysAgo: 5,
        hourOffset: 16,
      },
    ],
  },
  {
    company: "Atlassian",
    companyWebsite: "https://atlassian.com",
    jobTitle: "Software Engineer — Jira Cloud",
    jobLink: "https://www.atlassian.com/company/careers",
    jobDescription:
      "Build scalable React + GraphQL + microservices features for Jira Software Cloud with strong focus on accessibility and multi-tenant performance.",
    location: "Bengaluru, India",
    workType: "remote",
    salary: "₹28–35 LPA",
    source: "LinkedIn",
    appliedDaysAgo: 14,
    contactPerson: "Sneha Iyer (Talent Partner)",
    notes:
      "Completed Karat technical screen; awaiting confirmation for full loop.",
    resumeKey: "v1",
    status: "screening",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Applied under Atlassian Team Anywhere remote track.",
        daysAgo: 14,
        hourOffset: 10,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Completed online coding assessment and recruiter intake call.",
        daysAgo: 7,
        hourOffset: 13,
      },
    ],
  },
  {
    company: "Cloudflare",
    companyWebsite: "https://cloudflare.com",
    jobTitle: "Full-Stack Engineer — Workers & Pages",
    jobLink: "https://www.cloudflare.com/careers/",
    jobDescription:
      "Build developer control-plane APIs, deployment logs streaming, and edge analytics dashboards for Cloudflare Workers.",
    location: "Remote",
    workType: "remote",
    salary: "$135,000 – $155,000",
    source: "Company Careers Page",
    appliedDaysAgo: 7,
    contactPerson: "",
    notes:
      "Highlighted experience with Cloudflare/edge deployments and Node.js streaming.",
    resumeKey: "v2",
    status: "applied",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Submitted application via Cloudflare careers page.",
        daysAgo: 7,
        hourOffset: 12,
      },
    ],
  },
  {
    company: "Zerodha",
    companyWebsite: "https://zerodha.com",
    jobTitle: "Full Stack Developer — Kite & Console",
    jobLink: "https://zerodha.com/careers/",
    jobDescription:
      "Work on low-latency web dashboards, portfolio reporting pipelines, and clean APIs serving millions of retail investors.",
    location: "Bengaluru, India",
    workType: "onsite",
    salary: "₹24–30 LPA",
    source: "Referral",
    appliedDaysAgo: 4,
    contactPerson: "Karthik Rao (Senior Engineer)",
    notes:
      "Referred internally by Karthik; emphasized pragmatic engineering and minimal dependencies.",
    resumeKey: "v2",
    status: "applied",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Applied with referral and GitHub project showcase.",
        daysAgo: 4,
        hourOffset: 10,
      },
    ],
  },
  {
    company: "Datadog",
    companyWebsite: "https://datadoghq.com",
    jobTitle: "Software Engineer — Observability Dashboards",
    jobLink: "https://careers.datadoghq.com/",
    jobDescription:
      "Build high-density time-series visualization components and log explorer queries in React and TypeScript.",
    location: "Remote",
    workType: "remote",
    salary: "$145,000 – $175,000",
    source: "LinkedIn",
    appliedDaysAgo: 2,
    contactPerson: "",
    notes:
      "Tailoring resume bullets around telemetry charts and large-dataset virtualization before applying.",
    resumeKey: null,
    status: "wishlist",
    history: [
      {
        fromStatus: null,
        toStatus: "wishlist",
        note: "Bookmarked role; plan to apply after updating metrics on portfolio.",
        daysAgo: 2,
        hourOffset: 17,
      },
    ],
  },
  {
    company: "Supabase",
    companyWebsite: "https://supabase.com",
    jobTitle: "Full Stack TypeScript Engineer — Studio",
    jobLink: "https://supabase.com/careers",
    jobDescription:
      "Improve Supabase Studio SQL editor, auth management flows, and real-time database inspection tools.",
    location: "Remote",
    workType: "remote",
    salary: "$130,000 – $155,000",
    source: "Wellfound",
    appliedDaysAgo: 1,
    contactPerson: "",
    notes:
      "Open-source contributions to TypeScript tooling could be a strong differentiator here.",
    resumeKey: null,
    status: "wishlist",
    history: [
      {
        fromStatus: null,
        toStatus: "wishlist",
        note: "Saved to wishlist for next batch of remote applications.",
        daysAgo: 1,
        hourOffset: 18,
      },
    ],
  },
  {
    company: "Swiggy",
    companyWebsite: "https://swiggy.com",
    jobTitle: "SDE II — Consumer Web Experience",
    jobLink: "https://careers.swiggy.com/",
    jobDescription:
      "Optimize core web vitals, SSR hydration, and checkout reliability for Swiggy's high-traffic consumer storefront.",
    location: "Bengaluru, India",
    workType: "onsite",
    salary: "₹26–31 LPA",
    source: "LinkedIn",
    appliedDaysAgo: 38,
    contactPerson: "Divya Menon (HR)",
    notes:
      "Good feedback on frontend fundamentals, but they preferred deeper micro-frontend migration experience.",
    resumeKey: "v1",
    status: "rejected",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Submitted SDE v1 resume via LinkedIn.",
        daysAgo: 38,
        hourOffset: 9,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Cleared initial HR & JavaScript fundamentals screen.",
        daysAgo: 33,
        hourOffset: 11,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "Machine coding round: built debounced search & cart state manager.",
        daysAgo: 27,
        hourOffset: 15,
      },
      {
        fromStatus: "round_1",
        toStatus: "rejected",
        note: "Received email update — role filled with another candidate.",
        daysAgo: 21,
        hourOffset: 16,
      },
    ],
  },
  {
    company: "CRED",
    companyWebsite: "https://cred.club",
    jobTitle: "Backend Engineer — Node.js & Distributed Systems",
    jobLink: "https://careers.cred.club/",
    jobDescription:
      "Architect reward ledger microservices, high-concurrency event consumers, and internal developer platforms.",
    location: "Bengaluru, India",
    workType: "onsite",
    salary: "₹28–34 LPA",
    source: "Recruiter Outreach",
    appliedDaysAgo: 42,
    contactPerson: "Siddharth Verma (Talent Acquisition)",
    notes:
      "Sent two polite follow-up emails after screening assignment with no reply.",
    resumeKey: "v1",
    status: "ghosted",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Applied after recruiter outreach.",
        daysAgo: 42,
        hourOffset: 10,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Submitted backend take-home assignment on event-driven ledger.",
        daysAgo: 36,
        hourOffset: 14,
      },
      {
        fromStatus: "screening",
        toStatus: "ghosted",
        note: "No response after 3 weeks and two follow-ups; marked as ghosted.",
        daysAgo: 14,
        hourOffset: 11,
      },
    ],
  },
  {
    company: "Freshworks",
    companyWebsite: "https://freshworks.com",
    jobTitle: "Senior Frontend Engineer — Freshdesk",
    jobLink: "https://www.freshworks.com/company/careers/",
    jobDescription:
      "Lead accessible component library development and real-time agent workspace improvements in React and TypeScript.",
    location: "Chennai, India",
    workType: "hybrid",
    salary: "₹22–27 LPA",
    source: "Indeed",
    appliedDaysAgo: 35,
    contactPerson: "Meenakshi Sundaram (Recruiter)",
    notes:
      "Withdrew voluntarily to focus on Bengaluru/remote backend & full-stack offers.",
    resumeKey: "v1",
    status: "withdrawn",
    history: [
      {
        fromStatus: null,
        toStatus: "applied",
        note: "Applied with SDE v1 resume.",
        daysAgo: 35,
        hourOffset: 9,
      },
      {
        fromStatus: "applied",
        toStatus: "screening",
        note: "Completed recruiter screening call.",
        daysAgo: 30,
        hourOffset: 12,
      },
      {
        fromStatus: "screening",
        toStatus: "round_1",
        note: "Completed frontend architecture interview.",
        daysAgo: 23,
        hourOffset: 15,
      },
      {
        fromStatus: "round_1",
        toStatus: "withdrawn",
        note: "Withdrew application after advancing in higher-priority pipelines.",
        daysAgo: 16,
        hourOffset: 10,
      },
    ],
  },
];

async function upsertSeedUser() {
  const email = SEED_USER.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(SEED_USER.password, SALT_ROUNDS);
  const existing = await UserModel.findOne({ email });

  if (existing) {
    existing.name = SEED_USER.name;
    existing.passwordHash = passwordHash;
    existing.role = SEED_USER.role;
    await existing.save();
    console.log(`Updated user: ${existing.email} (${existing._id.toString()})`);
    return existing;
  }

  const created = await UserModel.create({
    name: SEED_USER.name,
    email,
    passwordHash,
    role: SEED_USER.role,
  });
  console.log(`Created user: ${created.email} (${created._id.toString()})`);
  return created;
}

async function upsertSeedResumes(userId: mongoose.Types.ObjectId) {
  const resumeMap = new Map<"v1" | "v2", mongoose.Types.ObjectId>();

  for (const item of SEED_RESUMES) {
    const existing = await ResumeModel.findOne({
      userId,
      $or: [
        { fileUrl: item.fileUrl },
        { cloudinaryPublicId: item.cloudinaryPublicId },
      ],
    });

    if (existing) {
      existing.name = item.name;
      existing.originalFilename = item.originalFilename;
      existing.mimeType = item.mimeType;
      existing.format = item.format;
      existing.bytes = item.bytes;
      existing.cloudinaryPublicId = item.cloudinaryPublicId;
      existing.cloudinaryAssetId = item.cloudinaryAssetId;
      existing.resourceType = item.resourceType;
      existing.deliveryType = item.deliveryType;
      existing.version = item.version;
      existing.fileUrl = item.fileUrl;
      await existing.save();
      resumeMap.set(item.key, existing._id);
      console.log(
        `Updated resume "${existing.name}" (${existing._id.toString()})`,
      );
    } else {
      const created = await ResumeModel.create({
        userId,
        name: item.name,
        originalFilename: item.originalFilename,
        mimeType: item.mimeType,
        format: item.format,
        bytes: item.bytes,
        cloudinaryPublicId: item.cloudinaryPublicId,
        cloudinaryAssetId: item.cloudinaryAssetId,
        resourceType: item.resourceType,
        deliveryType: item.deliveryType,
        version: item.version,
        fileUrl: item.fileUrl,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      });
      resumeMap.set(item.key, created._id);
      console.log(
        `Created resume "${created.name}" (${created._id.toString()})`,
      );
    }
  }

  return resumeMap;
}

interface SeedInterviewInput {
  company: string;
  title: string;
  roundType: InterviewRoundType;
  daysFromNow: number;
  hourUtc: number;
  minuteUtc?: number;
  durationMinutes: number;
  mode: InterviewMode;
  meetingLink?: string;
  location?: string;
  interviewer?: string;
  notes?: string;
  status: InterviewStatus;
}

function relativeInterviewDate(
  daysFromNow: number,
  hourUtc: number,
  minuteUtc = 0,
): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return date;
}

const SEED_INTERVIEWS: readonly SeedInterviewInput[] = [
  {
    company: "Stripe",
    title: "System Design — Distributed Ledger API",
    roundType: "system_design",
    daysFromNow: 0,
    hourUtc: 18,
    minuteUtc: 0,
    durationMinutes: 60,
    mode: "video",
    meetingLink: "https://meet.google.com/abc-defg-hij",
    interviewer: "Priya Nair (Staff Engineer)",
    notes: "Focus on idempotency keys, partitioning, and webhook retry guarantees.",
    status: "scheduled",
  },
  {
    company: "Vercel",
    title: "Final Culture & Leadership Chat",
    roundType: "hr_final",
    daysFromNow: 1,
    hourUtc: 14,
    minuteUtc: 30,
    durationMinutes: 45,
    mode: "video",
    meetingLink: "https://zoom.us/j/1234567890",
    interviewer: "Marcus Lee (VP of Engineering)",
    notes: "Prepare questions on developer experience roadmap and team autonomy.",
    status: "scheduled",
  },
  {
    company: "Postman",
    title: "Technical Deep Dive — API Runtime",
    roundType: "technical",
    daysFromNow: 3,
    hourUtc: 10,
    minuteUtc: 0,
    durationMinutes: 60,
    mode: "video",
    meetingLink: "https://meet.google.com/xyz-uvwx-rst",
    interviewer: "Karthik Rao (Senior SDE)",
    notes: "Expect live TypeScript problem solving and async concurrency questions.",
    status: "rescheduled",
  },
  {
    company: "Linear",
    title: "Product Engineering Pairing",
    roundType: "technical",
    daysFromNow: 6,
    hourUtc: 16,
    minuteUtc: 0,
    durationMinutes: 90,
    mode: "video",
    meetingLink: "https://meet.google.com/lin-ear-pair",
    interviewer: "Elena Gomez (Product Engineer)",
    notes: "Local-first sync architecture and keyboard accessibility discussion.",
    status: "scheduled",
  },
  {
    company: "Atlassian",
    title: "Recruiter Intro Screen",
    roundType: "screening",
    daysFromNow: -3,
    hourUtc: 9,
    minuteUtc: 30,
    durationMinutes: 30,
    mode: "phone",
    location: "+91 80-4000-1234",
    interviewer: "Rohan Mehta (Talent Partner)",
    notes: "Discussed role scope, hybrid expectations, and compensation band.",
    status: "completed",
  },
];

async function upsertSeedInterviews(
  userId: mongoose.Types.ObjectId,
  applicationByCompany: Map<string, mongoose.Types.ObjectId>,
) {
  let createdCount = 0;
  let updatedCount = 0;

  for (const item of SEED_INTERVIEWS) {
    const applicationId = applicationByCompany.get(item.company);
    if (!applicationId) continue;

    const payload = {
      userId,
      applicationId,
      title: item.title,
      roundType: item.roundType,
      scheduledAt: relativeInterviewDate(
        item.daysFromNow,
        item.hourUtc,
        item.minuteUtc ?? 0,
      ),
      durationMinutes: item.durationMinutes,
      mode: item.mode,
      meetingLink: item.meetingLink,
      location: item.location,
      interviewer: item.interviewer,
      notes: item.notes,
      status: item.status,
    };

    const existing = await InterviewModel.findOne({
      userId,
      applicationId,
      title: item.title,
    });

    if (existing) {
      existing.set(payload);
      await existing.save();
      updatedCount += 1;
    } else {
      await InterviewModel.create(payload);
      createdCount += 1;
    }
  }

  console.log(
    `Interviews seeded: ${createdCount} created, ${updatedCount} updated (total ${SEED_INTERVIEWS.length}).`,
  );
}

async function upsertSeedApplications(
  userId: mongoose.Types.ObjectId,
  resumeMap: Map<"v1" | "v2", mongoose.Types.ObjectId>,
) {
  let createdCount = 0;
  let updatedCount = 0;
  const applicationByCompany = new Map<string, mongoose.Types.ObjectId>();

  for (const app of SEED_APPLICATIONS) {
    const resumeId = app.resumeKey ? (resumeMap.get(app.resumeKey) ?? null) : null;
    const statusHistory = app.history.map((step) => ({
      _id: new mongoose.Types.ObjectId(),
      fromStatus: step.fromStatus,
      toStatus: step.toStatus,
      note: step.note,
      changedAt: daysAgo(step.daysAgo, step.hourOffset ?? 10),
    }));

    const payload = {
      userId,
      company: app.company,
      companyWebsite: app.companyWebsite,
      jobTitle: app.jobTitle,
      jobLink: app.jobLink,
      jobDescription: app.jobDescription,
      location: app.location,
      workType: app.workType,
      salary: app.salary,
      source: app.source,
      appliedDate: daysAgo(app.appliedDaysAgo, 9),
      contactPerson: app.contactPerson,
      notes: app.notes,
      resumeId,
      status: app.status,
      statusHistory,
    };

    const existing = await ApplicationModel.findOne({
      userId,
      company: app.company,
      jobTitle: app.jobTitle,
    });

    if (existing) {
      existing.set(payload);
      await existing.save();
      applicationByCompany.set(app.company, existing._id);
      updatedCount += 1;
    } else {
      const created = await ApplicationModel.create(payload);
      applicationByCompany.set(app.company, created._id);
      createdCount += 1;
    }
  }

  console.log(
    `Applications seeded: ${createdCount} created, ${updatedCount} updated (total ${SEED_APPLICATIONS.length}).`,
  );

  return applicationByCompany;
}

async function seedDemoData() {
  await connectDatabase();

  try {
    const user = await upsertSeedUser();
    const resumeMap = await upsertSeedResumes(user._id);
    const applicationByCompany = await upsertSeedApplications(
      user._id,
      resumeMap,
    );
    await upsertSeedInterviews(user._id, applicationByCompany);
  } finally {
    await disconnectDatabase();
  }
}

seedDemoData().catch((err) => {
  console.error("[DEMO SEED ERROR]", err instanceof Error ? err.message : err);
  process.exit(1);
});
