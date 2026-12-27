import { subscriptionApi } from "../api/subscriptionApi";
import type { PlanOfferLines, RawPlanDto, RawPlanLimitDto, SubscriptionPlan } from "../types/subscriptionTypes";

/** What the backend gives for one payment: a plan for its interval in days, then it ends (nothing renews). */
const INTERVAL_DAYS: Record<string, number> = { monthly: 30, yearly: 365 };
const daysOf = (interval?: string) => INTERVAL_DAYS[(interval ?? "").trim().toLowerCase()] ?? 30;

const formatPlanPrice = (price: number): string => `₦${price.toLocaleString("en-NG")}`;

const WINDOW_SUFFIX: Record<RawPlanLimitDto["window"], string> = {
  Day: " a day",
  Week: " a week",
  Month: " a month",
  Total: "",
};

const isPlanLimit = (value: unknown): value is RawPlanLimitDto =>
  typeof value === "object" &&
  value !== null &&
  "window" in value &&
  typeof value.window === "string" &&
  value.window in WINDOW_SUFFIX &&
  "max" in value &&
  (value.max === null || typeof value.max === "number");

const plural = (count: number, word: string) => `${count.toLocaleString("en-NG")} ${word}${count === 1 ? "" : "s"}`;

const limitOf = (raw: Pick<RawPlanDto, "limits">, key: string): RawPlanLimitDto | null => {
  const value = raw.limits?.[key];
  return isPlanLimit(value) ? value : null;
};

/** One sentence per limit: "3 full practice tests a day", "Unlimited AI tutor messages". */
export const offerLinesOf = (raw: Pick<RawPlanDto, "limits" | "customQuestionPool"> & Partial<Pick<RawPlanDto, "features">>): PlanOfferLines => {
  const counted = (key: string, word: string) => {
    const value = limitOf(raw, key);
    if (!value) return null;
    return value.max === null ? `Unlimited ${word}s` : `${plural(value.max, word)}${WINDOW_SUFFIX[value.window]}`;
  };
  // How many questions a plan opens is the API's own line, so the number lives in one place
  const questionBank = raw.features?.find((line) => /past questions|free questions/i.test(line));
  return {
    standard: counted("standard_tests", "full practice test"),
    ai: counted("ai_messages", "AI tutor message"),
    custom: questionBank ?? (raw.customQuestionPool?.toLowerCase() === "all" ? "Custom tests from the whole question bank" : null),
    solutions: limitOf(raw, "solutions")?.max === 0 ? null : counted("solutions", "solution"),
  };
};

/**
 * Everything a plan gives, one line each and in the same order on every plan, so plans compare line
 * by line. A test that never comes back (Free's one full test) is a taster, not part of the plan.
 */
export const checklistOf = (raw: Pick<RawPlanDto, "limits" | "customQuestionPool" | "features">): string[] => {
  const { standard, custom, solutions, ai } = offerLinesOf(raw);
  const isTaster = raw.limits?.standard_tests?.window === "Total";
  const leading = [isTaster ? null : standard, custom, solutions, ai].filter((line): line is string => line !== null);
  return [...new Set([...leading, ...(raw.features ?? [])])];
};

const norm = (text: string) => text.trim().toLowerCase();

const formatDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/** The period sent with a payment, matching what the backend grants: the plan's days from today. */
const calculatePeriodDates = (days = 30) => {
  const startDate = new Date();
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + days);
  return { startPeriod: formatDate(startDate), endPeriod: formatDate(endDate) };
};

const checkIsCurrentPlan = (rawPlan: RawPlanDto, activePlanName?: string): boolean => {
  if (!activePlanName) return false;
  const active = norm(activePlanName);
  return active === norm(rawPlan.name ?? "") || active === norm(rawPlan.slug ?? "") || (active === "free" && rawPlan.price === 0);
};

const transformPlans = (rawPlans: RawPlanDto[], activePlanName?: string): SubscriptionPlan[] => {
  return rawPlans.map((rawPlan, index) => {
    const days = daysOf(rawPlan.interval);
    return {
      id: rawPlan.planId,
      name: rawPlan.name,
      slug: rawPlan.slug,
      audience: rawPlan.audience,
      description: rawPlan.description,
      price: rawPlan.price,
      interval: rawPlan.interval,
      days,
      formattedPrice: formatPlanPrice(rawPlan.price),
      billingNote: rawPlan.price === 0 ? "always free" : `for ${days} days, paid once`,
      isCurrentPlan: checkIsCurrentPlan(rawPlan, activePlanName),
      highlighted: rawPlan.slug?.toLowerCase() === "standard" || index === 1,
      offerLines: offerLinesOf(rawPlan),
      solutionLimit: limitOf(rawPlan, "solutions"),
      checklist: checklistOf(rawPlan),
    };
  });
};

export const subscriptionService = {
  async getSubscriptionPlans(activePlanName?: string): Promise<SubscriptionPlan[]> {
    return transformPlans(await subscriptionApi.getPlans(), activePlanName);
  },

  /** Starts a payment and returns Paystack's checkout address. */
  async initiatePayment(plan: Pick<SubscriptionPlan, "id" | "days">): Promise<string> {
    if (!plan.id) throw new Error("Plan ID is required to initiate payment");
    const { startPeriod, endPeriod } = calculatePeriodDates(plan.days);
    return subscriptionApi.initiatePayment({ planId: plan.id, startPeriod, endPeriod });
  },
};
