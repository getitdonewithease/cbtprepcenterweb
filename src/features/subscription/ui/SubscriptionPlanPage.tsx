import { useSearchParams } from "react-router-dom";
import { DAILY_QUESTION_LIMIT, useUserContext } from "@/features/dashboard";
import { secondaryButton } from "@/features/practice";
import { useSubscriptionPayment } from "../hooks/useSubscriptionPayment";
import { useSubscriptionPlans } from "../hooks/useSubscriptionPlans";
import PlanColumn from "./PlanColumn";
import PlansShell from "./PlansShell";

/**
 * The plans page (redesign picked 2026-12-01): only the plans, side by side, on a page of its
 * own. One payment buys a plan for its days and nothing renews, so the page says that and
 * never "per month". A plan's button goes straight to Paystack, which sends the candidate back
 * to the dashboard; the backend's webhook upgrades the plan.
 */
const SubscriptionPlanPage = () => {
  const { user } = useUserContext();
  const activePlanName = user?.planName || (user?.isPremium ? "Premium" : "Free");
  const { plans, isLoading, error, refetch } = useSubscriptionPlans(activePlanName);
  const { initiatingPlanId, initiatePayment } = useSubscriptionPayment();
  // From the upgrade modal: /upgrade?plan=fellowship marks the plan the student came for
  const [searchParams] = useSearchParams();
  const requested = searchParams.get("plan")?.toLowerCase();
  const canHighlight = plans.some((plan) => plan.slug.toLowerCase() === requested && plan.price > 0 && !plan.isCurrentPlan);
  const shownPlans = canHighlight ? plans.map((plan) => ({ ...plan, highlighted: plan.slug.toLowerCase() === requested })) : plans;

  let body;
  if (isLoading) {
    body = (
      <div aria-busy="true" className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        <p role="status" className="sr-only">
          Loading the plans
        </p>
        {[0, 1, 2].map((i) => (
          <span key={i} className="block h-[28rem] animate-pulse rounded-2xl bg-muted motion-reduce:animate-none" />
        ))}
      </div>
    );
  } else if (error) {
    body = (
      <div role="alert" className="mt-10 max-w-xl">
        <h2 className="text-xl font-extrabold tracking-[-0.02em]">We couldn't load the plans</h2>
        <p className="mt-2 text-muted-foreground">Check your connection and try again. Your plan hasn't changed.</p>
        <button type="button" onClick={() => void refetch()} className={secondaryButton("mt-5")}>
          Try again
        </button>
      </div>
    );
  } else {
    body = (
      <>
        <div className="mt-6 grid grid-cols-1 gap-y-8 md:grid-cols-3 md:gap-y-0">
          {shownPlans.map((plan) => (
            <PlanColumn key={plan.id} plan={plan} initiatingPlanId={initiatingPlanId} onChoose={(p) => void initiatePayment(p)} />
          ))}
        </div>
        <p className="mt-8 px-5 text-sm text-muted-foreground md:px-6">
          Fair use: up to {DAILY_QUESTION_LIMIT.toLocaleString("en-NG")} questions a day.
        </p>
      </>
    );
  }

  return <PlansShell title="Plans">{body}</PlansShell>;
};

export default SubscriptionPlanPage;
