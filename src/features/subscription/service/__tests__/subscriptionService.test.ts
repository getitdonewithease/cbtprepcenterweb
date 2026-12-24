import { describe, expect, it } from "vitest";
import { checklistOf, offerLinesOf } from "../subscriptionService";

describe("checklistOf", () => {
  it("lists the limits first, then the plan's other lines, in the same order on every plan", () => {
    const free = checklistOf({
      limits: {
        saved_questions: { max: 25, window: "Total" },
        ai_messages: { max: 10, window: "Day" },
        something_new: { max: 3, window: "Day" },
        standard_tests: { max: 1, window: "Week" },
      },
      customQuestionPool: "Free",
      features: ["Custom tests from the free practice set", "Notes on saved questions"],
    });
    expect(free).toEqual([
      "1 standard practice test a week",
      "10 AI tutor messages a day",
      "Up to 25 saved questions",
      "Custom tests from the free practice set",
      "Notes on saved questions",
    ]);
  });

  it("says the whole question bank once, though both the pool and the plan's lines give it", () => {
    const custom = "Custom tests from the whole question bank";
    expect(
      checklistOf({ limits: { standard_tests: { max: null, window: "Day" } }, customQuestionPool: "All", features: [custom] }),
    ).toEqual(["Unlimited standard practice tests", custom]);
  });

  it("skips limits in the old numeric shape", () => {
    const legacy = { limits: { standard_tests: 1 }, features: ["A line"] } as unknown as Parameters<typeof checklistOf>[0];
    expect(checklistOf(legacy)).toEqual(["A line"]);
  });
});

describe("offerLinesOf", () => {
  it("says each limit as a sentence, with the whole bank only when custom tests use it", () => {
    expect(
      offerLinesOf({
        limits: {
          standard_tests: { max: 3, window: "Day" },
          ai_messages: { max: 100, window: "Day" },
          saved_questions: { max: 500, window: "Total" },
        },
        customQuestionPool: "All",
      }),
    ).toEqual({
      standard: "3 standard practice tests a day",
      ai: "100 AI tutor messages a day",
      custom: "Custom tests from the whole question bank",
      saved: "Up to 500 saved questions",
    });
  });

  it("says a paid plan's standard tests are unlimited", () => {
    expect(offerLinesOf({ limits: { standard_tests: { max: null, window: "Day" } } }).standard).toBe("Unlimited standard practice tests");
  });

  it("says unlimited, singular and missing plainly", () => {
    expect(
      offerLinesOf({
        limits: { standard_tests: { max: 1, window: "Week" }, saved_questions: { max: null, window: "Total" } },
        customQuestionPool: "Free",
      }),
    ).toEqual({ standard: "1 standard practice test a week", ai: null, custom: null, saved: "Unlimited saved questions" });
  });
});
