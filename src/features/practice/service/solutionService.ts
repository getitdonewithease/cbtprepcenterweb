import { AppError, DomainError } from "@/core/errors";
import {
  entitlementsService,
  formatResetDay,
  plansWithMoreSolutions,
  subscriptionService,
  toLimitUsage,
  type Entitlements,
  type LimitUsage,
} from "@/features/subscription";
import { openSolution } from "../api/practiceApi";
import type { OpenSolutionResponse, ReviewQuestion } from "../types/practiceTypes";

const LIMIT_CODE = "Plan.SolutionLimitReached";
const RESETS_AT = /resets at (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ)/i;

/** AppError code when the plan's solutions are used up until they reset. */
export const SOLUTION_LIMIT_CODE = "SOLUTION_LIMIT_REACHED";

/** AppError code when the plan opens no solutions at all: upgrading is the only way to open one. */
export const NO_SOLUTIONS_CODE = "PLAN_HAS_NO_SOLUTIONS";

/** The bank writes "null" for some missing texts. */
const isWritten = (text: string | null | undefined) => {
  const value = text?.trim().toLowerCase();
  return Boolean(value) && value !== "null" && value !== "undefined";
};

export type SolutionState = "locked" | "open" | "none";

/**
 * Locked: there is a solution the student hasn't opened, so the API sent no text. An API from
 * before solutions were locked sends the text and no hasSolution, which reads as open.
 */
export const solutionStateOf = (question: Pick<ReviewQuestion, "solution" | "hasSolution">): SolutionState => {
  if (isWritten(question.solution)) return "open";
  // Opened, and the bank had nothing real to show: say so rather than lock it again
  if (question.solution) return "none";
  return question.hasSolution ? "locked" : "none";
};

export interface OpenedSolution {
  solution: string;
  /** The plan's solutions limit after this one; null when it has none. */
  usage: LimitUsage | null;
}

export const solutionService = {
  /** Once the plan's solutions are used up: what it allows now, and whether a higher plan opens more. */
  async checkUpgrade(): Promise<{ entitlements: Entitlements; canUpgrade: boolean }> {
    const [entitlements, plans] = await Promise.all([entitlementsService.getEntitlements(), subscriptionService.getSubscriptionPlans()]);
    return { entitlements, canUpgrade: plansWithMoreSolutions(plans, entitlements).length > 0 };
  },

  /**
   * Opens a solution, using one of the plan's allowance. Rejects only with an AppError whose message is safe to show.
   * `request` is for questions outside tests, which have their own endpoint.
   */
  async open(questionId: string, request: (questionId: string) => Promise<OpenSolutionResponse> = openSolution): Promise<OpenedSolution> {
    try {
      const { solution, solutions } = await request(questionId);
      return { solution, usage: toLimitUsage(solutions) };
    } catch (error: unknown) {
      const reported = error instanceof DomainError ? Object.entries(error.details).flat(2).join(" ") : "";
      if (reported.includes(LIMIT_CODE)) {
        const resetsAt = reported.match(RESETS_AT);
        if (!resetsAt) throw new AppError("This plan opens no solutions.", NO_SOLUTIONS_CODE, undefined, error);
        const message = `You've opened all your solutions for now. More open ${formatResetDay(new Date(resetsAt[1]))}.`;
        throw new AppError(message, SOLUTION_LIMIT_CODE, undefined, error);
      }
      throw new AppError("We couldn't open this solution. Check your connection, then try again.", "OPEN_SOLUTION_FAILED", undefined, error);
    }
  },
};
