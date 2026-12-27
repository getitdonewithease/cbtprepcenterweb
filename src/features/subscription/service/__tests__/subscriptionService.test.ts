import { describe, expect, it } from "vitest";
import { checklistOf, offerLinesOf } from "../subscriptionService";

describe("checklistOf", () => {
  it("lists full tests, questions, AI messages, then the plan's other lines, in the same order on every plan", () => {
    const free = checklistOf({
      limits: {
        ai_messages: { max: 10, window: "Day" },
        something_new: { max: 3, window: "Day" },
        standard_tests: { max: 3, window: "Day" },
      },
      customQuestionPool: "Free",
      features: ["10 free questions in each subject", "Daily study streak tracking"],
    });
    expect(free).toEqual([
      "3 full practice tests a day",
      "10 free questions in each subject",
      "10 AI tutor messages a day",
      "Daily study streak tracking",
    ]);
  });

  it("lists the solutions a plan opens, and says nothing on a plan that opens none or has no number yet", () => {
    const listFor = (max?: number) =>
      checklistOf({ limits: { ai_messages: { max: 10, window: "Day" }, ...(max === undefined ? {} : { solutions: { max, window: "Day" } }) }, features: [] });
    expect(listFor(5)).toEqual(["5 solutions a day", "10 AI tutor messages a day"]);
    expect(listFor(0)).toEqual(["10 AI tutor messages a day"]);
    expect(listFor()).toEqual(["10 AI tutor messages a day"]);
  });

  it("leaves out a full test that never comes back", () => {
    expect(checklistOf({ limits: { standard_tests: { max: 1, window: "Total" }, ai_messages: { max: 10, window: "Day" } }, features: ["10 free questions in each subject"] })).toEqual([
      "10 free questions in each subject",
      "10 AI tutor messages a day",
    ]);
  });

  it("says the whole question bank once, though both the pool and the plan's lines give it", () => {
    const custom = "Custom tests from the whole question bank";
    expect(
      checklistOf({ limits: { standard_tests: { max: null, window: "Day" } }, customQuestionPool: "All", features: [custom] }),
    ).toEqual(["Unlimited full practice tests", custom]);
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
        },
        customQuestionPool: "All",
      }),
    ).toEqual({
      standard: "3 full practice tests a day",
      ai: "100 AI tutor messages a day",
      custom: "Custom tests from the whole question bank",
      solutions: null,
    });
  });

  it("takes the question count from the plan's own line", () => {
    const features = ["Access to 7,000+ past questions", "Daily study streak tracking"];
    expect(offerLinesOf({ customQuestionPool: "Standard", features }).custom).toBe("Access to 7,000+ past questions");
    expect(offerLinesOf({ customQuestionPool: "Free", features: ["10 free questions in each subject", "Daily study streak tracking"] }).custom).toBe("10 free questions in each subject");
  });

  it("says a paid plan's full tests are unlimited", () => {
    expect(offerLinesOf({ limits: { standard_tests: { max: null, window: "Day" } } }).standard).toBe("Unlimited full practice tests");
  });

  it("says unlimited, singular and missing plainly", () => {
    expect(
      offerLinesOf({
        limits: { standard_tests: { max: 1, window: "Week" } },
        customQuestionPool: "Free",
      }),
    ).toEqual({ standard: "1 full practice test a week", ai: null, custom: null, solutions: null });
  });

  it("says how many solutions a plan opens, and nothing for a plan that opens none", () => {
    const lineFor = (max: number | null) => offerLinesOf({ limits: { solutions: { max, window: "Day" } } }).solutions;
    expect(lineFor(5)).toBe("5 solutions a day");
    expect(lineFor(null)).toBe("Unlimited solutions");
    expect(lineFor(0)).toBeNull();
  });
});
