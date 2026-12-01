import { useEffect, useMemo, useRef, useState } from "react";
import type { ReviewQuestion } from "../types/practiceTypes";
import { reviewSavesService } from "../service/reviewSavesService";

/** How long Undo stays possible before a removal reaches the server. */
export const UNSAVE_UNDO_MS = 6000;

export interface ReviewSaves {
  savedIds: ReadonlySet<string>;
  save: (questionId: string) => Promise<void>;
  /**
   * Shows the question as unsaved now and removes it after the Undo window, so Undo keeps its
   * note and date. `done` resolves false if the server refused (it then shows as saved again).
   */
  unsave: (questionId: string) => { undo: () => void; done: Promise<boolean> };
}

/**
 * Which of a test's questions are saved, and saving or unsaving one. Each question arrives
 * with isSaved from the API; this keeps only what changed on the page since.
 */
export const useReviewSaves = (sessionId: string, questions: ReviewQuestion[]): ReviewSaves => {
  const [changed, setChanged] = useState<ReadonlyMap<string, boolean>>(new Map());
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const savedIds = useMemo(
    () => new Set(questions.filter((q) => changed.get(q.id) ?? Boolean(q.isSaved)).map((q) => q.id)),
    [questions, changed],
  );

  // Leaving the page: send the removals still waiting for their Undo window
  useEffect(() => {
    const waiting = pending.current;
    return () => {
      waiting.forEach((timer, id) => {
        clearTimeout(timer);
        void reviewSavesService.unsave(id).catch(() => undefined);
      });
      waiting.clear();
    };
  }, []);

  const mark = (questionId: string, saved: boolean) => setChanged((current) => new Map(current).set(questionId, saved));

  const save = async (questionId: string) => {
    await reviewSavesService.save(sessionId, questionId);
    mark(questionId, true);
  };

  const unsave = (questionId: string) => {
    mark(questionId, false);
    let settle: (removed: boolean) => void = () => undefined;
    const done = new Promise<boolean>((resolve) => {
      settle = resolve;
    });
    const timer = setTimeout(async () => {
      pending.current.delete(questionId);
      try {
        await reviewSavesService.unsave(questionId);
        settle(true);
      } catch {
        mark(questionId, true);
        settle(false);
      }
    }, UNSAVE_UNDO_MS);
    pending.current.set(questionId, timer);

    const undo = () => {
      const waiting = pending.current.get(questionId);
      if (!waiting) return;
      clearTimeout(waiting);
      pending.current.delete(questionId);
      mark(questionId, true);
    };
    return { undo, done };
  };

  return { savedIds, save, unsave };
};
