import { useEffect, useRef, type RefObject } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Loader2, Lock, Sparkles } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING } from "@/core/ui/styles";
import { UpgradeModal } from "@/features/subscription";
import type { Solutions } from "../../hooks/useSolutions";
import { solutionStateOf } from "../../service/solutionService";
import type { ReviewQuestion } from "../../types/practiceTypes";
import { Rich, outcomeOf, secondaryButton } from "./reviewParts";

/**
 * The question's own solution under it. Locked, it is a blurred passage that opens when pressed
 * anywhere; the API sends no text until then, so what is blurred is filler. The AI tutor is one
 * tap away either way.
 */

/** Only its shape is ever seen: never put anything about a question here. */
const FILLER = [
  "Start from what the question gives and write it down before anything else.",
  "Each line of working follows from the one above it, with the reason beside it, so the step can be checked on its own.",
  "The last line settles which option is right and says why the others are not.",
];

interface LockedSolutionProps {
  isOpening: boolean;
  onOpen: () => void;
  buttonRef: RefObject<HTMLButtonElement>;
}

const LockedSolution = ({ isOpening, onOpen, buttonRef }: LockedSolutionProps) => {
  const Icon = isOpening ? Loader2 : Lock;
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onOpen}
      aria-label={isOpening ? "Opening the solution" : "Open the solution"}
      aria-busy={isOpening}
      className={cn("group relative block w-full cursor-pointer rounded-xl py-3 text-left", FOCUS_RING)}
    >
      <span
        aria-hidden="true"
        className="block select-none space-y-3 text-[16px] leading-[1.75] text-foreground/75 blur-[6px] transition-[filter] duration-200 ease-out group-hover:blur-[4.5px] motion-reduce:transition-none"
      >
        {FILLER.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
        <Icon className={cn("h-7 w-7 text-foreground", isOpening && "animate-spin motion-reduce:animate-none")} strokeWidth={2.25} />
      </span>
    </button>
  );
};

/** The opened text. Just opened, it comes into focus, and takes the keyboard's place from the button it replaced. */
const OpenSolution = ({ text, isJustOpened }: { text?: string; isJustOpened: boolean }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (isJustOpened) ref.current?.focus({ preventScroll: true });
  }, [isJustOpened]);

  return (
    <motion.div
      ref={ref}
      tabIndex={-1}
      role="group"
      aria-labelledby="solution-heading"
      initial={isJustOpened && !reducedMotion ? { opacity: 0.4, filter: "blur(6px)" } : false}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="py-3 outline-none"
    >
      <Rich content={text} className="text-[16px] leading-[1.75]" />
    </motion.div>
  );
};

interface ReviewSolutionProps {
  question: ReviewQuestion;
  solutions: Solutions;
  onAskTutor: () => void;
}

const ReviewSolution = ({ question, solutions, onAskTutor }: ReviewSolutionProps) => {
  const shown = solutions.withSolution(question);
  const state = solutionStateOf(shown);
  const error = solutions.errorOf(question.id);
  const missed = outcomeOf(question) !== "right";

  const lockedRef = useRef<HTMLButtonElement>(null);
  // The question whose solution was pressed while this one was on screen
  const pressedId = useRef<string | null>(null);
  useEffect(() => {
    pressedId.current = null;
  }, [question.id]);

  const open = () => {
    pressedId.current = question.id;
    void solutions.open(question.id);
  };

  return (
    <section aria-labelledby="solution-heading" className="mt-8 border-t pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h3 id="solution-heading" className="text-xl font-extrabold tracking-[-0.02em]">
          Solution
        </h3>
        {state !== "none" && solutions.leftToday !== null && (
          <p className="text-sm tabular-nums text-muted-foreground">{solutions.leftToday} left today</p>
        )}
      </div>
      <div className="mt-1 max-w-[68ch]">
        {state === "locked" && <LockedSolution isOpening={solutions.isOpening(question.id)} onOpen={open} buttonRef={lockedRef} />}
        {state === "open" && <OpenSolution key={question.id} text={shown.solution} isJustOpened={pressedId.current === question.id} />}
        {state === "none" && (
          <p className="mt-1 text-muted-foreground">This question has no written solution yet. The AI Tutor can explain it.</p>
        )}
        {state === "locked" && error && (
          <p role="alert" className="mt-1 text-sm font-semibold">
            {error}
          </p>
        )}
      </div>
      <button type="button" onClick={onAskTutor} className={secondaryButton("mt-5")}>
        <Sparkles className="h-4 w-4 text-brand-text" aria-hidden="true" />
        {missed ? "Ask the AI Tutor about my answer" : "Ask the AI Tutor"}
      </button>
      {solutions.upgrade?.questionId === question.id && (
        <UpgradeModal
          open={solutions.upgrade.isOpen}
          onOpenChange={(isOpen) => !isOpen && solutions.closeUpgrade()}
          reason="solutions"
          entitlements={solutions.upgrade.entitlements}
          onCloseAutoFocus={(event) => {
            // The dialog has no trigger of its own to go back to
            event.preventDefault();
            lockedRef.current?.focus();
          }}
        />
      )}
    </section>
  );
};

export default ReviewSolution;
