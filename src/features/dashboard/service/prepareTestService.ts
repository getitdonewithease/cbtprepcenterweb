import { AppError, DomainError } from "@/core/errors";
import { formatResetDay } from "@/features/subscription";
import { prepareTest as requestPreparedTest } from "../api/dashboardApi";
import type { PrepareTestPayload } from "../types/dashboardTypes";

const FALLBACK = "We couldn't prepare your questions. Please try again.";
const STANDARD_LIMIT_CODE = "Plan.StandardTestLimitReached";
const NO_FREE_QUESTIONS_CODE = "Subject.NoFreeQuestions";
/** AppError code when the plan's standard-test limit stopped the test: the upgrade modal opens instead of an error. */
export const STANDARD_TEST_LIMIT_CODE = "STANDARD_TEST_LIMIT_REACHED";

const isStandardLimit = (error: unknown) =>
  error instanceof DomainError && Object.entries(error.details).flat(2).join(" ").includes(STANDARD_LIMIT_CODE);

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

  // The plan's standard-test limit: the API sends this code with the reset time in its sentence
  if (reported.includes(STANDARD_LIMIT_CODE)) {
    const resetsAt = reported.match(/resets at (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ)/i);
    return resetsAt
      ? `You've used your standard tests for now. Your next one opens ${formatResetDay(new Date(resetsAt[1]))}. You can take a custom test now.`
      : "You've used your standard tests for now. You can take a custom test now.";
  }

  // A free-plan custom test asked for a subject whose free set is empty
  if (reported.includes(NO_FREE_QUESTIONS_CODE)) {
    return "One of your subjects has no free questions yet. Remove it from the test, then try again.";
  }

  if (/consists of 4 subjects/i.test(reported)) {
    return "A standard test needs 4 subjects. Choose yours in Settings, then try again.";
  }

  return FALLBACK;
};

/** Prepares a test. Rejects only with an AppError whose message is safe to show a student. */
export const prepareTest = async (options: PrepareTestPayload): Promise<string> => {
  try {
    return await requestPreparedTest(options);
  } catch (error: unknown) {
    const code = isStandardLimit(error) ? STANDARD_TEST_LIMIT_CODE : "PREPARE_TEST_FAILED";
    throw new AppError(toStudentMessage(error), code, undefined, error);
  }
};
