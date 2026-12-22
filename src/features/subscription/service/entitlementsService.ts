import { AppError } from "@/core/errors";
import { subscriptionApi } from "../api/subscriptionApi";
import type {
  AiMessageAllowance,
  Entitlements,
  FreeQuestionPool,
  LimitUsage,
  RawLimitUsageDto,
  StandardTestAllowance,
} from "../types/subscriptionTypes";

const FREE_PLAN = "free";

const toLimitUsage = (raw: RawLimitUsageDto | null): LimitUsage | null => {
  if (!raw) return null;
  const remaining = raw.max === null ? null : Math.max(0, raw.max - raw.used);
  return {
    used: raw.used,
    max: raw.max,
    window: raw.window,
    resetsAt: raw.resetsAtUtc ? new Date(raw.resetsAtUtc) : null,
    remaining,
    isUsedUp: remaining === 0,
  };
};

/** "Monday 21 Dec", in Lagos time (limits reset at Lagos midnight); built from parts so every browser agrees. */
export const formatResetDay = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("weekday")} ${part("day")} ${part("month")}`;
};

/** The plan's own name, "Scholar" or "Free": sentence case, without a trailing "plan". */
export const formatPlanName = (name: string): string => {
  const bare = name.trim().replace(/\s*plan$/i, "");
  return `${bare.charAt(0).toUpperCase()}${bare.slice(1).toLowerCase()}`;
};

/** "14 Jan", in Lagos time; built from parts so every browser agrees. */
const formatDayMonth = (date: Date): string => {
  const parts = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")} ${part("month")}`;
};

/**
 * The account menu's plan line: "Scholar · ends 14 Jan" on a paid plan, "Free" on Free.
 * Payments are one-off, so a paid plan ends; it never renews.
 */
export const describePlan = (entitlements: Entitlements): string => {
  const name = formatPlanName(entitlements.planName || (entitlements.isPaid ? "Paid" : "Free"));
  return entitlements.isPaid && entitlements.periodEnd ? `${name} · ends ${formatDayMonth(entitlements.periodEnd)}` : name;
};

const WINDOW_PHRASE: Record<LimitUsage["window"], string> = {
  Day: "today",
  Week: "this week",
  Month: "this month",
  Total: "",
};

const WINDOW_POSSESSIVE: Record<LimitUsage["window"], string> = {
  Day: "today's",
  Week: "this week's",
  Month: "this month's",
  Total: "your",
};

const tests = (count: number) => `standard test${count === 1 ? "" : "s"}`;

/** Turns the plan's standard-test usage into the Standard tab's copy. */
export const describeStandardAllowance = (entitlements: Entitlements): StandardTestAllowance | null => {
  const usage = entitlements.standardTests;
  if (!usage || usage.max === null || usage.remaining === null) return null;

  const showUpgrade = !entitlements.isPaid;
  const free = entitlements.isPaid ? "" : "free ";

  if (usage.isUsedUp) {
    const when =
      usage.window === "Day"
        ? "More open tomorrow."
        : usage.resetsAt
          ? `Your next one opens ${formatResetDay(usage.resetsAt)}.`
          : "";
    return {
      summary: null,
      blockedMessage: `You've used ${WINDOW_POSSESSIVE[usage.window]} ${free}${tests(usage.max)}. ${when}`.trim(),
      showUpgrade,
    };
  }

  const summary =
    usage.max === 1
      ? `Your ${free}standard test for ${WINDOW_PHRASE[usage.window]} is ready.`
      : `${usage.remaining} of ${usage.max} ${tests(usage.max)} left ${WINDOW_PHRASE[usage.window]}.`;

  return { summary: summary.replace(/\s+\./, "."), blockedMessage: null, showUpgrade: false };
};

/** Paid plans only hear about the AI allowance when this few messages are left. */
const PAID_AI_WARNING_AT = 10;

const messages = (count: number) => `AI message${count === 1 ? "" : "s"}`;

/** Turns the plan's AI usage into the tutor's line. */
export const describeAiAllowance = (entitlements: Entitlements): AiMessageAllowance | null => {
  const usage = entitlements.aiMessages;
  if (!usage || usage.max === null || usage.remaining === null) return null;

  const free = entitlements.isPaid ? "" : "free ";
  const today = WINDOW_PHRASE[usage.window];

  if (usage.isUsedUp) {
    const when =
      usage.window === "Day"
        ? "More open tomorrow."
        : usage.resetsAt
          ? `More open ${formatResetDay(usage.resetsAt)}.`
          : "";
    return {
      summary: null,
      blockedMessage: `You've used ${WINDOW_POSSESSIVE[usage.window]} ${free}${messages(usage.max)}. ${when}`.trim(),
      showUpgrade: !entitlements.isPaid,
    };
  }

  const worthSaying = !entitlements.isPaid || usage.remaining <= PAID_AI_WARNING_AT;
  return {
    summary: worthSaying ? `${usage.remaining} of ${usage.max} ${free}${messages(usage.max)} left ${today}`.trim() + "." : null,
    blockedMessage: null,
    showUpgrade: false,
  };
};

/** The free plan's custom-test question set; null when custom tests can use every question. */
export const describeFreeQuestionPool = (entitlements: Entitlements): FreeQuestionPool | null => {
  if (entitlements.isPaid || !entitlements.freeQuestionCounts) return null;
  return {
    maxBySubject: entitlements.freeQuestionCounts,
    summary: "On the Free plan, custom tests use a free set of questions in each subject.",
  };
};

const lowercaseKeys = (counts: Record<string, number> | null): Record<string, number> | null =>
  counts && Object.fromEntries(Object.entries(counts).map(([subject, count]) => [subject.toLowerCase(), count]));

export const entitlementsService = {
  /** Rejects only with an AppError whose message is safe to show. */
  async getEntitlements(): Promise<Entitlements> {
    try {
      const raw = await subscriptionApi.getEntitlements();
      return {
        planSlug: raw.plan.slug,
        planName: raw.plan.name,
        isPaid: raw.plan.slug.toLowerCase() !== FREE_PLAN,
        periodEnd: raw.plan.periodEndUtc ? new Date(raw.plan.periodEndUtc) : null,
        standardTests: toLimitUsage(raw.standardTests),
        aiMessages: toLimitUsage(raw.aiMessages),
        freeQuestionCounts: lowercaseKeys(raw.freeQuestionCounts ?? null),
      };
    } catch (error: unknown) {
      throw new AppError("We couldn't load your plan.", "ENTITLEMENTS_FAILED", undefined, error);
    }
  },
};
