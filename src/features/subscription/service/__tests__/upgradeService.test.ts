import { describe, expect, it } from "vitest";
import type { Entitlements, LimitUsage, SubscriptionPlan } from "../../types/subscriptionTypes";
import { describeUpgrade, nextPlanUp, plansWithMoreSolutions } from "../upgradeService";

const plan = (slug: string, price: number, lines: Partial<SubscriptionPlan["offerLines"]> = {}): SubscriptionPlan => ({
  id: `${slug}_monthly`,
  name: slug.charAt(0).toUpperCase() + slug.slice(1),
  slug,
  audience: "",
  description: "",
  price,
  interval: "monthly",
  days: 30,
  formattedPrice: `₦${price.toLocaleString("en-NG")}`,
  billingNote: price ? "for 30 days, paid once" : "always free",
  offerLines: { standard: null, ai: null, custom: null, solutions: null, ...lines },
  solutionLimit: null,
  checklist: [],
});

const PLANS = [
  plan("scholar", 12500, { standard: "Unlimited practice exams", ai: "300 AI tutor messages a day", custom: "Access to 11,000+ past questions" }),
  plan("free", 0, { standard: "1 practice exam a week", ai: "10 AI tutor messages a day" }),
  plan("standard", 5000, { standard: "Unlimited practice exams", ai: "100 AI tutor messages a day", custom: "Access to 7,000+ past questions" }),
];

const usedUp = (max: number, window: LimitUsage["window"], resetsAt: string): LimitUsage => ({
  used: max,
  max,
  window,
  resetsAt: new Date(resetsAt),
  remaining: 0,
  isUsedUp: true,
});

const student = (slug: string, overrides: Partial<Entitlements> = {}): Entitlements => ({
  planSlug: slug,
  planName: slug.charAt(0).toUpperCase() + slug.slice(1),
  isPaid: slug !== "free",
  periodEnd: null,
  standardTests: null,
  aiMessages: null,
  solutions: null,
  freeQuestionCounts: null,
  ...overrides,
});

// 23:00 UTC Sunday is Monday 00:00 in Lagos
const NEXT_MONDAY = "2026-12-27T23:00:00Z";
const TONIGHT = "2026-12-22T23:00:00Z";

describe("nextPlanUp", () => {
  it("offers the cheapest plan above the student's own", () => {
    expect(nextPlanUp(PLANS, student("free"))?.slug).toBe("standard");
    expect(nextPlanUp(PLANS, student("standard"))?.slug).toBe("scholar");
  });

  it("offers nothing on the top plan or an unknown paid one", () => {
    expect(nextPlanUp(PLANS, student("scholar"))).toBeNull();
    expect(nextPlanUp(PLANS, student("legacy_premium"))).toBeNull();
  });
});

describe("solutions", () => {
  // Example numbers only
  const withNumbers = (standard: number | null, scholar: number | null) =>
    PLANS.map((p) => {
      if (p.slug === "free") return { ...p, solutionLimit: { max: 0, window: "Total" as const } };
      const max = p.slug === "standard" ? standard : scholar;
      const solutions = max === null ? "Unlimited solutions" : `${max} solutions a day`;
      return { ...p, solutionLimit: { max, window: "Day" as const }, offerLines: { ...p.offerLines, solutions } };
    });
  const free = student("free", { solutions: { used: 0, max: 0, window: "Total", resetsAt: null, remaining: 0, isUsedUp: true } });
  const standard = student("standard", { solutions: usedUp(5, "Day", TONIGHT) });

  it("offers Free the Standard plan, with Scholar as the other choice", () => {
    const copy = describeUpgrade({ reason: "solutions", entitlements: free, plans: withNumbers(5, 9) });
    expect(copy.heading).toBe("Open this solution with Standard");
    expect(copy.description).toBe("Solutions come with Standard and Scholar.");
    expect(copy.offer?.lines[0]).toBe("5 solutions a day");
    expect(copy.offer?.href).toBe("/upgrade?plan=standard");
    expect(copy.alternative).toEqual({ href: "/upgrade?plan=scholar", label: "Scholar · ₦12,500 · 9 solutions a day" });
  });

  it("names no number before the plans have one", () => {
    const copy = describeUpgrade({ reason: "solutions", entitlements: free, plans: PLANS });
    expect(copy.offer?.lines.join()).not.toMatch(/solution/);
    expect(copy.alternative?.label).toBe("Scholar · ₦12,500");
  });

  it("offers a used-up Standard student Scholar, and says when more open", () => {
    const copy = describeUpgrade({ reason: "solutions", entitlements: standard, plans: withNumbers(5, null) });
    expect(copy.heading).toBe("Open this solution with Scholar");
    expect(copy.description).toBe("You've opened today's 5 solutions on Standard. More open Wednesday 23 Dec.");
    expect(copy.offer?.lines[0]).toBe("Unlimited solutions");
    expect(copy.alternative).toBeNull();
  });

  it("offers nothing that opens no more: Scholar at the same number, or already on Scholar", () => {
    expect(plansWithMoreSolutions(withNumbers(5, 5), standard)).toEqual([]);
    const scholar = student("scholar", { solutions: usedUp(9, "Day", TONIGHT) });
    expect(plansWithMoreSolutions(withNumbers(5, 9), scholar)).toEqual([]);
  });
});

describe("describeUpgrade", () => {
  it("a free student practising a topic: names it, the plans that have it, and no usage", () => {
    const copy = describeUpgrade({ reason: "topic", entitlements: student("free"), plans: PLANS, topic: "Algebra" });
    expect(copy.heading).toBe("Practise Algebra with Standard");
    expect(copy.description).toBe("Practice by topic comes with Standard and Scholar.");
    expect(copy.offer?.href).toBe("/upgrade?plan=standard");
    expect(copy.offer?.lines[0]).toBe("Access to 7,000+ past questions");
  });

  it("a free student's weekly full test: why, when it comes back, and Standard with that line first", () => {
    const copy = describeUpgrade({
      reason: "standard",
      entitlements: student("free", { standardTests: usedUp(1, "Week", NEXT_MONDAY) }),
      plans: PLANS,
    });
    expect(copy.heading).toBe("Sit this test now with Standard");
    expect(copy.description).toBe("You've taken this week's free practice exam. Your next free one opens Monday 28 Dec.");
    expect(copy.offer?.lines[0]).toBe("Unlimited practice exams");
    expect(copy.offer?.lines).toHaveLength(3);
    expect(copy.offer?.href).toBe("/upgrade?plan=standard");
    expect(copy.offer?.actionLabel).toBe("Continue with Standard · ₦5,000");
  });

  it("a free student's one test ever: no week and no return date", () => {
    const usage: LimitUsage = { used: 1, max: 1, window: "Total", resetsAt: null, remaining: 0, isUsedUp: true };
    const copy = describeUpgrade({ reason: "standard", entitlements: student("free", { standardTests: usage }), plans: PLANS });
    expect(copy.heading).toBe("Sit this test now with Standard");
    expect(copy.description).toBe("You've taken your free practice exam.");
  });

  it("a free student picking more than a subject's free questions", () => {
    const copy = describeUpgrade({
      reason: "custom",
      entitlements: student("free"),
      plans: PLANS,
      overage: { subject: "Physics", freeCount: 10, totalQuestions: null },
    });
    expect(copy.heading).toBe("Get more Physics questions with Standard");
    expect(copy.description).toBe("Free gives you 10 questions in each subject.");
  });

  it("a Standard student at 3 a day is offered Scholar", () => {
    const copy = describeUpgrade({
      reason: "standard",
      entitlements: student("standard", { standardTests: usedUp(3, "Day", TONIGHT) }),
      plans: PLANS,
    });
    expect(copy.heading).toBe("Sit this test now with Scholar");
    expect(copy.description).toBe("You've taken today's 3 practice exams on Standard. Your next one opens Wednesday 23 Dec.");
    expect(copy.offer?.href).toBe("/upgrade?plan=scholar");
  });

  it("Scholar at 5 a day has nothing above it", () => {
    const copy = describeUpgrade({
      reason: "standard",
      entitlements: student("scholar", { standardTests: usedUp(5, "Day", TONIGHT) }),
      plans: PLANS,
    });
    expect(copy.offer).toBeNull();
    expect(copy.heading).toBe("That's today's practice exams done");
  });

  it("the tutor leads with AI messages and keeps the question", () => {
    const copy = describeUpgrade({
      reason: "tutor",
      entitlements: student("free", { aiMessages: usedUp(10, "Day", TONIGHT) }),
      plans: PLANS,
    });
    expect(copy.heading).toBe("Send this question now with Standard");
    expect(copy.description).toBe("You've used today's 10 free AI tutor messages. More open Wednesday 23 Dec. Your question stays in the box.");
    expect(copy.offer?.lines[0]).toBe("100 AI tutor messages a day");
  });

  it("a custom test over the free set names the subject and the whole bank", () => {
    const copy = describeUpgrade({
      reason: "custom",
      entitlements: student("free"),
      plans: PLANS,
      overage: { subject: "Use of English", freeCount: 40, totalQuestions: 60 },
    });
    expect(copy.heading).toBe("Take all 60 questions with Standard");
    expect(copy.description).toBe("Free gives you 40 questions in each subject.");
    expect(copy.offer?.lines[0]).toBe("Access to 7,000+ past questions");
  });

  it("a subject with no free questions says so", () => {
    const copy = describeUpgrade({
      reason: "custom",
      entitlements: student("free"),
      plans: PLANS,
      overage: { subject: "Literature", freeCount: 0, totalQuestions: 20 },
    });
    expect(copy.description).toBe("There are no free Literature questions yet.");
  });
});
