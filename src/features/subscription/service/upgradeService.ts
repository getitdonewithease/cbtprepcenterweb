import type { Entitlements, LimitUsage, PlanOfferLines, SubscriptionPlan } from "../types/subscriptionTypes";
import { formatPlanName, formatResetDay } from "./entitlementsService";

/** What the student pressed when a limit stopped them. */
export type UpgradeReason = "standard" | "tutor" | "custom";

/** A free custom test asked for more than a subject's free set. */
export interface CustomTestOverage {
  /** The first subject over its free set, as the student sees it ("Use of English"). */
  subject: string;
  /** Questions in that subject's free set (0 when there are none yet). */
  freeCount: number;
  /** Questions the student asked for across the whole test; null while they are still picking. */
  totalQuestions: number | null;
}

export interface UpgradeOffer {
  plan: SubscriptionPlan;
  /** Every line the plan gives; the one that answers this moment first. */
  lines: string[];
  /** The plans page with this plan picked: payment happens there. */
  href: string;
  actionLabel: string;
}

export interface UpgradeCopy {
  heading: string;
  /** Why they were stopped, then when it lifts on its own (when it does). */
  description: string;
  /** null on the top plan: nothing to offer. */
  offer: UpgradeOffer | null;
}

const POSSESSIVE: Record<LimitUsage["window"], string> = {
  Day: "today's",
  Week: "this week's",
  Month: "this month's",
  Total: "your",
};

const ANSWER_LINE: Record<UpgradeReason, keyof PlanOfferLines> = {
  standard: "standard",
  tutor: "ai",
  custom: "custom",
};

const LINE_ORDER: Array<keyof PlanOfferLines> = ["standard", "custom", "ai"];

const countOf = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** The cheapest plan that costs more than the student's own; null on the top plan (or an unknown paid one). */
export const nextPlanUp = (plans: SubscriptionPlan[], entitlements: Entitlements): SubscriptionPlan | null => {
  const byPrice = [...plans].sort((a, b) => a.price - b.price);
  const current = byPrice.find((plan) => plan.slug.toLowerCase() === entitlements.planSlug.toLowerCase());
  if (!current && entitlements.isPaid) return null;
  const floor = current?.price ?? 0;
  return byPrice.find((plan) => plan.price > floor) ?? null;
};

const offerFor = (plan: SubscriptionPlan, reason: UpgradeReason): UpgradeOffer => {
  const answer = plan.offerLines[ANSWER_LINE[reason]];
  const rest = LINE_ORDER.map((key) => plan.offerLines[key]).filter((line): line is string => Boolean(line) && line !== answer);
  const name = formatPlanName(plan.name);
  return {
    plan,
    lines: answer ? [answer, ...rest] : rest,
    href: `/upgrade?plan=${encodeURIComponent(plan.slug)}`,
    actionLabel: `Continue with ${name} · ${plan.formattedPrice}`,
  };
};

const standardReason = (entitlements: Entitlements, usage: LimitUsage | null): string => {
  if (!usage || usage.max === null) return "You've used your standard tests for now.";
  const tests = countOf(usage.max, "standard test");
  if (!entitlements.isPaid) {
    return usage.max === 1 ? `You've taken ${POSSESSIVE[usage.window]} free standard test.` : `You've taken ${POSSESSIVE[usage.window]} ${usage.max} free standard tests.`;
  }
  return `You've taken ${POSSESSIVE[usage.window]} ${tests} on ${formatPlanName(entitlements.planName)}.`;
};

/** Everything the upgrade modal says, for the moment a limit stopped the student. */
export const describeUpgrade = ({
  reason,
  entitlements,
  plans,
  overage,
}: {
  reason: UpgradeReason;
  entitlements: Entitlements;
  plans: SubscriptionPlan[];
  overage?: CustomTestOverage | null;
}): UpgradeCopy => {
  const next = nextPlanUp(plans, entitlements);
  const offer = next ? offerFor(next, reason) : null;
  const nextName = next ? formatPlanName(next.name) : "";
  const free = entitlements.isPaid ? "" : "free ";

  if (reason === "tutor") {
    const usage = entitlements.aiMessages;
    const used =
      usage && usage.max !== null
        ? `You've used ${POSSESSIVE[usage.window]} ${usage.max} ${free}AI tutor messages.`
        : "You've used your AI tutor messages for now.";
    const resets = usage?.resetsAt ? `More open ${formatResetDay(usage.resetsAt)}. ` : "";
    return {
      heading: offer ? `Send this question now with ${nextName}` : "That's today's AI messages done",
      description: `${used} ${resets}Your question stays in the box.`,
      offer,
    };
  }

  if (reason === "custom") {
    const subject = overage?.subject ?? "this subject";
    const used =
      overage && overage.freeCount > 0
        ? `Free gives you ${countOf(overage.freeCount, "question")} in each subject.`
        : `There are no free ${subject} questions yet.`;
    return {
      heading: offer
        ? overage?.totalQuestions
          ? `Take all ${overage.totalQuestions} questions with ${nextName}`
          : `Get more ${overage ? `${subject} ` : ""}questions with ${nextName}`
        : "This test needs more questions",
      description: used,
      offer,
    };
  }

  const usage = entitlements.standardTests;
  const resets = usage?.resetsAt ? ` Your next ${free}one opens ${formatResetDay(usage.resetsAt)}.` : "";
  return {
    heading: offer ? `Sit this test now with ${nextName}` : `That's ${usage ? POSSESSIVE[usage.window] : "your"} standard tests done`,
    description: `${standardReason(entitlements, usage)}${resets}`,
    offer,
  };
};
