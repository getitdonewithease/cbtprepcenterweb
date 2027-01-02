import { useRef, useState } from "react";
import { AppError, getErrorMessage } from "@/core/errors";
import { useEntitlements, type Entitlements, type LimitUsage } from "@/features/subscription";
import { NO_SOLUTIONS_CODE, SOLUTION_LIMIT_CODE, solutionService, solutionStateOf, type OpenedSolution } from "../service/solutionService";
import type { ReviewQuestion } from "../types/practiceTypes";

type Attempt = { status: "opening" } | { status: "open"; solution: string } | { status: "failed"; message?: string };

export interface SolutionUpgrade {
  /** The question whose solution the plan stopped. */
  questionId: string;
  /** null only if the plan couldn't load. */
  entitlements: Entitlements | null;
  isOpen: boolean;
}

export interface Solutions {
  /** The question with its solution, once it has been opened on this page. */
  withSolution: <T extends ReviewQuestion>(question: T) => T;
  isOpening: (questionId: string) => boolean;
  /** Why the last try didn't open it, in words for the student. */
  errorOf: (questionId: string) => string | undefined;
  open: (questionId: string) => Promise<void>;
  /** Solutions the student can still open today; null when the plan has no daily number. */
  leftToday: number | null;
  /** The upgrade offer, once the plan has stopped a solution and a higher plan would open it. */
  upgrade: SolutionUpgrade | null;
  closeUpgrade: () => void;
}

/**
 * Opening the solutions of the questions on a page. Each question arrives with its solution if
 * it was opened before; this keeps what was opened here, so moving between questions keeps it.
 */
export const useSolutions = (
  questions: ReviewQuestion[],
  openSolution: (questionId: string) => Promise<OpenedSolution> = (questionId) => solutionService.open(questionId),
): Solutions => {
  const [attempts, setAttempts] = useState<ReadonlyMap<string, Attempt>>(new Map());
  const [latestUsage, setLatestUsage] = useState<LimitUsage | null>(null);
  const [upgrade, setUpgrade] = useState<SolutionUpgrade | null>(null);
  const opening = useRef(new Set<string>());

  const hasLocked = questions.some((question) => solutionStateOf(question) === "locked");
  const { state: plan, refresh } = useEntitlements(hasLocked);
  const usage = latestUsage ?? (plan.status === "success" ? plan.entitlements.solutions : null);

  const mark = (questionId: string, attempt: Attempt) => setAttempts((current) => new Map(current).set(questionId, attempt));

  /** The plan refused: offer the plan that would open it, or say when more open. */
  const handleLimit = async (questionId: string, error: AppError) => {
    const offer = (entitlements: Entitlements | null) => {
      mark(questionId, { status: "failed" });
      setUpgrade({ questionId, entitlements, isOpen: true });
    };
    const isNotInPlan = error.code === NO_SOLUTIONS_CODE;
    // Free always has a plan above it, so the offer opens without asking again
    if (isNotInPlan && plan.status === "success" && !plan.entitlements.isPaid) return offer(plan.entitlements);

    const checked = await solutionService.checkUpgrade().catch(() => null);
    // Others may have been opened elsewhere: show the plan's own count
    setLatestUsage(checked?.entitlements.solutions ?? null);
    if (isNotInPlan || checked?.canUpgrade) return offer(checked?.entitlements ?? null);
    mark(questionId, { status: "failed", message: error.message });
  };

  const open = async (questionId: string) => {
    // A second click while the first is on its way does nothing
    if (opening.current.has(questionId)) return;
    opening.current.add(questionId);
    mark(questionId, { status: "opening" });
    try {
      const opened = await openSolution(questionId);
      mark(questionId, { status: "open", solution: opened.solution });
      setLatestUsage(opened.usage);
    } catch (error: unknown) {
      if (error instanceof AppError && (error.code === NO_SOLUTIONS_CODE || error.code === SOLUTION_LIMIT_CODE)) {
        await handleLimit(questionId, error);
        return;
      }
      mark(questionId, { status: "failed", message: getErrorMessage(error, "We couldn't open this solution.") });
      // The answer may have been lost after it counted: ask for the plan's own count
      setLatestUsage(null);
      void refresh();
    } finally {
      opening.current.delete(questionId);
    }
  };

  return {
    withSolution: (question) => {
      const attempt = attempts.get(question.id);
      return attempt?.status === "open" ? { ...question, solution: attempt.solution } : question;
    },
    isOpening: (questionId) => attempts.get(questionId)?.status === "opening",
    errorOf: (questionId) => {
      const attempt = attempts.get(questionId);
      return attempt?.status === "failed" ? attempt.message : undefined;
    },
    open,
    leftToday: usage?.window === "Day" ? usage.remaining : null,
    upgrade,
    closeUpgrade: () => setUpgrade((current) => current && { ...current, isOpen: false }),
  };
};
