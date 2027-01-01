import { subjectLabel } from "@/core/utils/subjectLabel";
import { type DashboardCards, PracticeTestType, type RecentTest, type TopicConfidence } from "../types/dashboardTypes";
import { hasTakenExam, isFullTest, isWeakTopic, topicLabel } from "./dashboardSummaryService";

/**
 * "Your performance": the figures the student's own data supports, and nothing it doesn't.
 * Pure functions, tested without React or the network.
 *
 * Sources: the cards (scores, correct answers and speed), recent tests (correct answers per
 * subject until the first practice exam) and topic strength (share right per topic).
 */

/** UTME: 180 questions in 2 hours, so 40 seconds a question. */
export const EXAM_SECONDS_PER_QUESTION = 7200 / 180;

/** Faster than this per question is not reading the question; the figure is not shown. */
export const MIN_BELIEVABLE_SECONDS = 5;

/** Quicker than this and mostly wrong reads as rushing. */
export const RUSHED_SECONDS = 20;
export const RUSHED_PERCENT_RIGHT = 50;

/** A subject's practice figure needs this many tests before it is compared. */
export const MIN_PRACTICE_TESTS = 2;

/** Average, best and change say nothing new until there is a second practice exam. */
export const MIN_EXAMS_FOR_SCORES = 2;

export const TOPICS_SHOWN = 3;

export interface SubjectFigure {
  /** The course key the API uses, e.g. "mathematics". */
  course: string;
  label: string;
  value: number;
  /** Practice tests behind a practice figure. */
  tests?: number;
}

export interface PracticeBar {
  course: string;
  label: string;
  /** Average share right across the practice tests that had this subject; null if none. */
  percent: number | null;
  tests: number;
}

export interface TopicFinding {
  topic: string;
  course: string;
  subject: string;
  right: number;
  answered: number;
}

export interface Pace {
  seconds: number;
  flag: "slow" | "fast" | null;
  /** Null when the API doesn't say which tests it measured. */
  source: "exams" | "custom" | null;
}

export type PerformanceAnalysis =
  | { kind: "none" }
  | {
      kind: "ready";
      testsCompleted: number;
      examsCompleted: number;
      /** Practice exam scores out of 400, from MIN_EXAMS_FOR_SCORES exams up. */
      scores: { average: number; best: number; change: number } | null;
      /** Share right of every question, skipped ones included. */
      accuracy: number | null;
      pace: Pace | null;
      /** Only before the first practice exam: share right per subject. */
      practiceBars: PracticeBar[] | null;
      topics: TopicFinding[];
      /** Study next names a topic, so the list leaves it out. */
      studyNextTopic: boolean;
    };

const sameCourse = (a: string, b: string) => subjectLabel(a) === subjectLabel(b);

const practiceFigures = (courses: string[], tests: RecentTest[]): PracticeBar[] =>
  courses.map((course) => {
    const results = tests.flatMap((t) => t.subjects.filter((s) => sameCourse(s.name, course)));
    return {
      course,
      label: subjectLabel(course),
      percent: results.length
        ? Math.round(results.reduce((sum, s) => sum + (s.scorePercentage ?? 0), 0) / results.length)
        : null,
      tests: results.length,
    };
  });

/**
 * Before the first practice exam, the subject where practice gets the smallest share right,
 * from MIN_PRACTICE_TESTS tests a subject up. Study next falls back to it.
 */
export const weakestPracticeSubject = (courses: string[], recentTests: RecentTest[]): SubjectFigure | null => {
  if (recentTests.some(isFullTest)) return null;
  const compared = practiceFigures(courses, recentTests)
    .filter((b): b is PracticeBar & { percent: number } => b.percent !== null && b.tests >= MIN_PRACTICE_TESTS)
    .sort((a, b) => a.percent - b.percent);
  const weakest = compared[0];
  if (!weakest || weakest.percent === compared[compared.length - 1].percent) return null;
  return { course: weakest.course, label: weakest.label, value: weakest.percent, tests: weakest.tests };
};

const scoresOf = (cards: DashboardCards | null) => {
  if (!cards || (cards.numberOfScoredTests ?? 0) < MIN_EXAMS_FOR_SCORES) return null;
  const { averageExamScore: average, bestExamScore: best, examScoreChange: change } = cards;
  return average == null || best == null || change == null ? null : { average, best, change };
};

const paceOf = (cards: DashboardCards | null, accuracy: number | null): Pace | null => {
  if (!cards || cards.averageSpeed < MIN_BELIEVABLE_SECONDS) return null;
  // Judged on the figure shown, so "40 sec" is never called slow
  const seconds = Math.round(cards.averageSpeed);
  const rushed = seconds < RUSHED_SECONDS && accuracy !== null && accuracy < RUSHED_PERCENT_RIGHT;
  return {
    seconds,
    flag: seconds > EXAM_SECONDS_PER_QUESTION ? "slow" : rushed ? "fast" : null,
    source:
      cards.averageSpeedTestType == null
        ? null
        : cards.averageSpeedTestType === PracticeTestType.Custom
          ? "custom"
          : "exams",
  };
};

export const buildPerformanceAnalysis = (
  courses: string[],
  cards: DashboardCards | null,
  recentTests: RecentTest[],
  confidences: TopicConfidence[],
  /** The topic Study next already names, so it is not said twice. */
  studyNextTopicId?: string,
): PerformanceAnalysis => {
  const testsCompleted = Math.max(cards?.numberOfTestCompleted ?? 0, recentTests.length);
  if (testsCompleted === 0) return { kind: "none" };

  const accuracy = cards && cards.numberOfTestCompleted > 0 ? Math.round(cards.accuracy) : null;

  const topics = confidences
    .filter((t) => t.numberOfTopicQuestionAttempted > 0)
    .filter((t) => t.topicId !== studyNextTopicId)
    .filter((t) => courses.some((c) => sameCourse(c, t.subjectName)))
    .filter(isWeakTopic)
    .sort(
      (a, b) =>
        a.numberOfTopicQuestionCorrect / a.numberOfTopicQuestionAttempted -
        b.numberOfTopicQuestionCorrect / b.numberOfTopicQuestionAttempted,
    )
    .slice(0, TOPICS_SHOWN)
    .map((t) => ({
      topic: topicLabel(t.topicName),
      course: courses.find((c) => sameCourse(c, t.subjectName)) ?? t.subjectName,
      subject: subjectLabel(t.subjectName),
      right: t.numberOfTopicQuestionCorrect,
      answered: t.numberOfTopicQuestionAttempted,
    }));

  return {
    kind: "ready",
    testsCompleted,
    examsCompleted: Math.max(cards?.numberOfScoredTests ?? 0, recentTests.filter(isFullTest).length),
    scores: scoresOf(cards),
    accuracy,
    pace: paceOf(cards, accuracy),
    practiceBars: hasTakenExam(cards, recentTests) ? null : practiceFigures(courses, recentTests),
    topics,
    studyNextTopic: Boolean(studyNextTopicId),
  };
};
