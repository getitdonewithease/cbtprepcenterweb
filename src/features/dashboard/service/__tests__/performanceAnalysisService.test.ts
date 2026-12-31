import { describe, expect, it } from "vitest";
import { type DashboardCards, PracticeTestType, type RecentTest, type TopicConfidence } from "../../types/dashboardTypes";
import { buildPerformanceAnalysis, neededPerHundred, weakestPracticeSubject } from "../performanceAnalysisService";

const COURSES = ["english", "mathematics", "physics", "biology"];

const cards = (overrides: Partial<DashboardCards> = {}): DashboardCards => ({
  averageScore: 0,
  accuracy: 44.83,
  numberOfTestCompleted: 5,
  averageSpeed: 33,
  bestScorePercentage: 0,
  lastTestScore: null,
  improvementRate: null,
  rank: null,
  numberOfScoredTests: 0,
  ...overrides,
});

const test = (id: string, date: string, type: PracticeTestType, marks: Record<string, number>): RecentTest => ({
  testId: id,
  dateTaken: date,
  practiceTestType: type,
  subjects: Object.entries(marks).map(([name, scorePercentage]) => ({ name, score: 0, scorePercentage })),
  totalScorePercentage: 0,
  numberOfCorrectAnswers: 0,
  numberOfQuestionsAttempted: 0,
  averageSpeed: "00:00:30",
  maxScore: 0,
});

const custom = (id: string, date: string, marks: Record<string, number>) => test(id, date, PracticeTestType.Custom, marks);
const full = (id: string, date: string, [e, m, p, b]: number[]) =>
  test(id, date, PracticeTestType.Standard, { english: e, mathematics: m, physics: p, biology: b });

const topic = (topicName: string, subjectName: string, right: number, answered: number): TopicConfidence => ({
  topicId: topicName,
  topicName,
  subjectName,
  numberOfTopicQuestionAttempted: answered,
  numberOfTopicQuestionCorrect: right,
  confidenceLevelValue: Math.round((right / answered) * 100),
  confidenceLevel: "Low",
  questionsAvailable: 20,
  passagesAvailable: null,
});

const ready = (analysis: ReturnType<typeof buildPerformanceAnalysis>) => {
  if (analysis.kind !== "ready") throw new Error("expected a ready analysis");
  return analysis;
};

describe("buildPerformanceAnalysis", () => {
  it("has nothing to say before the first test", () => {
    expect(buildPerformanceAnalysis(COURSES, 250, cards({ numberOfTestCompleted: 0 }), [], []).kind).toBe("none");
  });

  it("reads accuracy against what the target needs", () => {
    const a = ready(buildPerformanceAnalysis(COURSES, 250, cards(), [custom("c", "2026-12-01", { biology: 30 })], []));
    expect(a.accuracy).toBe(45);
    expect(a.needed).toBe(neededPerHundred(250));
    expect(a.needed).toBe(63);
  });

  it("compares speed with the UTME clock and counts what would go unanswered", () => {
    const slow = ready(buildPerformanceAnalysis(COURSES, 250, cards({ averageSpeed: 44 }), [], []));
    expect(slow.pace).toEqual({ seconds: 44, unanswered: 16 });
    const quick = ready(buildPerformanceAnalysis(COURSES, 250, cards({ averageSpeed: 33 }), [], []));
    expect(quick.pace).toEqual({ seconds: 33, unanswered: 0 });
  });

  it("never shows a speed too quick to be real", () => {
    expect(ready(buildPerformanceAnalysis(COURSES, 250, cards({ averageSpeed: 0.72 }), [], [])).pace).toBeNull();
  });

  it("before a full test: practice bars per subject, and extremes only from 2 tests a subject", () => {
    const a = ready(
      buildPerformanceAnalysis(
        COURSES,
        250,
        cards(),
        [
          custom("c1", "2026-11-19", { english: 30, mathematics: 30, physics: 30, biology: 0 }),
          custom("c2", "2026-11-25", { english: 80, mathematics: 60, physics: 80, biology: 30 }),
          custom("c3", "2026-11-26", { physics: 100 }),
        ],
        [],
      ),
    );
    expect(a.trend).toBeNull();
    expect(a.practiceBars?.map((b) => [b.label, b.percent, b.tests])).toEqual([
      ["Use of English", 55, 2],
      ["Mathematics", 45, 2],
      ["Physics", 70, 3],
      ["Biology", 15, 2],
    ]);
    expect(a.subjects).toMatchObject({ source: "practice", strongest: { label: "Physics" }, weakest: { label: "Biology", course: "biology" } });
  });

  it("names no subject when practice has not covered two subjects twice", () => {
    const a = ready(buildPerformanceAnalysis(COURSES, 250, cards(), [custom("c", "2026-12-01", { english: 80, biology: 10 })], []));
    expect(a.subjects).toBeNull();
  });

  it("with full tests: subjects from the latest full test, a trend from 2, and no practice bars", () => {
    const a = ready(
      buildPerformanceAnalysis(
        COURSES,
        250,
        cards({ numberOfTestCompleted: 9 }),
        [
          full("f2", "2026-12-01T10:00:00Z", [66, 54, 71, 47]),
          custom("c", "2026-12-02T10:00:00Z", { biology: 100 }),
          full("f1", "2026-11-25T10:00:00Z", [60, 47, 62, 45]),
        ],
        [],
      ),
    );
    expect(a.practiceBars).toBeNull();
    expect(a.trend).toEqual([
      { date: "2026-11-25T10:00:00Z", total: 214 },
      { date: "2026-12-01T10:00:00Z", total: 238 },
    ]);
    expect(a.subjects).toMatchObject({ source: "full", strongest: { label: "Physics", value: 71 }, weakest: { label: "Biology", value: 47 } });
  });

  it("draws no trend from a single full test", () => {
    const a = ready(buildPerformanceAnalysis(COURSES, 250, cards(), [full("f", "2026-12-01", [58, 47, 54, 45])], []));
    expect(a.trend).toBeNull();
  });

  it("lists weak topics weakest first with counts, skipping Study next's topic and topics from 75% right", () => {
    const a = ready(
      buildPerformanceAnalysis(COURSES, 250, cards(), [custom("c", "2026-12-01", { biology: 30 })], [
        topic("Integration", "mathematics", 0, 6),
        topic("Cell structure", "biology", 3, 6),
        topic("Projectiles", "physics", 7, 9),
        topic("Genetics", "biology", 2, 8),
        topic("Waves", "physics", 7, 10),
        topic("Titration", "chemistry", 0, 6),
      ], { topicId: "Integration", subject: "Mathematics" }),
    );
    expect(a.topics.map((t) => [t.topic, t.right, t.answered])).toEqual([
      ["Genetics", 2, 8],
      ["Cell structure", 3, 6],
      ["Waves", 7, 10],
    ]);
  });

  it("offers practice in the weakest subject unless Study next already does", () => {
    const tests = [
      custom("c1", "2026-11-19", { english: 10, physics: 20 }),
      custom("c2", "2026-11-25", { english: 10, physics: 24 }),
    ];
    const plain = ready(buildPerformanceAnalysis(COURSES, 250, cards(), tests, []));
    expect(plain.subjects).toMatchObject({ weakest: { label: "Use of English" }, showPractise: true });
    const shared = ready(buildPerformanceAnalysis(COURSES, 250, cards(), tests, [], { subject: "Use of English" }));
    expect(shared.subjects?.showPractise).toBe(false);
    expect(shared.studyNextTopic).toBe(false);
  });
});

describe("weakestPracticeSubject", () => {
  it("is the same weakest subject the analysis names, with its test count", () => {
    const tests = [
      custom("c1", "2026-11-19", { english: 30, mathematics: 30, biology: 0 }),
      custom("c2", "2026-11-25", { english: 80, mathematics: 60, biology: 30 }),
    ];
    expect(weakestPracticeSubject(COURSES, tests)).toMatchObject({ label: "Biology", value: 15, tests: 2 });
  });

  it("stays out of the way once there is a full test, or without two tests a subject", () => {
    expect(weakestPracticeSubject(COURSES, [full("f", "2026-12-01", [58, 47, 54, 45])])).toBeNull();
    expect(weakestPracticeSubject(COURSES, [custom("c", "2026-12-01", { english: 80, biology: 10 })])).toBeNull();
  });
});
