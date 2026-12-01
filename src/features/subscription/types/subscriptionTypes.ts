export interface RawPlanDto {
  planId: string;
  name: string;
  slug: string;
  description: string;
  audience: string;
  price: number;
  interval: string;
  features: string[];
  limits?: Record<string, number>;
}

export interface GetPlansApiResponse {
  isSuccess: boolean;
  value: {
    plans: RawPlanDto[];
  };
  message: string;
}

/** One of a plan's limits, ready to show: "AI explanations" / "250" or "No limit". */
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

/** Paystack's own status words, e.g. "success", "pending", "ongoing", "abandoned", "failed". */
export interface VerifyPaymentData {
  status: string;
  reference: string;
  paidAt?: string | null;
  amount?: number;
}

export interface VerifyPaymentApiResponse {
  isSuccess: boolean;
  value: { message: string; data: VerifyPaymentData };
  message: string;
}

export type PaymentOutcome =
  | { status: "checking" }
  | { status: "received"; paidAt: string | null }
  | { status: "confirming" }
  | { status: "failed" }
  | { status: "missing" }
  | { status: "error" };

export interface InitiatePaymentApiResponse {
  isSuccess: boolean;
  value: string;
  message: string;
}
