import { describe, expect, it } from "vitest";
import { type DashboardCards, PracticeTestType, type RecentTest, type TopicConfidence } from "../../types/dashboardTypes";
import { buildPerformanceAnalysis, weakestPracticeSubject } from "../performanceAnalysisService";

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
  numberOfQuestions: 0,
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

const build = (overrides: Partial<DashboardCards> = {}, tests: RecentTest[] = [], topics: TopicConfidence[] = [], studyNext?: string) =>
  ready(buildPerformanceAnalysis(COURSES, cards(overrides), tests, topics, studyNext));

const EXAM_SCORES = { averageExamScore: 212, bestExamScore: 248, examScoreChange: -12 };

describe("buildPerformanceAnalysis", () => {
  it("has nothing to show before the first test", () => {
    expect(buildPerformanceAnalysis(COURSES, cards({ numberOfTestCompleted: 0 }), [], []).kind).toBe("none");
  });

  it("shows average, best and change from the second practice exam", () => {
    expect(build({ numberOfScoredTests: 2, ...EXAM_SCORES }).scores).toEqual({ average: 212, best: 248, change: -12 });
    expect(build({ numberOfScoredTests: 1, averageExamScore: 124, bestExamScore: 124, examScoreChange: null }).scores).toBeNull();
  });

  it("leaves the scores out when the API doesn't send them yet", () => {
    expect(build({ numberOfScoredTests: 3 }).scores).toBeNull();
  });

  it("keeps a change of zero: the score held", () => {
    expect(build({ numberOfScoredTests: 2, ...EXAM_SCORES, examScoreChange: 0 }).scores?.change).toBe(0);
  });

  it("flags a speed over the UTME's 40 seconds, judged on the figure shown", () => {
    expect(build({ averageSpeed: 44 }).pace).toMatchObject({ seconds: 44, flag: "slow" });
    expect(build({ averageSpeed: 40.4 }).pace).toMatchObject({ seconds: 40, flag: null });
    expect(build({ averageSpeed: 33 }).pace?.flag).toBeNull();
  });

  it("calls a quick speed too fast only when most answers are wrong", () => {
    expect(build({ averageSpeed: 12, accuracy: 30 }).pace?.flag).toBe("fast");
    expect(build({ averageSpeed: 12, accuracy: 80 }).pace?.flag).toBeNull();
    expect(build({ averageSpeed: 20, accuracy: 30 }).pace?.flag).toBeNull();
  });

  it("says which tests the speed comes from", () => {
    expect(build({ averageSpeedTestType: PracticeTestType.Standard }).pace?.source).toBe("exams");
    expect(build({ averageSpeedTestType: PracticeTestType.Custom }).pace?.source).toBe("custom");
    expect(build().pace?.source).toBeNull();
  });

  it("never shows a speed too quick to be real", () => {
    expect(build({ averageSpeed: 0.72 }).pace).toBeNull();
  });

  it("before the first practice exam: correct answers per subject", () => {
    const a = build({}, [
      custom("c1", "2026-11-19", { english: 30, mathematics: 30 }),
      custom("c2", "2026-11-25", { english: 80, mathematics: 60 }),
      custom("c3", "2026-11-26", { physics: 100 }),
    ]);
    expect(a.practiceBars?.map((b) => [b.label, b.percent])).toEqual([
      ["Use of English", 55],
      ["Mathematics", 45],
      ["Physics", 100],
      ["Biology", null],
    ]);
  });

  it("drops the subject bars once there is an exam, even one older than the recent tests", () => {
    const tests = [custom("c", "2026-12-02", { biology: 100 })];
    expect(build({ numberOfScoredTests: 1 }, tests).practiceBars).toBeNull();
    expect(build({}, [full("f", "2026-12-01", [66, 54, 71, 47]), ...tests]).practiceBars).toBeNull();
  });

  it("lists weak topics weakest first with counts, skipping Study next's topic and topics from 75% right", () => {
    const a = build({}, [], [
      topic("Integration", "mathematics", 0, 6),
      topic("Cell structure", "biology", 3, 6),
      topic("Projectiles", "physics", 7, 9),
      topic("Genetics", "biology", 2, 8),
      topic("Waves", "physics", 7, 10),
      topic("Titration", "chemistry", 0, 6),
    ], "Integration");
    expect(a.topics.map((t) => [t.topic, t.right, t.answered])).toEqual([
      ["Genetics", 2, 8],
      ["Cell structure", 3, 6],
      ["Waves", 7, 10],
    ]);
    expect(a.studyNextTopic).toBe(true);
  });
});

describe("weakestPracticeSubject", () => {
  it("is the subject with the smallest share right, with its test count", () => {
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
