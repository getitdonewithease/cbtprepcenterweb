import { describe, expect, it } from "vitest";
import type { Entitlements, LimitUsage, SubscriptionPlan } from "../../types/subscriptionTypes";
import { describeUpgrade, nextPlanUp } from "../upgradeService";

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
  offerLines: { standard: null, ai: null, custom: null, ...lines },
  checklist: [],
});

const PLANS = [
  plan("fellowship", 12500, { standard: "Unlimited standard practice tests", ai: "300 AI tutor messages a day", custom: "Access to 11,000+ past questions" }),
  plan("free", 0, { standard: "1 standard practice test a week", ai: "10 AI tutor messages a day" }),
  plan("scholar", 5000, { standard: "Unlimited standard practice tests", ai: "100 AI tutor messages a day", custom: "Access to 7,000+ past questions" }),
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
  freeQuestionCounts: null,
  ...overrides,
});

// 23:00 UTC Sunday is Monday 00:00 in Lagos
const NEXT_MONDAY = "2026-12-27T23:00:00Z";
const TONIGHT = "2026-12-22T23:00:00Z";

describe("nextPlanUp", () => {
  it("offers the cheapest plan above the student's own", () => {
    expect(nextPlanUp(PLANS, student("free"))?.slug).toBe("scholar");
    expect(nextPlanUp(PLANS, student("scholar"))?.slug).toBe("fellowship");
  });

  it("offers nothing on the top plan or an unknown paid one", () => {
    expect(nextPlanUp(PLANS, student("fellowship"))).toBeNull();
    expect(nextPlanUp(PLANS, student("legacy_premium"))).toBeNull();
  });
});

describe("describeUpgrade", () => {
  it("a free student's weekly standard test: why, when it comes back, and Scholar with that line first", () => {
    const copy = describeUpgrade({
      reason: "standard",
      entitlements: student("free", { standardTests: usedUp(1, "Week", NEXT_MONDAY) }),
      plans: PLANS,
    });
    expect(copy.heading).toBe("Sit this test now with Scholar");
    expect(copy.description).toBe("You've taken this week's free standard test. Your next free one opens Monday 28 Dec.");
    expect(copy.offer?.lines[0]).toBe("Unlimited standard practice tests");
    expect(copy.offer?.lines).toHaveLength(3);
    expect(copy.offer?.href).toBe("/upgrade?plan=scholar");
    expect(copy.offer?.actionLabel).toBe("Continue with Scholar · ₦5,000");
  });

  it("a free student's one test ever: no week and no return date", () => {
    const usage: LimitUsage = { used: 1, max: 1, window: "Total", resetsAt: null, remaining: 0, isUsedUp: true };
    const copy = describeUpgrade({ reason: "standard", entitlements: student("free", { standardTests: usage }), plans: PLANS });
    expect(copy.heading).toBe("Sit this test now with Scholar");
    expect(copy.description).toBe("You've taken your free standard test.");
  });

  it("a free student picking more than a subject's free questions", () => {
    const copy = describeUpgrade({
      reason: "custom",
      entitlements: student("free"),
      plans: PLANS,
      overage: { subject: "Physics", freeCount: 10, totalQuestions: null },
    });
    expect(copy.heading).toBe("Get more Physics questions with Scholar");
    expect(copy.description).toBe("Free gives you 10 questions in each subject.");
  });

  it("a Scholar student at 3 a day is offered Fellowship", () => {
    const copy = describeUpgrade({
      reason: "standard",
      entitlements: student("scholar", { standardTests: usedUp(3, "Day", TONIGHT) }),
      plans: PLANS,
    });
    expect(copy.heading).toBe("Sit this test now with Fellowship");
    expect(copy.description).toBe("You've taken today's 3 standard tests on Scholar. Your next one opens Wednesday 23 Dec.");
    expect(copy.offer?.href).toBe("/upgrade?plan=fellowship");
  });

  it("Fellowship at 5 a day has nothing above it", () => {
    const copy = describeUpgrade({
      reason: "standard",
      entitlements: student("fellowship", { standardTests: usedUp(5, "Day", TONIGHT) }),
      plans: PLANS,
    });
    expect(copy.offer).toBeNull();
    expect(copy.heading).toBe("That's today's standard tests done");
  });

  it("the tutor leads with AI messages and keeps the question", () => {
    const copy = describeUpgrade({
      reason: "tutor",
      entitlements: student("free", { aiMessages: usedUp(10, "Day", TONIGHT) }),
      plans: PLANS,
    });
    expect(copy.heading).toBe("Send this question now with Scholar");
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
    expect(copy.heading).toBe("Take all 60 questions with Scholar");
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
