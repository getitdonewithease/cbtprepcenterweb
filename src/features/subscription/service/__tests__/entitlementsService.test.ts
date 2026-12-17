import { describe, expect, it } from "vitest";
import type { Entitlements, LimitUsage } from "../../types/subscriptionTypes";
import {
  describeAiAllowance,
  describeFreeQuestionPool,
  describePlan,
  describeStandardAllowance,
  formatPlanName,
  formatResetDay,
} from "../entitlementsService";

const usage = (used: number, max: number | null, window: LimitUsage["window"], resetsAt: string | null): LimitUsage => {
  const remaining = max === null ? null : Math.max(0, max - used);
  return { used, max, window, resetsAt: resetsAt ? new Date(resetsAt) : null, remaining, isUsedUp: remaining === 0 };
};

const entitlements = (
  isPaid: boolean,
  standardTests: LimitUsage | null,
  freeQuestionCounts: Record<string, number> | null = null,
  aiMessages: LimitUsage | null = null,
): Entitlements => ({
  planSlug: isPaid ? "scholar" : "free",
  planName: isPaid ? "Scholar" : "Free",
  isPaid,
  periodEnd: null,
  standardTests,
  aiMessages,
  freeQuestionCounts,
});

const NEXT_MONDAY = "2026-12-20T23:00:00Z";
const TONIGHT = "2026-12-15T23:00:00Z";

describe("formatResetDay", () => {
  it("names the day in Lagos time", () => {
    // 23:00 UTC on Sunday is Monday 00:00 in Lagos
    expect(formatResetDay(new Date(NEXT_MONDAY))).toBe("Monday 21 Dec");
  });
});

describe("describeStandardAllowance", () => {
  it("says the free weekly test is ready", () => {
    expect(describeStandardAllowance(entitlements(false, usage(0, 1, "Week", NEXT_MONDAY)))).toEqual({
      summary: "Your free standard test for this week is ready.",
      blockedMessage: null,
      showUpgrade: false,
    });
  });

  it("blocks a free student who used this week's test, says when the next opens, and offers plans", () => {
    expect(describeStandardAllowance(entitlements(false, usage(1, 1, "Week", NEXT_MONDAY)))).toEqual({
      summary: null,
      blockedMessage: "You've used this week's free standard test. Your next one opens Monday 21 Dec.",
      showUpgrade: true,
    });
  });

  it("counts down a paid daily allowance", () => {
    expect(describeStandardAllowance(entitlements(true, usage(1, 3, "Day", TONIGHT)))?.summary).toBe(
      "2 of 3 standard tests left today.",
    );
  });

  it("blocks a paid student at the daily limit without offering plans", () => {
    expect(describeStandardAllowance(entitlements(true, usage(3, 3, "Day", TONIGHT)))).toEqual({
      summary: null,
      blockedMessage: "You've used today's standard tests. More open tomorrow.",
      showUpgrade: false,
    });
  });

  it("says nothing when the plan has no limit", () => {
    expect(describeStandardAllowance(entitlements(true, usage(7, null, "Day", TONIGHT)))).toBeNull();
    expect(describeStandardAllowance(entitlements(true, null))).toBeNull();
  });
});

describe("describeFreeQuestionPool", () => {
  it("caps each subject at its free set on the free plan", () => {
    expect(describeFreeQuestionPool(entitlements(false, null, { physics: 40, english: 40 }))).toEqual({
      maxBySubject: { physics: 40, english: 40 },
      summary: "On the Free plan, custom tests use a free set of questions in each subject.",
    });
  });

  it("has no free set on a paid plan", () => {
    expect(describeFreeQuestionPool(entitlements(true, null, null))).toBeNull();
  });
});

describe("describeAiAllowance", () => {
  const withAi = (isPaid: boolean, ai: LimitUsage) => entitlements(isPaid, null, null, ai);

  it("tells a free student how many messages are left today", () => {
    expect(describeAiAllowance(withAi(false, usage(3, 10, "Day", TONIGHT)))).toEqual({
      summary: "7 of 10 free AI messages left today.",
      blockedMessage: null,
      showUpgrade: false,
    });
  });

  it("blocks a free student at the limit and offers plans", () => {
    expect(describeAiAllowance(withAi(false, usage(10, 10, "Day", TONIGHT)))).toEqual({
      summary: null,
      blockedMessage: "You've used today's free AI messages. More open tomorrow.",
      showUpgrade: true,
    });
  });

  it("says nothing to a paid student with plenty left", () => {
    expect(describeAiAllowance(withAi(true, usage(20, 100, "Day", TONIGHT)))?.summary).toBeNull();
  });

  it("warns a paid student when few are left", () => {
    expect(describeAiAllowance(withAi(true, usage(95, 100, "Day", TONIGHT)))?.summary).toBe(
      "5 of 100 AI messages left today.",
    );
  });

  it("blocks a paid student at the limit without offering plans", () => {
    expect(describeAiAllowance(withAi(true, usage(100, 100, "Day", TONIGHT)))).toEqual({
      summary: null,
      blockedMessage: "You've used today's AI messages. More open tomorrow.",
      showUpgrade: false,
    });
  });
});

describe("describePlan", () => {
  it("names a paid plan and the day it ends, in Lagos time", () => {
    // 23:30 UTC on 13 Jan is already 14 Jan in Lagos
    const plan = { ...entitlements(true, null), periodEnd: new Date("2027-01-13T23:30:00Z") };
    expect(describePlan(plan)).toBe("Scholar · ends 14 Jan");
  });

  it("names the free plan with no end", () => {
    expect(describePlan(entitlements(false, null))).toBe("Free");
  });

  it("leaves out the end when a paid plan has none", () => {
    expect(describePlan(entitlements(true, null))).toBe("Scholar");
  });
});

describe("formatPlanName", () => {
  it("drops a trailing 'plan' and uses sentence case", () => {
    expect(formatPlanName("SCHOLAR Plan ")).toBe("Scholar");
  });
});
