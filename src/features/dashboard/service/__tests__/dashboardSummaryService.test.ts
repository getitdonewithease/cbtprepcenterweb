import { describe, expect, it } from "vitest";
import type { CalendarDayModel } from "@/features/daily-challenge";
import { PracticeTestType, type RecentTest, type TopicConfidence } from "../../types/dashboardTypes";
import {
  buildLedger,
  buildScoreSummary,
  mondayOffset,
  monthTotal,
  pickStudyFocus,
  subjectLabel,
  targetPace,
} from "../dashboardSummaryService";

const COURSES = ["english", "mathematics", "biology", "physics"];

const test = (overrides: Partial<RecentTest>): RecentTest => ({
  testId: "t1",
  dateTaken: "2026-11-20T10:00:00Z",
  practiceTestType: PracticeTestType.Custom,
  subjects: [],
  totalScorePercentage: 0,
  numberOfCorrectAnswers: 0,
  numberOfQuestionsAttempted: 0,
  numberOfQuestions: 0,
  averageSpeed: "00:00:02",
  maxScore: 0,
  ...overrides,
});

const fullTest = (id: string, date: string, marks: number[]) =>
  test({
    testId: id,
    dateTaken: date,
    practiceTestType: PracticeTestType.Standard,
    subjects: COURSES.map((name, i) => ({ name, score: marks[i], scorePercentage: marks[i] })),
  });

const topic = (topicName: string, subjectName: string, percent: number, questionsAvailable = 20): TopicConfidence => ({
  topicId: `id-${topicName}`,
  topicName,
  subjectName,
  confidenceLevelValue: percent,
  confidenceLevel: "Low",
  numberOfTopicQuestionAttempted: 100,
  numberOfTopicQuestionCorrect: percent,
  questionsAvailable,
  passagesAvailable: null,
});

const day = (dayNumber: number, statusVisual: CalendarDayModel["statusVisual"]): CalendarDayModel => ({
  dayNumber,
  dateString: `2026-11-${String(dayNumber).padStart(2, "0")}`,
  statusVisual,
  dailyChallengeId: null,
  isToday: statusVisual === "today_pending",
  isFuture: statusVisual === "future",
  isClickable: false,
});

describe("buildScoreSummary", () => {
  it("adds the four subject marks of the latest full test into a score out of 400", () => {
    const summary = buildScoreSummary(
      COURSES,
      null,
      [fullTest("old", "2026-11-18T10:00:00Z", [60, 55, 50, 59]), fullTest("new", "2026-11-22T10:00:00Z", [68, 61, 64, 55])],
      250,
    );
    expect(summary.kind).toBe("full-test");
    if (summary.kind !== "full-test") return;
    expect(summary.total).toBe(248);
    expect(summary.change).toBe(24);
    expect(summary.testId).toBe("new");
    expect(summary.subjects.map((s) => s.subject)).toEqual(["Use of English", "Mathematics", "Biology", "Physics"]);
  });

  it("never scores custom practice: without a full test there is no score and no subject marks", () => {
    const summary = buildScoreSummary(
      COURSES,
      null,
      [test({ subjects: [{ name: "mathematics", score: 4, scorePercentage: 40 }] })],
      undefined,
    );
    expect(summary.kind).toBe("none");
    expect("total" in summary).toBe(false);
    expect(summary.target).toBe(250);
    expect(summary.subjects.map((s) => s.mark)).toEqual([null, null, null, null]);
  });

  it("adds up the whole marks shown, so weighted decimals never make the total disagree", () => {
    const summary = buildScoreSummary(COURSES, null, [fullTest("w", "2026-12-01T10:00:00Z", [68.33, 61.43, 64.29, 55])], 250);
    expect(summary.kind === "full-test" && summary.total).toBe(248);
    expect(summary.subjects.map((s) => s.mark)).toEqual([68, 61, 64, 55]);
  });

  it("uses the latest full test even when custom practice came after it", () => {
    const summary = buildScoreSummary(
      COURSES,
      null,
      [
        test({ testId: "later-custom", dateTaken: "2026-11-23T10:00:00Z", subjects: [{ name: "physics", score: 9, scorePercentage: 90 }] }),
        fullTest("full", "2026-11-22T10:00:00Z", [68, 61, 64, 55]),
      ],
      300,
    );
    expect(summary.kind === "full-test" && summary.testId).toBe("full");
  });

  it("takes the latest exam and its change from the API, even when recent tests hold no exam", () => {
    const summary = buildScoreSummary(
      COURSES,
      {
        averageScore: 0, accuracy: 0, numberOfTestCompleted: 12, averageSpeed: 0, bestScorePercentage: 0,
        lastTestScore: null, improvementRate: null, rank: null, numberOfScoredTests: 2, examScoreChange: -12,
        latestExam: {
          cbtSessionId: "exam",
          dateTaken: "2026-11-01T10:00:00Z",
          score: 236,
          subjects: [{ subject: "english", mark: 60 }, { subject: "mathematics", mark: 58 }],
        },
      },
      [test({ testId: "custom" })],
      300,
    );
    expect(summary).toMatchObject({ kind: "full-test", total: 236, change: -12, testId: "exam", target: 300 });
    expect(summary.subjects.map((s) => s.mark)).toEqual([60, 58, null, null]);
  });
});

describe("targetPace", () => {
  it("rounds the per-subject share to a mark that can be scored", () => {
    expect(targetPace(250)).toBe(63);
  });
});

describe("pickStudyFocus", () => {
  it("names the weakest topic in the candidate's own subjects first", () => {
    const focus = pickStudyFocus(COURSES, [{ subjectName: "chemistry", percentage: 10 }], [
      topic("Titration", "chemistry", 10),
      topic("Genetics", "biology", 40),
      topic("Projectiles", "physics", 30),
    ]);
    expect(focus).toMatchObject({ kind: "topic", topic: "Projectiles", subject: "Physics" });
  });

  it("carries what a test on the topic needs, with its name in capitals", () => {
    const passages = { ...topic("reading comprehension", "english", 30, 24), passagesAvailable: 3 };
    expect(pickStudyFocus(["english", "physics"], [], [passages, topic("Projectiles", "physics", 40)])).toEqual({
      kind: "topic",
      topicId: "id-reading comprehension",
      topic: "Reading comprehension",
      subject: "Use of English",
      right: 30,
      answered: 100,
      questionsAvailable: 24,
      passagesAvailable: 3,
    });
  });

  it("never calls a topic weak from 75% right", () => {
    expect(pickStudyFocus(COURSES, [], [topic("Projectiles", "physics", 75), topic("Genetics", "biology", 90)])).toEqual({ kind: "none" });
    expect(pickStudyFocus(COURSES, [], [topic("Projectiles", "physics", 74)]).kind).toBe("topic");
  });

  it("passes over a weaker topic with fewer than 5 questions", () => {
    const small = topic("Genetics", "biology", 10, 4);
    expect(pickStudyFocus(COURSES, [], [small, topic("Projectiles", "physics", 60, 5)])).toMatchObject({
      kind: "topic",
      topic: "Projectiles",
      subject: "Physics",
    });
    expect(pickStudyFocus(["biology"], [{ subjectName: "biology", percentage: 40 }], [small])).toEqual({
      kind: "subject",
      subject: "Biology",
      mark: 40,
    });
  });

  it("points to a subject never practised before the weakest practised one", () => {
    const focus = pickStudyFocus(COURSES, [
      { subjectName: "english", percentage: 0 },
      { subjectName: "mathematics", percentage: 40 },
      { subjectName: "biology", percentage: 0 },
    ], []);
    expect(focus).toEqual({ kind: "unpractised", subject: "Physics" });
  });

  it("falls back to the lowest subject, then to nothing", () => {
    expect(pickStudyFocus(["mathematics"], [{ subjectName: "mathematics", percentage: 40 }], [])).toEqual({
      kind: "subject",
      subject: "Mathematics",
      mark: 40,
    });
    expect(pickStudyFocus(COURSES, [], [])).toEqual({ kind: "none" });
  });

  it("falls back to the weakest subject in practice before any full test", () => {
    expect(pickStudyFocus(COURSES, [], [], { label: "Biology", value: 8, tests: 4 })).toEqual({
      kind: "practice-subject",
      subject: "Biology",
      percent: 8,
      tests: 4,
    });
  });
});

describe("monthTotal", () => {
  it("counts done and late days against days that were open, not days before joining", () => {
    const days = [
      day(1, "unattempted"),
      day(2, "completed"),
      day(3, "late_completion"),
      day(4, "missed"),
      day(5, "unavailable"),
      day(6, "today_pending"),
      day(7, "future"),
    ];
    expect(monthTotal(days)).toEqual({ done: 2, available: 3 });
  });
});

describe("mondayOffset", () => {
  it("moves a Sunday-first offset to Monday-first", () => {
    expect(mondayOffset(0)).toBe(6); // month starts on a Sunday
    expect(mondayOffset(1)).toBe(0); // month starts on a Monday
  });
});

describe("buildLedger and subjectLabel", () => {
  it("shows full tests out of 400 and practice as a percentage, newest first", () => {
    const rows = buildLedger([
      test({ testId: "c", dateTaken: "2026-11-21T10:00:00Z", totalScorePercentage: 20, numberOfCorrectAnswers: 4, numberOfQuestionsAttempted: 12, numberOfQuestions: 20 }),
      fullTest("f", "2026-11-22T10:00:00Z", [68, 61, 64, 55]),
    ]);
    expect(rows.map((r) => [r.testId, r.score])).toEqual([["f", "248 / 400"], ["c", "20%"]]);
    expect(rows[1].detail).toBe("4 of 20 right");
    expect(subjectLabel("english")).toBe("Use of English");
  });
});
