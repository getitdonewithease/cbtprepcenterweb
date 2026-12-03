import { subjectLabel } from "@/core/utils/subjectLabel";
import type { DashboardCards, RecentTest, TopicConfidence } from "../types/dashboardTypes";
import { fullTestTotal, isFullTest } from "./dashboardSummaryService";

/**
 * "What your tests show": the rules that turn the candidate's own data into plain findings.
 * Pure functions, tested without React or the network.
 *
 * Sources: the cards (accuracy and speed across every test), recent tests (full tests for
 * the score trend and subject marks; custom practice per subject until a full test exists)
 * and topic strength (share right per topic). Nothing is shown that the data cannot support.
 */

/** UTME: 180 questions in 2 hours, so 40 seconds a question. */
export const EXAM_QUESTIONS = 180;
export const EXAM_SECONDS = 7200;
export const EXAM_SECONDS_PER_QUESTION = EXAM_SECONDS / EXAM_QUESTIONS;

/** Faster than this per question is not reading the question; the figure is not shown. */
export const MIN_BELIEVABLE_SECONDS = 5;

/** A subject's practice figure needs this many tests before it is compared. */
export const MIN_PRACTICE_TESTS = 2;

/** Full tests needed before the score trend is drawn. */
export const MIN_TREND_TESTS = 2;

export const TOPICS_SHOWN = 3;

/** Right answers per 100 the target needs, if every question counted the same. */
export const neededPerHundred = (target: number) => Math.round(target / 4);

export interface SubjectFigure {
  /** The course key the API uses, e.g. "mathematics". */
  course: string;
  label: string;
  value: number;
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

export interface TrendPoint {
  date: string;
  total: number;
}

export type PerformanceAnalysis =
  | { kind: "none" }
  | {
      kind: "ready";
      testsCompleted: number;
      target: number;
      needed: number;
      accuracy: number | null;
      pace: { seconds: number; unanswered: number } | null;
      /** Oldest first, from MIN_TREND_TESTS full tests up. */
      trend: TrendPoint[] | null;
      subjects: {
        strongest: SubjectFigure;
        weakest: SubjectFigure;
        /** Latest full test (marks out of 100) or custom practice (share right). */
        source: "full" | "practice";
      } | null;
      /** Only before the first full test: what practice shows per subject. */
      practiceBars: PracticeBar[] | null;
      topics: TopicFinding[];
    };

const byOldest = (a: RecentTest, b: RecentTest) => a.dateTaken.localeCompare(b.dateTaken);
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

const extremes = (rows: SubjectFigure[]) => {
  if (rows.length < 2) return null;
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const strongest = sorted[0];
  const weakest = sorted[sorted.length - 1];
  return strongest.value === weakest.value ? null : { strongest, weakest };
};

export const buildPerformanceAnalysis = (
  courses: string[],
  targetScore: number | null | undefined,
  cards: DashboardCards | null,
  recentTests: RecentTest[],
  confidences: TopicConfidence[],
  /** The topic Study next already names, so it is not said twice. */
  focusTopic?: string,
): PerformanceAnalysis => {
  const testsCompleted = Math.max(cards?.numberOfTestCompleted ?? 0, recentTests.length);
  if (testsCompleted === 0) return { kind: "none" };

  const target = targetScore && targetScore > 0 ? targetScore : 250;
  const needed = neededPerHundred(target);

  const fullTests = recentTests.filter(isFullTest).sort(byOldest);
  const latestFull = fullTests[fullTests.length - 1];

  const seconds = cards?.averageSpeed ?? 0;
  const pace =
    seconds >= MIN_BELIEVABLE_SECONDS
      ? {
          seconds: Math.round(seconds),
          unanswered:
            seconds > EXAM_SECONDS_PER_QUESTION ? Math.round(EXAM_QUESTIONS - EXAM_SECONDS / seconds) : 0,
        }
      : null;

  let subjects: Extract<PerformanceAnalysis, { kind: "ready" }>["subjects"] = null;
  let practiceBars: PracticeBar[] | null = null;

  if (latestFull) {
    const marks = courses.flatMap((course) => {
      const result = latestFull.subjects.find((s) => sameCourse(s.name, course));
      return result ? [{ course, label: subjectLabel(course), value: Math.round(result.scorePercentage ?? 0) }] : [];
    });
    const pair = extremes(marks);
    subjects = pair && { ...pair, source: "full" };
  } else {
    practiceBars = practiceFigures(courses, recentTests);
    const pair = extremes(
      practiceBars
        .filter((b): b is PracticeBar & { percent: number } => b.percent !== null && b.tests >= MIN_PRACTICE_TESTS)
        .map(({ course, label, percent }) => ({ course, label, value: percent })),
    );
    subjects = pair && { ...pair, source: "practice" };
  }

  const topics = confidences
    .filter((t) => t.numberOfTopicQuestionAttempted > 0)
    .filter((t) => !focusTopic || t.topicName !== focusTopic)
    .filter((t) => courses.some((c) => sameCourse(c, t.subjectName)))
    .filter((t) => (t.numberOfTopicQuestionCorrect / t.numberOfTopicQuestionAttempted) * 100 < needed)
    .sort(
      (a, b) =>
        a.numberOfTopicQuestionCorrect / a.numberOfTopicQuestionAttempted -
        b.numberOfTopicQuestionCorrect / b.numberOfTopicQuestionAttempted,
    )
    .slice(0, TOPICS_SHOWN)
    .map((t) => ({
      // Some topics are stored in lower case
      topic: t.topicName.charAt(0).toUpperCase() + t.topicName.slice(1),
      course: courses.find((c) => sameCourse(c, t.subjectName)) ?? t.subjectName,
      subject: subjectLabel(t.subjectName),
      right: t.numberOfTopicQuestionCorrect,
      answered: t.numberOfTopicQuestionAttempted,
    }));

  return {
    kind: "ready",
    testsCompleted,
    target,
    needed,
    accuracy: cards && cards.numberOfTestCompleted > 0 ? Math.round(cards.accuracy) : null,
    pace,
    trend:
      fullTests.length >= MIN_TREND_TESTS
        ? fullTests.map((t) => ({ date: t.dateTaken, total: fullTestTotal(t) }))
        : null,
    subjects,
    practiceBars,
    topics,
  };
};
