import { useEffect, useId, useRef, useState } from "react";
import { NotebookPen } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING } from "@/core/ui/styles";
import { Rich, primaryButton, quietButton } from "@/features/practice";
import { noteForDisplay } from "../service/savedQuestionsService";

/**
 * Your own note on a question, above the question because it is what you wrote to remember.
 * A plain text box (maths in $...$ like the questions), shown through the same safe renderer
 * as the question. Never a modal.
 */

const LIMIT = 1000;

interface SavedNoteProps {
  questionId: string;
  note?: string;
  /** Resolves false when the note didn't save; the text box then stays open with the draft. */
  onSave: (note: string) => Promise<boolean>;
}

const SavedNote = ({ questionId, note, onSave }: SavedNoteProps) => {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState(note ?? "");
  const fieldId = useId();
  const headingId = useId();
  const hintId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);

  // Another question: its own note, not editing
  useEffect(() => {
    setEditing(false);
    setDraft(note ?? "");
  }, [questionId, note]);

  // Closing the text box puts focus back on the button that opened it
  useEffect(() => {
    if (!editing && returnFocus.current) {
      returnFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [editing]);

  const close = () => {
    returnFocus.current = true;
    setEditing(false);
  };

  const save = async () => {
    setSaving(true);
    const saved = await onSave(draft.trim());
    setSaving(false);
    if (saved) close();
  };

  const editor = (
    <div className="mt-3">
      <label htmlFor={fieldId} className="sr-only">
        Your note
      </label>
      <textarea
        id={fieldId}
        autoFocus
        value={draft}
        maxLength={LIMIT}
        aria-describedby={hintId}
        onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => setDraft(event.target.value)}
        rows={4}
        placeholder="What will help you get this right next time?"
        className={cn(
          "w-full resize-y rounded-xl border border-input bg-background px-3 py-2.5 text-[15px] leading-6 placeholder:text-muted-foreground",
          FOCUS_RING,
        )}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <p id={hintId} className="text-xs text-muted-foreground">
          Maths works like the questions: <code className="rounded bg-muted px-1">$x^2$</code>
          <span className="ml-3 tabular-nums">
            {draft.length}/{LIMIT}
          </span>
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              setDraft(note ?? "");
              close();
            }}
            className={quietButton()}
          >
            Cancel
          </button>
          <button type="button" onClick={save} disabled={saving || draft.trim() === (note ?? "")} className={primaryButton()}>
            {saving ? "Saving…" : "Save note"}
          </button>
        </div>
      </div>
    </div>
  );

  if (!note && !editing) {
    return (
      <button ref={triggerRef} type="button" onClick={() => setEditing(true)} className={quietButton("-ml-3 mb-2")}>
        <NotebookPen className="h-4 w-4" aria-hidden="true" />
        Add a note
      </button>
    );
  }

  return (
    <section aria-labelledby={headingId} className="mb-6 rounded-xl bg-brand-orange/10 px-4 py-3">
      <div className="flex items-center justify-between gap-4">
        <h2 id={headingId} className="flex items-center gap-1.5 text-sm font-bold">
          <NotebookPen className="h-4 w-4 text-brand-text" aria-hidden="true" />
          Your note
        </h2>
        {!editing && (
          <button ref={triggerRef} type="button" onClick={() => setEditing(true)} className={quietButton("-my-2 -mr-3 text-foreground/70")}>
            Edit<span className="sr-only"> your note</span>
          </button>
        )}
      </div>
      {editing ? editor : <Rich content={noteForDisplay(note ?? "")} className="mt-1 max-w-[68ch] text-[15px] leading-7" />}
    </section>
  );
};

export default SavedNote;
