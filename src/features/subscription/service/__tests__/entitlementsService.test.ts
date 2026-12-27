import { describe, expect, it } from "vitest";
import type { Entitlements, LimitUsage } from "../../types/subscriptionTypes";
import {
  describeFreeQuestionPool,
  describePlan,
  formatPlanName,
  formatResetDay,
  isOnlyFreeStandardTest,
} from "../entitlementsService";

const entitlements = (
  isPaid: boolean,
  standardTests: LimitUsage | null,
  freeQuestionCounts: Record<string, number> | null = null,
  aiMessages: LimitUsage | null = null,
): Entitlements => ({
  planSlug: isPaid ? "standard" : "free",
  planName: isPaid ? "Standard" : "Free",
  isPaid,
  periodEnd: null,
  standardTests,
  aiMessages,
  solutions: null,
  freeQuestionCounts,
});

const NEXT_MONDAY = "2026-12-20T23:00:00Z";

describe("formatResetDay", () => {
  it("names the day in Lagos time", () => {
    // 23:00 UTC on Sunday is Monday 00:00 in Lagos
    expect(formatResetDay(new Date(NEXT_MONDAY))).toBe("Monday 21 Dec");
  });
});

describe("describeFreeQuestionPool", () => {
  it("caps each subject at its free set on the free plan", () => {
    expect(describeFreeQuestionPool(entitlements(false, null, { physics: 40, english: 40 }))).toEqual({
      maxBySubject: { physics: 40, english: 40 },
    });
  });

  it("has no free set on a paid plan", () => {
    expect(describeFreeQuestionPool(entitlements(true, null, null))).toBeNull();
  });
});

describe("isOnlyFreeStandardTest", () => {
  const usage = (overrides: Partial<LimitUsage> = {}): LimitUsage => ({
    used: 0, max: 1, window: "Total", resetsAt: null, remaining: 1, isUsedUp: false, ...overrides,
  });

  it("is true only while the free plan's one test is still there", () => {
    expect(isOnlyFreeStandardTest(entitlements(false, usage()))).toBe(true);
    expect(isOnlyFreeStandardTest(entitlements(false, usage({ used: 1, remaining: 0, isUsedUp: true })))).toBe(false);
    expect(isOnlyFreeStandardTest(entitlements(false, usage({ window: "Week" })))).toBe(false);
    expect(isOnlyFreeStandardTest(entitlements(true, usage()))).toBe(false);
  });
});

describe("describePlan", () => {
  it("names a paid plan and the day it ends, in Lagos time", () => {
    // 23:30 UTC on 13 Jan is already 14 Jan in Lagos
    const plan = { ...entitlements(true, null), periodEnd: new Date("2027-01-13T23:30:00Z") };
    expect(describePlan(plan)).toBe("Standard · ends 14 Jan");
  });

  it("names the free plan with no end", () => {
    expect(describePlan(entitlements(false, null))).toBe("Free");
  });

  it("leaves out the end when a paid plan has none", () => {
    expect(describePlan(entitlements(true, null))).toBe("Standard");
  });
});

describe("formatPlanName", () => {
  it("drops a trailing 'plan' and uses sentence case", () => {
    expect(formatPlanName("STANDARD Plan ")).toBe("Standard");
  });
});
