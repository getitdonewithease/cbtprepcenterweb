export interface RawPlanDto {
  planId: string;
  name: string;
  slug: string;
  description: string;
  audience: string;
  price: number;
  interval: string;
  features: string[];
  limits?: Record<string, RawPlanLimitDto>;
  /** "Free" (custom tests use the free question set) or "All". */
  customQuestionPool?: string;
}

/** One plan limit from the API: at most `max` per `window`; `max: null` means no limit. */
export interface RawPlanLimitDto {
  max: number | null;
  window: "Day" | "Week" | "Month" | "Total";
}

export interface GetPlansApiResponse {
  isSuccess: boolean;
  value: {
    plans: RawPlanDto[];
  };
  message: string;
}

/** One of a plan's limits, ready to show: "Standard practice tests" / "1 a week" or "No limit". */
export interface PlanLimit {
  label: string;
  value: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  audience: string;
  description: string;
  price: number;
  interval: string;
  /** Days one payment buys (30 for a monthly plan). */
  days: number;
  formattedPrice: string;
  /** "always free", or "for 30 days, paid once". */
  billingNote: string;
  isCurrentPlan?: boolean;
  /** The plan most candidates should pick. */
  highlighted?: boolean;
  /** "Everything in Free, plus:" on every plan after the first; null on the first. */
  includedLabel: string | null;
  limits: PlanLimit[];
  /** Only what this plan adds: lines an earlier plan already lists are left out. */
  features: string[];
}

export interface UseSubscriptionPlansResult {
  plans: SubscriptionPlan[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export interface InitiatePaymentPayload {
  planId: string;
  startPeriod: string;
  endPeriod: string;
}

export interface InitiatePaymentApiResponse {
  isSuccess: boolean;
  value: string;
  message: string;
}

/** One limit from GET /students/me/entitlements: `used` of `max` in the current `window`; `max: null` = no limit. */
export interface RawLimitUsageDto {
  used: number;
  max: number | null;
  window: RawPlanLimitDto["window"];
  /** ISO time the window resets; null for "Total". */
  resetsAtUtc: string | null;
}

export interface RawEntitlementsDto {
  plan: { slug: string; name: string; periodEndUtc: string | null };
  standardTests: RawLimitUsageDto | null;
  aiMessages: RawLimitUsageDto | null;
  customQuestionPool: string;
  /** Free questions per subject (lowercase) for free-pool plans; null when custom tests use every question. */
  freeQuestionCounts: Record<string, number> | null;
}

export interface GetEntitlementsApiResponse {
  isSuccess: boolean;
  value: RawEntitlementsDto;
  message: string;
}

export interface LimitUsage {
  used: number;
  max: number | null;
  window: RawPlanLimitDto["window"];
  resetsAt: Date | null;
  /** null when there is no limit. */
  remaining: number | null;
  isUsedUp: boolean;
}

/** What the student's current plan allows, from the API. */
export interface Entitlements {
  planSlug: string;
  planName: string;
  /** True on any plan the student paid for. */
  isPaid: boolean;
  /** When a paid plan ends; null on Free. */
  periodEnd: Date | null;
  standardTests: LimitUsage | null;
  aiMessages: LimitUsage | null;
  /** Free questions per subject (lowercase keys); null when custom tests use every question. */
  freeQuestionCounts: Record<string, number> | null;
}

/** The AI tutor's line: messages left today, or why the student can't send one now. */
export interface AiMessageAllowance {
  /** "7 of 10 free AI messages left today."; null when there's no need to say (plenty left on a paid plan). */
  summary: string | null;
  /** Set when no message is left today; the message box is disabled. */
  blockedMessage: string | null;
  /** Offer the plans page (free students only). */
  showUpgrade: boolean;
}

/** On the free plan, custom tests draw from a free set of questions in each subject. */
export interface FreeQuestionPool {
  /** Most questions a custom test can take per subject (lowercase); a missing subject has none. */
  maxBySubject: Record<string, number>;
  summary: string;
}

/** The Standard tab's lines: what's left, or why the student can't start one now. */
export interface StandardTestAllowance {
  /** "Your free standard test for this week is ready." or "2 of 3 left today."; null when unlimited. */
  summary: string | null;
  /** Set when no test is left in this window; the start button is disabled. */
  blockedMessage: string | null;
  /** Offer the plans page (free students only). */
  showUpgrade: boolean;
}

export type EntitlementsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; entitlements: Entitlements };
