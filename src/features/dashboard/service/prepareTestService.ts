import { AppError, DomainError } from "@/core/errors";
import { formatResetDay } from "@/features/subscription";
import { prepareTest as requestPreparedTest } from "../api/dashboardApi";
import type { PrepareTestPayload } from "../types/dashboardTypes";

const FALLBACK = "We couldn't prepare your questions. Please try again.";
const STANDARD_LIMIT_CODE = "Plan.StandardTestLimitReached";
const NO_FREE_QUESTIONS_CODE = "Subject.NoFreeQuestions";
const TOPIC_NOT_IN_PLAN_CODE = "Plan.TopicTestsNotIncluded";
const DAILY_CAP_CODE = "Test.DailyQuestionCapReached";
/** AppError code when the plan's standard-test limit stopped the test: the upgrade modal opens instead of an error. */
export const STANDARD_TEST_LIMIT_CODE = "STANDARD_TEST_LIMIT_REACHED";

/** AppError code when the plan has no topic tests: the upgrade modal opens instead of an error. */
export const TOPIC_TEST_PLAN_CODE = "TOPIC_TEST_NEEDS_PLAN";

/** AppError code when the student has used the day's questions: New Test comes back with the message in it. */
export const DAILY_LIMIT_CODE = "DAILY_QUESTION_LIMIT_REACHED";

/** Questions a student can start in a day. Set by the API (EntitlementService.DailyQuestionCap): keep the two in step. */
export const DAILY_QUESTION_LIMIT = 1800;

const MINUTE = 60_000;

/** "5 hours", "1 hour", "25 minutes": rounded up, so a test never opens later than we said. */
const timeUntil = (date: Date, now: Date): string => {
  const minutes = Math.max(1, Math.ceil((date.getTime() - now.getTime()) / MINUTE));
  const [count, unit] = minutes < 60 ? [minutes, "minute"] : [Math.ceil(minutes / 60), "hour"];
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
};

const RESETS_AT = /resets at (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ)/i;

const dailyLimitMessage = (reported: string): string => {
  const resetsAt = reported.match(RESETS_AT);
  const reset = resetsAt ? `in ${timeUntil(new Date(resetsAt[1]), new Date())}` : "at midnight";
  return `You've reached today's ${DAILY_QUESTION_LIMIT.toLocaleString("en-NG")} questions. Your limit resets ${reset}.`;
};

const reports = (error: unknown, code: string) =>
  error instanceof DomainError && Object.entries(error.details).flat(2).join(" ").includes(code);

const failureCode = (error: unknown): string => {
  if (reports(error, DAILY_CAP_CODE)) return DAILY_LIMIT_CODE;
  if (reports(error, TOPIC_NOT_IN_PLAN_CODE)) return TOPIC_TEST_PLAN_CODE;
  return reports(error, STANDARD_LIMIT_CODE) ? STANDARD_TEST_LIMIT_CODE : "PREPARE_TEST_FAILED";
};

const OFFLINE = "We couldn't reach Fasiti. Check your connection, then try again.";

/**
 * Most API errors have no machine-readable code: their English sentence arrives as either the
 * key or the value of `errors`. Known codes and sentences become our own copy; nothing else is shown.
 */
const toStudentMessage = (error: unknown): string => {
  if (!(error instanceof AppError)) return FALLBACK;

  if (!(error instanceof DomainError)) {
    // No status means no response arrived at all
    return error.context?.statusCode === undefined ? OFFLINE : FALLBACK;
  }

  const reported = Object.entries(error.details).flat(2).join(" ");

  if (/active \w+ CBT session/i.test(reported)) {
    return "You already have a test in progress. Finish or cancel it in Test History, then start a new one.";
  }

  if (reported.includes(DAILY_CAP_CODE)) return dailyLimitMessage(reported);

  // The plan's standard-test limit: the API sends this code with the reset time in its sentence
  if (reported.includes(STANDARD_LIMIT_CODE)) {
    const resetsAt = reported.match(RESETS_AT);
    return resetsAt
      ? `You've used your practice exams for now. Your next one opens ${formatResetDay(new Date(resetsAt[1]))}. You can take a custom test now.`
      : "You've used your practice exams for now. You can take a custom test now.";
  }

  // A free-plan custom test asked for a subject whose free set is empty
  if (reported.includes(NO_FREE_QUESTIONS_CODE)) {
    return "One of your subjects has no free questions yet. Remove it from the test, then try again.";
  }

  if (reported.includes(TOPIC_NOT_IN_PLAN_CODE)) return "Practice by topic comes with a paid plan.";

  if (/Topic\.(NoQuestions|NotFound)/.test(reported)) {
    return "This topic has no questions to practise right now. Try a custom test in the subject.";
  }

  if (/consists of 4 subjects/i.test(reported)) {
    return "A practice exam needs 4 subjects. Choose yours in Settings, then try again.";
  }

  return FALLBACK;
};

/** Prepares a test. Rejects only with an AppError whose message is safe to show a student. */
export const prepareTest = async (options: PrepareTestPayload): Promise<string> => {
  try {
    return await requestPreparedTest(options);
  } catch (error: unknown) {
    throw new AppError(toStudentMessage(error), failureCode(error), undefined, error);
  }
};
