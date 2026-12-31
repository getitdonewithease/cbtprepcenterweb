import { describe, expect, it } from "vitest";
import { PracticeTestType, type PrepareTestPayload } from "../../types/dashboardTypes";
import { capToFreeSets, describeTestSetup, durationLabel, findFreeSetOverage, isNearStandardTest, suggestedTopicMinutes, toDuration, topicTestSize } from "../testSetupService";

const custom = (courses: Record<string, number>, duration = "00:45:00"): PrepareTestPayload => ({
  duration,
  courses,
  practiceTestType: PracticeTestType.Custom,
});

describe("describeTestSetup", () => {
  it("says a full test's subjects and time", () => {
    expect(
      describeTestSetup({
        duration: "02:00:00",
        courses: { english: 60, biology: 40, chemistry: 40, physics: 40 },
        practiceTestType: PracticeTestType.Standard,
      }),
    ).toBe("Practice exam · Use of English, Biology, Chemistry, Physics · 2 hours");
  });

  it("says a custom test's subjects, questions and time", () => {
    expect(describeTestSetup(custom({ english: 60 }))).toBe("Custom test · Use of English · 60 questions · 45 minutes");
  });
});

describe("durationLabel", () => {
  it("joins hours and minutes", () => {
    expect(durationLabel("01:30:00")).toBe("1 hour 30 minutes");
  });
});

describe("topicTestSize", () => {
  const algebra = { topicId: "1", topic: "Algebra", course: "mathematics", questionsAvailable: 32, passagesAvailable: null };
  const reading = { ...algebra, topic: "Reading comprehension", course: "english", questionsAvailable: 42, passagesAvailable: 6 };

  it("counts questions, never more than the topic has", () => {
    expect(topicTestSize(algebra)).toEqual({ unit: "questions", min: 5, max: 32, initial: 10 });
    expect(topicTestSize({ ...algebra, questionsAvailable: 7 })).toEqual({ unit: "questions", min: 5, max: 7, initial: 7 });
    expect(topicTestSize({ ...algebra, questionsAvailable: 400 }).max).toBe(180);
  });

  it("counts whole passages, four at most", () => {
    expect(topicTestSize(reading)).toEqual({ unit: "passages", min: 1, max: 4, initial: 1, questionsEach: 7 });
    expect(topicTestSize({ ...reading, questionsAvailable: 14, passagesAvailable: 2 }).max).toBe(2);
  });
});

describe("suggestedTopicMinutes", () => {
  it("gives a minute a question and ten a passage, within what a test allows", () => {
    expect(suggestedTopicMinutes("questions", 10)).toBe(10);
    expect(suggestedTopicMinutes("questions", 1)).toBe(5);
    expect(suggestedTopicMinutes("questions", 180)).toBe(120);
    expect(suggestedTopicMinutes("passages", 3)).toBe(30);
  });
});

describe("toDuration", () => {
  it("writes minutes the way the API takes them", () => {
    expect(toDuration(5)).toBe("00:05:00");
    expect(toDuration(90)).toBe("01:30:00");
  });
});

describe("isNearStandardTest", () => {
  it("is true once all four subjects are over 30, and English over 40", () => {
    expect(isNearStandardTest({ English: 41, physics: 31, biology: 31, chemistry: 31 })).toBe(true);
  });

  it.each([
    ["one subject", { physics: 50 }],
    ["three subjects", { english: 60, physics: 60, chemistry: 60 }],
    ["English at 40", { english: 40, physics: 35, biology: 35, chemistry: 35 }],
    ["another subject at 30", { english: 41, physics: 30, biology: 31, chemistry: 31 }],
    ["an empty field", { english: 41, physics: null, biology: 31, chemistry: 31 }],
  ])("is false with %s", (_case, counts) => {
    expect(isNearStandardTest(counts)).toBe(false);
  });
});

describe("free sets", () => {
  const free = { english: 40, physics: 3, biology: 40 };

  it("finds the first subject over its free set", () => {
    expect(findFreeSetOverage(custom({ biology: 20, english: 60 }), free)).toEqual({ subject: "Use of English", freeCount: 40 });
    expect(findFreeSetOverage(custom({ biology: 20 }), free)).toBeNull();
  });

  it("counts a subject missing from the free sets as having none", () => {
    expect(findFreeSetOverage(custom({ literature: 10 }), free)).toEqual({ subject: "Literature", freeCount: 0 });
  });

  it("cuts the test to the free sets and leaves out a subject with too few", () => {
    expect(capToFreeSets(custom({ english: 60, physics: 10, biology: 20 }), free)?.courses).toEqual({ english: 40, biology: 20 });
  });

  it("gives nothing when no subject has enough free questions", () => {
    expect(capToFreeSets(custom({ physics: 10, literature: 10 }), free)).toBeNull();
  });
});
