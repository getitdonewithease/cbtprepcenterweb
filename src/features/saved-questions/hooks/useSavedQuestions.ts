import { useCallback, useEffect, useRef, useState } from "react";
import { savedQuestionsService } from "../service/savedQuestionsService";
import type { SavedQuestion, SavedQuestionsState } from "../types/savedQuestionsTypes";

/** How long Undo stays possible before a removal reaches the server. */
export const UNDO_WINDOW_MS = 6000;

/**
 * The saved questions, with removal that can be undone. The API can't re-save a question
 * (saving needs the test it came from), so a removal waits out the Undo window before it is
 * sent; leaving the page sends any that are still waiting.
 */
export const useSavedQuestions = () => {
  const [state, setState] = useState<SavedQuestionsState>({ status: "loading" });
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const load = useCallback(async () => {
    setState({ status: "loading" });
    try {
      setState({ status: "ready", questions: await savedQuestionsService.load() });
    } catch {
      setState({ status: "error" });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Leaving the page: send the removals still waiting for their Undo window
  useEffect(() => {
    const waiting = pending.current;
    return () => {
      waiting.forEach((timer, id) => {
        clearTimeout(timer);
        void savedQuestionsService.remove(id).catch(() => undefined);
      });
      waiting.clear();
    };
  }, []);

  const show = (id: string) =>
    setHidden((current) => {
      const next = new Set(current);
      next.delete(id);
      return next;
    });

  /** Hides the question now and removes it after the Undo window. Resolves false if the server refused. */
  const remove = (id: string): { undo: () => void; done: Promise<boolean> } => {
    setHidden((current) => new Set(current).add(id));
    let settle: (removed: boolean) => void = () => undefined;
    const done = new Promise<boolean>((resolve) => {
      settle = resolve;
    });
    const timer = setTimeout(async () => {
      pending.current.delete(id);
      try {
        await savedQuestionsService.remove(id);
        setState((current) =>
          current.status === "ready" ? { status: "ready", questions: current.questions.filter((q) => q.id !== id) } : current,
        );
        show(id);
        settle(true);
      } catch {
        show(id);
        settle(false);
      }
    }, UNDO_WINDOW_MS);
    pending.current.set(id, timer);

    const undo = () => {
      const waiting = pending.current.get(id);
      if (!waiting) return;
      clearTimeout(waiting);
      pending.current.delete(id);
      show(id);
    };
    return { undo, done };
  };

  /** Saves (or, when empty, deletes) the note. Resolves false if it didn't save. */
  const saveNote = async (id: string, note: string): Promise<boolean> => {
    try {
      await savedQuestionsService.saveNote(id, note);
      setState((current) =>
        current.status === "ready"
          ? { status: "ready", questions: current.questions.map((q) => (q.id === id ? { ...q, note: note || undefined } : q)) }
          : current,
      );
      return true;
    } catch {
      return false;
    }
  };

  const questions: SavedQuestion[] = state.status === "ready" ? state.questions.filter((q) => !hidden.has(q.id)) : [];

  return { status: state.status, questions, reload: load, remove, saveNote };
};
