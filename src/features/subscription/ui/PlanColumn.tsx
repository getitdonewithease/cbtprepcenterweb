import { Check, Loader2 } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { primaryButton, secondaryButton } from "@/features/practice";
import type { SubscriptionPlan } from "../types/subscriptionTypes";

/**
 * One plan as a column (picked 2026-12-01): name, who it's for, price, the button, then what
 * it gives. A later plan opens with "Everything in <previous>, plus:" and lists only what it
 * adds. Separated by rules, not boxed; the recommended plan sits on a light orange tint.
 */

interface PlanColumnProps {
  plan: SubscriptionPlan;
  /** A plan's Paystack page is opening: every buy button waits. */
  initiatingPlanId: string | null;
  onChoose: (plan: SubscriptionPlan) => void;
}

const Action = ({ plan, initiatingPlanId, onChoose }: PlanColumnProps) => {
  if (plan.isCurrentPlan) {
    return (
      <p className="flex min-h-11 items-center justify-center rounded-xl bg-muted px-4 text-sm font-semibold text-muted-foreground">You're on {plan.name}</p>
    );
  }
  if (plan.price === 0) {
    // There's no way to move down to Free: a paid plan simply ends after its days
    return <p className="flex min-h-11 items-center justify-center px-4 text-center text-sm text-muted-foreground">Your plan returns to Free when it ends</p>;
  }
  const opening = initiatingPlanId === plan.id;
  return (
    <button
      type="button"
      onClick={() => onChoose(plan)}
      disabled={Boolean(initiatingPlanId)}
      aria-busy={opening}
      className={cn(plan.highlighted ? primaryButton() : secondaryButton(), "w-full")}
    >
      {opening ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Opening Paystack…
        </>
      ) : (
        `Get ${plan.name}`
      )}
    </button>
  );
};

const PlanColumn = (props: PlanColumnProps) => {
  const { plan } = props;
  return (
    <section
      aria-labelledby={`plan-${plan.id}`}
      className={cn(
        "flex flex-col rounded-2xl px-5 py-6 md:px-6",
        // Phones: the recommended plan first, the one you're on last
        plan.highlighted ? "order-first bg-brand-orange/10 md:order-none" : "md:rounded-none md:[&:not(:first-child)]:border-l",
        plan.isCurrentPlan && !plan.highlighted && "order-last md:order-none",
      )}
    >
      <h2 id={`plan-${plan.id}`} className="flex flex-wrap items-center gap-2 text-xl font-extrabold tracking-[-0.02em]">
        {plan.name}
        {plan.highlighted && <span className="rounded-md bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground">Recommended</span>}
      </h2>
      {plan.audience && <p className="mt-1 text-pretty text-[15px] leading-6 text-muted-foreground md:min-h-[3rem]">{plan.audience}</p>}
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="text-4xl font-extrabold tracking-[-0.03em] tabular-nums">{plan.formattedPrice}</span>
        <span className="text-sm text-muted-foreground">{plan.billingNote}</span>
      </p>
      <div className="mt-5">
        <Action {...props} />
      </div>

      {plan.includedLabel && <p className="mt-6 text-sm font-semibold">{plan.includedLabel}</p>}
      <ul className={cn("border-t", plan.includedLabel ? "mt-2" : "mt-6")} aria-label={`${plan.name} gives you`}>
        {plan.limits.map((limit) => (
          <li key={limit.label} className="flex min-h-11 items-center justify-between gap-3 border-b py-2 text-sm">
            <span>{limit.label}</span>
            <span className="font-semibold tabular-nums">{limit.value}</span>
          </li>
        ))}
        {plan.features.map((feature) => (
          <li key={feature} className="flex min-h-11 items-center gap-2.5 border-b py-2 text-sm">
            <Check className="h-4 w-4 shrink-0 text-brand-text" strokeWidth={2.5} aria-hidden="true" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PlanColumn;
