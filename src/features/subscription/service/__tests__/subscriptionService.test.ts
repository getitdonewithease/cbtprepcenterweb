import { describe, expect, it } from "vitest";
import { formatPlanLimit, limitsOf } from "../subscriptionService";

describe("formatPlanLimit", () => {
  it("names the window", () => {
    expect(formatPlanLimit({ max: 1, window: "Week" })).toBe("1 a week");
    expect(formatPlanLimit({ max: 100, window: "Day" })).toBe("100 a day");
    expect(formatPlanLimit({ max: 2, window: "Month" })).toBe("2 a month");
  });

  it("shows a total as the number alone", () => {
    expect(formatPlanLimit({ max: 500, window: "Total" })).toBe("500");
  });

  it("shows no maximum as No limit", () => {
    expect(formatPlanLimit({ max: null, window: "Total" })).toBe("No limit");
  });
});

describe("limitsOf", () => {
  it("lists known limits in page order and skips unknown or malformed ones", () => {
    const limits = limitsOf({
      limits: {
        saved_questions: { max: 25, window: "Total" },
        standard_tests: { max: 1, window: "Week" },
        ai_messages: { max: null, window: "Day" },
        something_new: { max: 3, window: "Day" },
      },
    });

    expect(limits).toEqual([
      { label: "Standard practice tests", value: "1 a week" },
      { label: "AI tutor messages", value: "No limit" },
      { label: "Saved questions", value: "25" },
    ]);
  });

  it("returns nothing for the old numeric shape", () => {
    const legacy = { limits: { standard_tests: 1 } } as unknown as Parameters<typeof limitsOf>[0];
    expect(limitsOf(legacy)).toEqual([]);
  });
});
