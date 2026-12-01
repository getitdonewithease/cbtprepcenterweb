import { NotebookPen } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING } from "@/core/ui/styles";
import { OutcomeMark, Rich, letterOf, outcomeOf, subjectName } from "@/features/practice";
import { examLabel, formatSavedOn, noteForDisplay } from "../service/savedQuestionsService";
import type { SavedQuestion } from "../types/savedQuestionsTypes";

/**
 * The saved questions as one list, newest first. Each row is one target that opens the
 * question: subject, exam and date, the instruction, the question, the outcome in words (never
 * colour alone) and the first line of your note.
 */

interface SavedListProps {
  questions: SavedQuestion[];
  selectedId: string | null;
  onOpen: (id: string) => void;
}

const Outcome = ({ question }: { question: SavedQuestion }) => {
  const outcome = outcomeOf(question);
  const answer = letterOf(question, question.correctAnswer);
  return (
    <span
      className={cn(
        "flex items-center gap-1.5 text-sm font-semibold",
        outcome === "right" ? "text-emerald-800 dark:text-emerald-300" : outcome === "wrong" ? "text-destructive" : "text-muted-foreground",
      )}
    >
      <OutcomeMark outcome={outcome} className="h-3.5 w-3.5" />
      {outcome === "right"
        ? "You got it right"
        : outcome === "wrong"
          ? `You chose ${letterOf(question, question.userAnswer)} · answer ${answer}`
          : `Skipped · answer ${answer}`}
    </span>
  );
};

const SavedList = ({ questions, selectedId, onOpen }: SavedListProps) => (
  <ul aria-label="Saved questions">
    {questions.map((question) => {
      const exam = examLabel(question);
      const savedOn = formatSavedOn(question.savedOn);
      return (
        <li key={question.id} className="border-b last:border-b-0">
          <button
            type="button"
            onClick={() => onOpen(question.id)}
            aria-current={question.id === selectedId ? "true" : undefined}
            className={cn(
              "-mx-3 block w-[calc(100%+1.5rem)] rounded-xl px-3 py-4 text-left transition-colors duration-150 hover:bg-muted motion-reduce:transition-none",
              question.id === selectedId && "bg-muted",
              FOCUS_RING,
            )}
          >
            <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{subjectName(question.subject)}</span>
              {exam && <span aria-hidden="true">·</span>}
              {exam && <span>{exam}</span>}
              {savedOn && <span aria-hidden="true">·</span>}
              {savedOn && <span>Saved {savedOn}</span>}
            </span>
            {question.section && <Rich content={question.section} inline className="mt-1.5 line-clamp-1 text-sm text-muted-foreground" />}
            <Rich content={question.text} inline className="mt-1 line-clamp-2 text-[15px] font-semibold leading-6" />
            <span className="mt-2 block">
              <Outcome question={question} />
            </span>
            {question.note && (
              <span className="mt-2 flex items-start gap-1.5 text-sm text-foreground/80">
                <NotebookPen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-text" aria-hidden="true" />
                <span className="sr-only">Your note: </span>
                <Rich content={noteForDisplay(question.note)} inline className="line-clamp-1" />
              </span>
            )}
          </button>
        </li>
      );
    })}
  </ul>
);

export default SavedList;
