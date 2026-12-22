import { subscriptionApi } from "../api/subscriptionApi";
import type { PlanLimit, PlanOfferLines, RawPlanDto, RawPlanLimitDto, SubscriptionPlan } from "../types/subscriptionTypes";

/** What the backend gives for one payment: a plan for its interval in days, then it ends (nothing renews). */
const INTERVAL_DAYS: Record<string, number> = { monthly: 30, yearly: 365 };
const daysOf = (interval?: string) => INTERVAL_DAYS[(interval ?? "").trim().toLowerCase()] ?? 30;

const formatPlanPrice = (price: number): string => `₦${price.toLocaleString("en-NG")}`;

/** The limits the page shows, in this order. */
const LIMIT_LABELS: Array<[key: string, label: string]> = [
  ["standard_tests", "Standard practice tests"],
  ["ai_messages", "AI tutor messages"],
  ["saved_questions", "Saved questions"],
];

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

/** "1 a week", "100 a day", "25", or "No limit" when the plan sets no maximum. */
export const formatPlanLimit = ({ max, window }: RawPlanLimitDto): string =>
  max === null ? "No limit" : `${max.toLocaleString("en-NG")}${WINDOW_SUFFIX[window]}`;

export const limitsOf = (raw: Pick<RawPlanDto, "limits">): PlanLimit[] =>
  LIMIT_LABELS.flatMap(([key, label]) => {
    const limit = raw.limits?.[key];
    return isPlanLimit(limit) ? [{ label, value: formatPlanLimit(limit) }] : [];
  });

const plural = (count: number, word: string) => `${count.toLocaleString("en-NG")} ${word}${count === 1 ? "" : "s"}`;

/** One sentence per limit: "3 standard practice tests a day", "Unlimited AI tutor messages", "Up to 500 saved questions". */
export const offerLinesOf = (raw: Pick<RawPlanDto, "limits" | "customQuestionPool">): PlanOfferLines => {
  const limit = (key: string) => {
    const value = raw.limits?.[key];
    return isPlanLimit(value) ? value : null;
  };
  const counted = (key: string, word: string) => {
    const value = limit(key);
    if (!value) return null;
    return value.max === null ? `Unlimited ${word}s` : `${plural(value.max, word)}${WINDOW_SUFFIX[value.window]}`;
  };
  const saved = limit("saved_questions");
  return {
    standard: counted("standard_tests", "standard practice test"),
    ai: counted("ai_messages", "AI tutor message"),
    custom: raw.customQuestionPool?.toLowerCase() === "all" ? "Custom tests from the whole question bank" : null,
    saved: saved ? (saved.max === null ? "Unlimited saved questions" : `Up to ${plural(saved.max, "saved question")}`) : null,
  };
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
  // "Everything in X, plus": a line an earlier plan already lists isn't repeated
  const seen = new Set<string>();
  return rawPlans.map((rawPlan, index) => {
    const features = (rawPlan.features ?? []).filter((feature) => !seen.has(norm(feature)));
    (rawPlan.features ?? []).forEach((feature) => seen.add(norm(feature)));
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
      highlighted: rawPlan.slug?.toLowerCase() === "scholar" || index === 1,
      includedLabel: index === 0 ? null : `Everything in ${rawPlans[index - 1].name}, plus:`,
      limits: limitsOf(rawPlan),
      offerLines: offerLinesOf(rawPlan),
      features,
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
