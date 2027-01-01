import { useEffect, useId, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/core/ui/cn";
import { CLOSE_TARGET, PRESSABLE } from "@/core/ui/styles";
import { subjectLabel, suggestedTopicMinutes, toDuration, topicTestSize } from "../service/testSetupService";
import { PracticeTestType, type PrepareTestPayload, type TopicToPractise } from "../types/dashboardTypes";
import { COUNT_INPUT_CLASS, DurationField, SETUP_DIALOG_CLASS, SUBMIT_CLASS } from "./testSetupParts";
import { Skeleton } from "./overview/sheetParts";

interface TopicTestDialogProps {
  topic: TopicToPractise;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onStart: (payload: PrepareTestPayload) => void;
  /** The plan is still loading, so we don't know yet whether it includes topic tests. */
  isLoading: boolean;
  /** Why the test they just set up can't start: shown above the button. */
  notice?: string | null;
}

/**
 * "Practise <topic>": how many questions (or whole passages) and how long. The time follows the
 * size until the student sets their own.
 */
const TopicTestDialog = ({ topic, open, onOpenChange, onCloseAutoFocus, onStart, isLoading, notice = null }: TopicTestDialogProps) => {
  const id = useId();
  const submitRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const size = topicTestSize(topic);
  const isPassages = size.unit === "passages";
  const [count, setCount] = useState<number | null>(size.initial);
  const [ownMinutes, setOwnMinutes] = useState<number | null>(null);
  const minutes = ownMinutes ?? suggestedTopicMinutes(size.unit, count ?? size.initial);

  // Each opening starts fresh; one with a notice keeps what the student set up
  useEffect(() => {
    if (!open || notice) return;
    setCount(size.initial);
    setOwnMinutes(null);
  }, [open, notice, topic.topicId, size.initial]);

  useEffect(() => {
    if (open && notice) submitRef.current?.focus();
  }, [open, notice]);

  const isValid = count !== null && Number.isInteger(count) && count >= size.min && count <= size.max;
  const problem = isValid ? null : size.min === size.max ? `Use ${size.max} questions.` : `Use ${size.min} to ${size.max} questions.`;

  const start = () => {
    if (count === null) return;
    onOpenChange(false);
    onStart({
      duration: toDuration(minutes),
      courses: { [topic.course.toLowerCase()]: count },
      practiceTestType: PracticeTestType.Custom,
      topicId: topic.topicId,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={SETUP_DIALOG_CLASS}
        closeClassName={CLOSE_TARGET}
        onOpenAutoFocus={(event) => {
          // The heading, not the number field: on a phone that would open the keyboard over the window
          event.preventDefault();
          (notice ? submitRef : headingRef).current?.focus();
        }}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle ref={headingRef} tabIndex={-1} className="text-balance pr-8 text-lg font-bold outline-none">Practise {topic.topic}</DialogTitle>
        <DialogDescription className="mt-0.5 text-sm text-muted-foreground">{subjectLabel(topic.course)}</DialogDescription>

        {isLoading ? (
          <div className="mt-5 space-y-5" aria-busy="true" aria-label="Loading your plan">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {isPassages ? (
              <fieldset className="min-w-0">
                <legend className="mb-2 text-sm font-semibold">
                  Passages <span className="font-normal text-muted-foreground">(about {size.questionsEach} questions each)</span>
                </legend>
                <div className="flex gap-2">
                  {Array.from({ length: size.max }, (_, index) => index + 1).map((option) => (
                    <label
                      key={option}
                      className={cn(
                        "inline-flex min-h-11 min-w-14 cursor-pointer items-center justify-center rounded-xl border px-3 text-base tabular-nums",
                        "has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                        PRESSABLE,
                        count === option
                          ? "border-brand-orange bg-brand-orange/10 font-semibold text-foreground"
                          : "border-muted-foreground/60 text-muted-foreground hover:bg-muted active:bg-border",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${id}-passages`}
                        value={option}
                        checked={count === option}
                        onChange={() => setCount(option)}
                        className="sr-only"
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </fieldset>
            ) : (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  <label htmlFor={`${id}-count`} className="text-sm font-semibold">
                    Questions{" "}
                    <span className="font-normal text-muted-foreground">
                      ({size.min === size.max ? size.max : `${size.min} to ${size.max}`})
                    </span>
                  </label>
                  <Input
                    id={`${id}-count`}
                    type="number"
                    inputMode="numeric"
                    min={size.min}
                    max={size.max}
                    step={1}
                    aria-invalid={!isValid}
                    aria-describedby={isValid ? undefined : `${id}-problem`}
                    value={count ?? ""}
                    onChange={({ target: { value } }) => setCount(value === "" ? null : Number(value))}
                    className={COUNT_INPUT_CLASS}
                  />
                </div>
                <p id={`${id}-problem`} aria-live="polite" className={cn("text-sm text-muted-foreground", problem && "mt-2")}>
                  {problem}
                </p>
              </div>
            )}

            <DurationField id={`${id}-duration`} minutes={minutes} onChange={setOwnMinutes} />

            <div>
              {notice && (
                <p id={`${id}-notice`} role="alert" className="mb-2 text-pretty text-sm font-semibold">
                  {notice}
                </p>
              )}
              <button
                ref={submitRef}
                type="button"
                aria-describedby={notice ? `${id}-notice` : undefined}
                className={SUBMIT_CLASS}
                disabled={!isValid}
                onClick={start}
              >
                Prepare Questions
              </button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TopicTestDialog;
