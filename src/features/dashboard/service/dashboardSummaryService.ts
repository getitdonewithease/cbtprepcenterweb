import type { CalendarDayModel } from "@/features/daily-challenge";
import { subjectLabel } from "@/core/utils/subjectLabel";
import {
  type DashboardCards,
  type LatestExam,
  PracticeTestType,
  type RecentTest,
  type SubjectPerformance,
  type TopicConfidence,
} from "../types/dashboardTypes";

/**
 * Business rules for the dashboard: where the score out of 400 comes from, what to study
 * next, how the daily-challenge month is counted, and how recent tests are described.
 * Pure functions, so the rules are testable without React or the network.
 */

export const DEFAULT_TARGET = 250;
export const UTME_MAX = 400;

/** The student's own target out of 400, or the default until they set one. */
export const targetOrDefault = (targetScore: number | null | undefined) =>
  targetScore && targetScore > 0 ? targetScore : DEFAULT_TARGET;

// Shared with the test history
export { subjectLabel };

const sameSubject = (a: string, b: string) => subjectLabel(a) === subjectLabel(b);

/** A test that sits all four subjects, like the real UTME, and so has a score out of 400. */
export const isFullTest = (test: RecentTest) =>
  test.practiceTestType === PracticeTestType.Standard || test.practiceTestType === PracticeTestType.Mock;

const byNewest = (a: RecentTest, b: RecentTest) => b.dateTaken.localeCompare(a.dateTaken);

/**
 * Score out of 400: the four whole subject marks (each out of 100) added up, as JAMB does.
 * Weighted marks have decimals, so each is rounded first and the total matches the marks shown.
 */
export const fullTestTotal = (test: RecentTest) =>
  test.subjects.reduce((sum, s) => sum + Math.round(s.scorePercentage ?? 0), 0);

// ── Score ────────────────────────────────────────────────────────────────────

export interface SubjectMark {
  subject: string;
  /** Out of 100; null when the candidate has no result in this subject yet. */
  mark: number | null;
}

export type ScoreSummary =
  | {
      /** The latest full UTME practice: a real score out of 400. */
      kind: "full-test";
      total: number;
      change: number | null;
      takenOn: string;
      testId: string;
      subjects: SubjectMark[];
      target: number;
    }
  | {
      /**
       * No full test yet, so no score: performance is judged on standard and mock tests only.
       * Custom practice still counts toward topic strength, accuracy and speed elsewhere.
       */
      kind: "none";
      subjects: SubjectMark[];
      target: number;
    };

/** The API's latest exam; from recent tests only when the API sent none (an older API, or the request failed). */
const latestExamOf = (cards: DashboardCards | null, recentTests: RecentTest[]): { exam: LatestExam; change: number | null } | null => {
  if (cards?.latestExam) return { exam: cards.latestExam, change: cards.examScoreChange ?? null };

  const [latest, previous] = recentTests.filter(isFullTest).sort(byNewest);
  if (!latest) return null;
  return {
    exam: {
      cbtSessionId: latest.testId,
      dateTaken: latest.dateTaken,
      score: fullTestTotal(latest),
      subjects: latest.subjects.map((s) => ({ subject: s.name, mark: Math.round(s.scorePercentage ?? 0) })),
    },
    change: previous ? fullTestTotal(latest) - fullTestTotal(previous) : null,
  };
};

/** Whether the student has ever finished a practice exam, not only among their recent tests. */
export const hasTakenExam = (cards: DashboardCards | null, recentTests: RecentTest[]) =>
  (cards?.numberOfScoredTests ?? 0) > 0 || recentTests.some(isFullTest);

export const buildScoreSummary = (
  courses: string[],
  cards: DashboardCards | null,
  recentTests: RecentTest[],
  targetScore: number | null | undefined,
): ScoreSummary => {
  const target = targetOrDefault(targetScore);
  const latest = latestExamOf(cards, recentTests);

  if (latest) {
    return {
      kind: "full-test",
      total: latest.exam.score,
      change: latest.change,
      takenOn: latest.exam.dateTaken,
      testId: latest.exam.cbtSessionId,
      subjects: courses.map((course) => {
        const result = latest.exam.subjects.find((s) => sameSubject(s.subject, course));
        return { subject: subjectLabel(course), mark: result ? result.mark : null };
      }),
      target,
    };
  }

  return {
    kind: "none",
    subjects: courses.map((course) => ({ subject: subjectLabel(course), mark: null })),
    target,
  };
};

/** The target spread evenly over four subjects, rounded to a mark that can be scored. */
export const targetPace = (target: number) => Math.round(target / 4);

// ── Study next ───────────────────────────────────────────────────────────────

/** From this share right the API calls a topic "High", so it is never called weak. */
export const STRONG_TOPIC_PERCENT = 75;

/** Fewest questions a topic needs before it is worth a test of its own. */
export const MIN_TOPIC_QUESTIONS = 5;

export const isWeakTopic = (topic: TopicConfidence) => topic.confidenceLevelValue < STRONG_TOPIC_PERCENT;

/** Topics are stored in lower case: "algebra" → "Algebra". */
export const topicLabel = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

export type StudyFocus =
  | {
      kind: "topic";
      topicId: string;
      topic: string;
      subject: string;
      right: number;
      answered: number;
      questionsAvailable: number;
      passagesAvailable: number | null;
    }
  | { kind: "unpractised"; subject: string }
  | { kind: "subject"; subject: string; mark: number }
  /** No topic and no full test yet: the weakest subject in custom practice. */
  | { kind: "practice-subject"; subject: string; percent: number; tests: number }
  | { kind: "none" };

export const pickStudyFocus = (
  courses: string[],
  aggregate: SubjectPerformance[],
  confidences: TopicConfidence[],
  /** From performanceAnalysisService.weakestPracticeSubject, so Study next and the analysis agree. */
  weakestInPractice: { label: string; value: number; tests?: number } | null = null,
): StudyFocus => {
  const inCourses = (subject: string) => courses.some((c) => sameSubject(c, subject));

  const weakestTopic = confidences
    .filter((t) => inCourses(t.subjectName) && isWeakTopic(t) && t.questionsAvailable >= MIN_TOPIC_QUESTIONS)
    .sort((a, b) => a.confidenceLevelValue - b.confidenceLevelValue)[0];
  if (weakestTopic) {
    return {
      kind: "topic",
      topicId: weakestTopic.topicId,
      topic: topicLabel(weakestTopic.topicName),
      subject: subjectLabel(weakestTopic.subjectName),
      right: weakestTopic.numberOfTopicQuestionCorrect,
      answered: weakestTopic.numberOfTopicQuestionAttempted,
      questionsAvailable: weakestTopic.questionsAvailable,
      passagesAvailable: weakestTopic.passagesAvailable,
    };
  }

  const unpractised = courses.find((c) => !aggregate.some((a) => sameSubject(a.subjectName, c)));
  if (unpractised && aggregate.length > 0) {
    return { kind: "unpractised", subject: subjectLabel(unpractised) };
  }

  const lowest = aggregate.filter((a) => inCourses(a.subjectName)).sort((a, b) => a.percentage - b.percentage)[0];
  if (lowest) {
    return { kind: "subject", subject: subjectLabel(lowest.subjectName), mark: Math.round(lowest.percentage) };
  }

  if (weakestInPractice) {
    return {
      kind: "practice-subject",
      subject: weakestInPractice.label,
      percent: weakestInPractice.value,
      tests: weakestInPractice.tests ?? 0,
    };
  }

  return { kind: "none" };
};

// ── Daily challenge month ────────────────────────────────────────────────────

const counted = (d: CalendarDayModel) => d.statusVisual === "completed" || d.statusVisual === "late_completion";

/**
 * Days done out of days the challenge was open to this candidate before today. Days before
 * they joined, days with no challenge, today and the future are not counted against them.
 */
export const monthTotal = (days: CalendarDayModel[]) => ({
  done: days.filter(counted).length,
  available: days.filter((d) => counted(d) || d.statusVisual === "missed").length,
});

/** The calendar API counts from Sunday; the dashboard starts weeks on Monday. */
export const mondayOffset = (sundayOffset: number) => (sundayOffset + 6) % 7;

// ── Recent tests ─────────────────────────────────────────────────────────────

export interface LedgerRow {
  testId: string;
  takenOn: string;
  kind: string;
  subjects: string;
  /** "248 / 400" for a full test, otherwise the share of its questions right. */
  score: string;
  detail: string;
  isFullTest: boolean;
}

const KIND_LABEL: Record<PracticeTestType, string> = {
  [PracticeTestType.Custom]: "Custom test",
  [PracticeTestType.Standard]: "Practice exam",
  [PracticeTestType.Mock]: "Mock",
};

export const buildLedger = (recentTests: RecentTest[], limit = 5): LedgerRow[] =>
  [...recentTests]
    .sort(byNewest)
    .slice(0, limit)
    .map((test) => {
      const full = isFullTest(test);
      return {
        testId: test.testId,
        takenOn: test.dateTaken,
        kind: KIND_LABEL[test.practiceTestType] ?? "Test",
        subjects: test.subjects.map((s) => subjectLabel(s.name)).join(", "),
        score: full ? `${fullTestTotal(test)} / ${UTME_MAX}` : `${Math.round(test.totalScorePercentage || 0)}%`,
        detail: `${test.numberOfCorrectAnswers} of ${test.numberOfQuestions} right`,
        isFullTest: full,
      };
    });
