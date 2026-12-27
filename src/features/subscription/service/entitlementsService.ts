import { AppError } from "@/core/errors";
import { subscriptionApi } from "../api/subscriptionApi";
import type { Entitlements, FreeQuestionPool, LimitUsage, RawLimitUsageDto } from "../types/subscriptionTypes";

const FREE_PLAN = "free";

export const toLimitUsage = (raw: RawLimitUsageDto | null | undefined): LimitUsage | null => {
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

/** The plan's own name, "Standard" or "Free": sentence case, without a trailing "plan". */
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
 * The account menu's plan line: "Standard · ends 14 Jan" on a paid plan, "Free" on Free.
 * Payments are one-off, so a paid plan ends; it never renews.
 */
export const describePlan = (entitlements: Entitlements): string => {
  const name = formatPlanName(entitlements.planName || (entitlements.isPaid ? "Paid" : "Free"));
  return entitlements.isPaid && entitlements.periodEnd ? `${name} · ends ${formatDayMonth(entitlements.periodEnd)}` : name;
};

/** The free plan's custom-test question set; null when custom tests can use every question. */
export const describeFreeQuestionPool = (entitlements: Entitlements): FreeQuestionPool | null => {
  if (entitlements.isPaid || !entitlements.freeQuestionCounts) return null;
  return { maxBySubject: entitlements.freeQuestionCounts };
};

/** True while the only standard test the free plan ever gives (it never resets) is still there to take. */
export const isOnlyFreeStandardTest = ({ isPaid, standardTests }: Entitlements): boolean =>
  !isPaid && standardTests?.max === 1 && standardTests.window === "Total" && !standardTests.isUsedUp;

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
        solutions: toLimitUsage(raw.solutions),
        freeQuestionCounts: lowercaseKeys(raw.freeQuestionCounts ?? null),
      };
    } catch (error: unknown) {
      throw new AppError("We couldn't load your plan.", "ENTITLEMENTS_FAILED", undefined, error);
    }
  },
};
