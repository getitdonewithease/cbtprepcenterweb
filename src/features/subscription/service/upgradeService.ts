import type { Entitlements, LimitUsage, PlanOfferLines, SubscriptionPlan } from "../types/subscriptionTypes";
import { formatPlanName, formatResetDay } from "./entitlementsService";

/** What the student pressed when a limit stopped them. */
export type UpgradeReason = "standard" | "tutor" | "custom" | "solutions" | "topic";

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
  /** A second plan that also answers this moment, when there is one. */
  alternative?: { href: string; label: string } | null;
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
  solutions: "solutions",
  topic: "custom",
};

const LINE_ORDER: Array<keyof PlanOfferLines> = ["standard", "custom", "solutions", "ai"];

const countOf = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Every plan that costs more than the student's own, cheapest first; none on the top plan (or an unknown paid one). */
const plansAbove = (plans: SubscriptionPlan[], entitlements: Entitlements): SubscriptionPlan[] => {
  const byPrice = [...plans].sort((a, b) => a.price - b.price);
  const current = byPrice.find((plan) => plan.slug.toLowerCase() === entitlements.planSlug.toLowerCase());
  if (!current && entitlements.isPaid) return [];
  const floor = current?.price ?? 0;
  return byPrice.filter((plan) => plan.price > floor);
};

/** The cheapest plan above the student's own, or null. */
export const nextPlanUp = (plans: SubscriptionPlan[], entitlements: Entitlements): SubscriptionPlan | null =>
  plansAbove(plans, entitlements)[0] ?? null;

/** The plans above the student's own that open more solutions than it does, cheapest first. */
export const plansWithMoreSolutions = (plans: SubscriptionPlan[], entitlements: Entitlements): SubscriptionPlan[] => {
  const own = entitlements.solutions?.max ?? null;
  if (own === null) return [];
  return plansAbove(plans, entitlements).filter(({ solutionLimit }) => {
    const max = solutionLimit?.max ?? null;
    return max === null || max > own;
  });
};

const planHref = (plan: SubscriptionPlan) => `/upgrade?plan=${encodeURIComponent(plan.slug)}`;

const offerFor = (plan: SubscriptionPlan, reason: UpgradeReason): UpgradeOffer => {
  const answer = plan.offerLines[ANSWER_LINE[reason]];
  const rest = LINE_ORDER.map((key) => plan.offerLines[key]).filter((line): line is string => Boolean(line) && line !== answer);
  const name = formatPlanName(plan.name);
  return {
    plan,
    lines: answer ? [answer, ...rest] : rest,
    href: planHref(plan),
    actionLabel: `Continue with ${name} · ${plan.formattedPrice}`,
  };
};

const standardReason = (entitlements: Entitlements, usage: LimitUsage | null): string => {
  if (!usage || usage.max === null) return "You've used your practice exams for now.";
  const tests = countOf(usage.max, "practice exam");
  if (!entitlements.isPaid) {
    return usage.max === 1 ? `You've taken ${POSSESSIVE[usage.window]} free practice exam.` : `You've taken ${POSSESSIVE[usage.window]} ${usage.max} free practice exams.`;
  }
  return `You've taken ${POSSESSIVE[usage.window]} ${tests} on ${formatPlanName(entitlements.planName)}.`;
};

const describeSolutionsUpgrade = (entitlements: Entitlements, plans: SubscriptionPlan[]): UpgradeCopy => {
  const [next, other] = plansWithMoreSolutions(plans, entitlements);
  const usage = entitlements.solutions;
  const names = [next, other].filter(Boolean).map((plan) => formatPlanName(plan.name));
  const resets = usage?.resetsAt ? ` More open ${formatResetDay(usage.resetsAt)}.` : "";
  const used = usage?.max
    ? `You've opened ${POSSESSIVE[usage.window]} ${countOf(usage.max, "solution")} on ${formatPlanName(entitlements.planName)}.${resets}`
    : `Solutions come with ${names.join(" and ")}.`;
  return {
    heading: next ? `Open this solution with ${names[0]}` : "That's your solutions opened for now",
    description: next || usage?.max ? used : "You can see the plans on the plans page.",
    offer: next ? offerFor(next, "solutions") : null,
    alternative: other
      ? { href: planHref(other), label: [names[1], other.formattedPrice, other.offerLines.solutions].filter(Boolean).join(" · ") }
      : null,
  };
};

const describeTopicUpgrade = (entitlements: Entitlements, plans: SubscriptionPlan[], topic: string): UpgradeCopy => {
  const above = plansAbove(plans, entitlements);
  const names = above.map((plan) => formatPlanName(plan.name));
  return {
    heading: above[0] ? `Practise ${topic} with ${names[0]}` : `Practise ${topic}`,
    description: above[0] ? `Practice by topic comes with ${names.join(" and ")}.` : "You can see the plans on the plans page.",
    offer: above[0] ? offerFor(above[0], "topic") : null,
  };
};

/** Everything the upgrade modal says, for the moment a limit stopped the student. */
export const describeUpgrade = ({
  reason,
  entitlements,
  plans,
  overage,
  topic,
}: {
  reason: UpgradeReason;
  entitlements: Entitlements;
  plans: SubscriptionPlan[];
  overage?: CustomTestOverage | null;
  topic?: string;
}): UpgradeCopy => {
  if (reason === "solutions") return describeSolutionsUpgrade(entitlements, plans);
  if (reason === "topic") return describeTopicUpgrade(entitlements, plans, topic ?? "this topic");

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
    heading: offer ? `Sit this test now with ${nextName}` : `That's ${usage ? POSSESSIVE[usage.window] : "your"} practice exams done`,
    description: `${standardReason(entitlements, usage)}${resets}`,
    offer,
  };
};
