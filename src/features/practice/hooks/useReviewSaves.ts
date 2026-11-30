import { useEffect, useRef, useState } from "react";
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
 * Which of a test's questions are saved, and saving or unsaving one. The results don't say
 * what is saved, so the saved list is read once; if that fails every question starts unsaved
 * and saving still works.
 */
export const useReviewSaves = (sessionId: string): ReviewSaves => {
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(new Set());
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    let live = true;
    reviewSavesService
      .loadSavedIds()
      .then((ids) => {
        if (live) setSavedIds(ids);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);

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

  const mark = (questionId: string, saved: boolean) =>
    setSavedIds((current) => {
      const next = new Set(current);
      if (saved) next.add(questionId);
      else next.delete(questionId);
      return next;
    });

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
