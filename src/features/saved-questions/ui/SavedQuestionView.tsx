import { ArrowLeft, ArrowRight, BookmarkMinus } from "lucide-react";
import { cn } from "@/core/ui/cn";
import {
  ReviewExplanation,
  ReviewQuestionSheet,
  primaryButton,
  quietButton,
  secondaryButton,
  textLink,
  useExplanationPreference,
} from "@/features/practice";
import { formatSavedOn } from "../service/savedQuestionsService";
import type { SavedQuestion } from "../types/savedQuestionsTypes";
import SavedNote from "./SavedNote";

/**
 * One saved question, shown with the review's own answer sheet so a question looks the same
 * wherever you meet it: your note first, then the question with its answers, the explanation
 * and the AI tutor.
 */

interface SavedQuestionViewProps {
  question: SavedQuestion;
  number: number;
  total: number;
  onNoteSave: (note: string) => Promise<boolean>;
  onRemove: () => void;
  onAskTutor: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  /** Phones: back to the list. */
  onBack: () => void;
}

const SavedQuestionView = ({ question, number, total, onNoteSave, onRemove, onAskTutor, onPrevious, onNext, onBack }: SavedQuestionViewProps) => {
  const explanationPref = useExplanationPreference();
  const savedOn = formatSavedOn(question.savedOn);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={cn(textLink, "-ml-1 text-muted-foreground lg:hidden")}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All saved questions
        </button>
        <span className="hidden text-sm text-muted-foreground lg:block">{savedOn && `Saved ${savedOn}`}</span>
        <button type="button" onClick={onRemove} className={quietButton("-mr-3")}>
          <BookmarkMinus className="h-4 w-4" aria-hidden="true" />
          Remove from saved
        </button>
      </div>

      <div className="mt-4">
        <SavedNote questionId={question.id} note={question.note} onSave={onNoteSave} />
        <ReviewQuestionSheet
          question={question}
          number={number}
          total={total}
          saveState="saved"
          explanation={
            <ReviewExplanation question={question} shown={explanationPref.shown} onToggle={explanationPref.toggle} onAskTutor={onAskTutor} />
          }
        />
      </div>

      <nav aria-label="Move between saved questions" className="mt-8 flex items-center justify-between gap-3 border-t pt-6">
        <button type="button" onClick={onPrevious} disabled={!onPrevious} className={secondaryButton()}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </button>
        <button type="button" onClick={onNext} disabled={!onNext} className={primaryButton()}>
          Next
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
};

export default SavedQuestionView;
