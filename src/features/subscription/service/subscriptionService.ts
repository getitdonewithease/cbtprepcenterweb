import { subscriptionApi } from "../api/subscriptionApi";
import type { PaymentOutcome, PlanLimit, RawPlanDto, SubscriptionPlan } from "../types/subscriptionTypes";

/** What the backend gives for one payment: a plan for its interval in days, then it ends (nothing renews). */
const INTERVAL_DAYS: Record<string, number> = { monthly: 30, yearly: 365 };
const daysOf = (interval?: string) => INTERVAL_DAYS[(interval ?? "").trim().toLowerCase()] ?? 30;

const formatPlanPrice = (price: number): string => `₦${price.toLocaleString("en-NG")}`;

/** The limits the page shows, in this order; -1 from the API means no limit. */
const LIMIT_LABELS: Array<[key: string, label: string]> = [
  ["ai_explanation_limit", "AI explanations"],
  ["daily_practice_limit", "Daily practice"],
  ["saved_questions_limit", "Saved questions"],
];

const limitsOf = (raw: RawPlanDto): PlanLimit[] =>
  LIMIT_LABELS.filter(([key]) => typeof raw.limits?.[key] === "number").map(([key, label]) => {
    const n = raw.limits?.[key] ?? 0;
    return { label, value: n < 0 ? "No limit" : n.toLocaleString("en-NG") };
  });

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
      features,
    };
  });
};

/** Paystack's status words, in plain outcomes for the return screen. */
const CONFIRMING = new Set(["pending", "ongoing", "processing", "queued"]);
const outcomeOf = (status: string, paidAt?: string | null): PaymentOutcome => {
  const s = norm(status);
  if (s === "success") return { status: "received", paidAt: paidAt ?? null };
  if (CONFIRMING.has(s)) return { status: "confirming" };
  return { status: "failed" };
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

  async checkPayment(reference: string): Promise<PaymentOutcome> {
    const data = await subscriptionApi.verifyPayment(reference);
    return outcomeOf(data.status, data.paidAt);
  },
};
