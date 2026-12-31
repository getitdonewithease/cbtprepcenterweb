import { PracticeTestType, type PrepareTestPayload, type TopicToPractise } from "../types/dashboardTypes";

/** Subjects as the student reads them: "english" → "Use of English", others capitalised. */
export const subjectLabel = (key: string): string =>
  key.toLowerCase() === "english" ? "Use of English" : key.charAt(0).toUpperCase() + key.slice(1);

/** "02:00:00" → "2 hours"; "00:45:00" → "45 minutes"; "01:30:00" → "1 hour 30 minutes". */
export const durationLabel = (duration: string): string => {
  const [hours = 0, minutes = 0] = duration.split(":").map(Number);
  const parts = [
    hours > 0 ? `${hours} ${hours === 1 ? "hour" : "hours"}` : null,
    minutes > 0 ? `${minutes} ${minutes === 1 ? "minute" : "minutes"}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : "0 minutes";
};

/** 90 → "01:30:00", as the API takes it. */
export const toDuration = (minutes: number): string =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00`;

export const totalQuestions = (payload: PrepareTestPayload): number =>
  Object.values(payload.courses).reduce((sum, count) => sum + count, 0);

/**
 * What the student set up, in one line, for the upgrade modal:
 * "Practice exam · Use of English, Biology, Chemistry, Physics · 2 hours" or
 * "Custom test · Use of English · 60 questions · 45 minutes".
 */
export const describeTestSetup = (payload: PrepareTestPayload): string => {
  const subjects = Object.keys(payload.courses).map(subjectLabel).join(", ");
  if (payload.practiceTestType === PracticeTestType.Standard) {
    return `Practice exam · ${subjects} · ${durationLabel(payload.duration)}`;
  }
  const total = totalQuestions(payload);
  return `Custom test · ${subjects} · ${total} ${total === 1 ? "question" : "questions"} · ${durationLabel(payload.duration)}`;
};

/** Fewest questions a subject can have in a test. */
export const MIN_QUESTIONS_PER_SUBJECT = 5;

/** Most questions a subject can have in a test. */
export const MAX_QUESTIONS_PER_SUBJECT = 180;
/** What a subject or topic starts with. */
export const DEFAULT_QUESTIONS = 10;

/** Most passages in one test. Set by the API (CreateSessionQuestionsCommandHandler.MaxPassages): keep the two in step. */
const MAX_PASSAGES = 4;
const MINUTES_PER_PASSAGE = 10;
const MIN_TEST_MINUTES = 5;
const MAX_TEST_MINUTES = 120;

export type TopicTestSize =
  | { unit: "questions"; min: number; max: number; initial: number }
  | { unit: "passages"; min: number; max: number; initial: number; questionsEach: number };

/** How big a test on a topic can be: questions, or whole passages for reading comprehension and cloze. */
export const topicTestSize = ({ questionsAvailable, passagesAvailable }: TopicToPractise): TopicTestSize => {
  if (passagesAvailable) {
    return {
      unit: "passages",
      min: 1,
      max: Math.min(MAX_PASSAGES, passagesAvailable),
      initial: 1,
      questionsEach: Math.round(questionsAvailable / passagesAvailable),
    };
  }
  const max = Math.min(MAX_QUESTIONS_PER_SUBJECT, questionsAvailable);
  return { unit: "questions", min: MIN_QUESTIONS_PER_SUBJECT, max, initial: Math.min(DEFAULT_QUESTIONS, max) };
};

/** A minute a question, or ten a passage, which has to be read first. */
export const suggestedTopicMinutes = (unit: TopicTestSize["unit"], count: number): number =>
  Math.min(MAX_TEST_MINUTES, Math.max(MIN_TEST_MINUTES, Math.round(count * (unit === "passages" ? MINUTES_PER_PASSAGE : 1))));

const STANDARD_TEST_SUBJECTS = 4;

/**
 * A custom test big enough that a standard test would serve the student better: all four subjects,
 * each over 30 questions (over 40 for English). Fewer subjects is focused practice, so never.
 */
export const isNearStandardTest = (questionCounts: Record<string, number | null>): boolean => {
  const subjects = Object.entries(questionCounts);
  return (
    subjects.length === STANDARD_TEST_SUBJECTS &&
    subjects.every(([subject, count]) => (count ?? 0) > (subject.toLowerCase() === "english" ? 40 : 30))
  );
};

/** The first subject asking for more than its free set, or null when the test fits the free sets. */
export const findFreeSetOverage = (
  payload: PrepareTestPayload,
  freeBySubject: Record<string, number>,
): { subject: string; freeCount: number } | null => {
  const over = Object.entries(payload.courses).find(([subject, count]) => count > (freeBySubject[subject.toLowerCase()] ?? 0));
  return over ? { subject: subjectLabel(over[0]), freeCount: freeBySubject[over[0].toLowerCase()] ?? 0 } : null;
};

/**
 * The same test cut down to the free sets: each subject keeps at most its free questions, and a
 * subject with too few free ones is left out. Null when nothing is left to take.
 */
export const capToFreeSets = (payload: PrepareTestPayload, freeBySubject: Record<string, number>): PrepareTestPayload | null => {
  const courses = Object.fromEntries(
    Object.entries(payload.courses)
      .map(([subject, count]) => [subject, Math.min(count, freeBySubject[subject.toLowerCase()] ?? 0)] as const)
      .filter(([, count]) => count >= MIN_QUESTIONS_PER_SUBJECT),
  );
  return Object.keys(courses).length ? { ...payload, courses } : null;
};
