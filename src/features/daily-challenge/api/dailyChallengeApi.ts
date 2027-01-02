import api from "@/core/api/httpClient";
import { getErrorMessage, hasErrorStatusCode } from "@/core/errors";
import type { OpenSolutionResponse } from "@/features/practice";
import {
  DailyChallengeStreakResponse,
  DailyChallengeStreakValue,
  DailyChallengeQuestionsResponse,
  DailyChallengeQuestionsValue,
  DailyChallengeSubmissionResponse,
  DailyChallengeSubmissionValue,
  DailyChallengeCompletionResponse,
  DailyChallengeCompletionValue,
  SubmitDailyChallengePayload,
} from "../types/dailyChallengeTypes";

/**
 * Fetches the student's streak stats and completion history for a given month.
 * @param month - Month formatted as "YYYY-MM" (e.g., "2026-09")
 */
export const getStudentStreak = async (month: string): Promise<DailyChallengeStreakValue> => {
  try {
    const response = await api.get<DailyChallengeStreakResponse>(
      "/api/v1/daily-challenges/students/streak",
      {
        params: { month },
      }
    );

    if (response.data?.isSuccess && response.data.value) {
      return response.data.value;
    }

    throw new Error(response.data?.message || "Failed to fetch streak information");
  } catch (error: unknown) {
    throw new Error(getErrorMessage(error, "Failed to load streak details"));
  }
};

/**
 * Fetches daily challenge questions for a given date.
 * Creates an InProgress completion if not started yet.
 * @param date - Date formatted as "YYYY-MM-DD"
 */
export const getDailyChallengeQuestions = async (
  date: string
): Promise<DailyChallengeQuestionsValue> => {
  try {
    const response = await api.get<DailyChallengeQuestionsResponse>(
      "/api/v1/daily-challenges/questions",
      {
        params: { date },
      }
    );

    if (response.data?.isSuccess && response.data.value) {
      return response.data.value;
    }

    throw new Error(response.data?.message || "Failed to fetch daily challenge questions");
  } catch (error: unknown) {
    throw new Error(getErrorMessage(error, "Failed to retrieve daily challenge questions"));
  }
};

/**
 * Submits the student's answers for a daily challenge. Errors pass through as they are: the
 * service tells a lost connection from a refusal.
 * @param dailyChallengeId - The ID of the daily challenge
 * @param payload - The submission payload containing questionAnswers
 */
export const submitDailyChallenge = async (
  dailyChallengeId: string,
  payload: SubmitDailyChallengePayload
): Promise<DailyChallengeSubmissionValue> => {
  const response = await api.post<DailyChallengeSubmissionResponse>(
    `/api/v1/daily-challenges/${dailyChallengeId}/submit`,
    payload
  );

  if (response.data?.isSuccess && response.data.value) {
    return response.data.value;
  }

  throw new Error(response.data?.message || "Failed to submit daily challenge");
};

/** Opens a question's solution. Errors pass through: the solution service reads the plan's refusal from them. */
export const openDailyChallengeSolution = async (questionId: string): Promise<OpenSolutionResponse> => {
  const response = await api.post(`/api/v1/daily-challenges/questions/${questionId}/solution`);
  if (response.data?.isSuccess && response.data.value) {
    return response.data.value;
  }
  throw new Error(response.data?.message || "Failed to open the solution");
};

/**
 * Fetches the completed daily challenge review for a given date.
 * Triggered when a challenge is Completed or LateCompletion.
 * @param date - Date formatted as "YYYY-MM-DD"
 */
export const DAILY_REVIEW_NOT_FOUND = "DailyReviewNotFound";

export const getDailyChallengeCompletion = async (
  date: string
): Promise<DailyChallengeCompletionValue> => {
  try {
    const response = await api.get<DailyChallengeCompletionResponse>(
      "/api/v1/daily-challenges/completion",
      {
        params: { date },
      }
    );

    if (response.data?.isSuccess && response.data.value) {
      return response.data.value;
    }

    throw new Error(response.data?.message || "Failed to fetch daily challenge completion");
  } catch (error: unknown) {
    // 404: no finished challenge for that day, which is not a failure to load
    if (hasErrorStatusCode(error, 404)) {
      const notFound = new Error("No finished daily challenge for this day");
      notFound.name = DAILY_REVIEW_NOT_FOUND;
      throw notFound;
    }
    throw new Error(getErrorMessage(error, "Failed to retrieve daily challenge completion details"));
  }
};

