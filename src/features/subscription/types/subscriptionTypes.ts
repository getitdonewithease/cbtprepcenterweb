export interface RawPlanDto {
  planId: string;
  name: string;
  slug: string;
  description: string;
  audience: string;
  price: number;
  interval: string;
  /** What the plan gives beyond its limits; never repeats one. */
  features: string[];
  limits?: Record<string, RawPlanLimitDto>;
  /** Which questions custom tests use: "Free" (the free set), "Standard" or "All". */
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

/** "3 full practice tests a day", "Access to 7,000+ past questions", … */
export interface PlanOfferLines {
  standard: string | null;
  ai: string | null;
  custom: string | null;
  /** null until the plan has a number, and on Free, which opens none. */
  solutions: string | null;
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
  /** What this plan gives, one line per limit, for the upgrade modal; null where the plan says nothing. */
  offerLines: PlanOfferLines;
  /** Question solutions the plan opens; null when it has no limit on them. */
  solutionLimit: RawPlanLimitDto | null;
  /** Everything this plan gives, for the plans page. */
  checklist: string[];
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
  /** Absent before the API locks solutions. */
  solutions?: RawLimitUsageDto | null;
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
  /** Question solutions opened; null when the plan has no limit on them. */
  solutions: LimitUsage | null;
  /** Free questions per subject (lowercase keys); null when custom tests use every question. */
  freeQuestionCounts: Record<string, number> | null;
}

/** On the free plan, custom tests draw from a free set of questions in each subject. */
export interface FreeQuestionPool {
  /** Most questions a custom test can take per subject (lowercase); a missing subject has none. */
  maxBySubject: Record<string, number>;
}

export type EntitlementsState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; entitlements: Entitlements };
