import { useEffect, useId, useState } from "react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { cn } from "@/core/ui/cn";
import {
  CLOSE_TARGET,
  FOCUS_RING,
  OVERLAY_MOTION,
  PRESSABLE,
  PRIMARY_ACTION,
} from "@/core/ui/styles";
import type { FreeQuestionPool, StandardTestAllowance } from "@/features/subscription";
import { PrepareTestPayload, PracticeTestType } from "../types/dashboardTypes";

const MAX_SUBJECTS = 4;
const MIN_QUESTIONS = 5;
const MAX_QUESTIONS = 180;
const DEFAULT_QUESTIONS = 10;

const TAB_CLASS = cn(
  "-mb-px min-h-11 min-w-11 rounded-none border-b-2 border-transparent bg-transparent px-2 font-semibold text-muted-foreground transition-colors ease-soft-out duration-200",
  "data-[state=active]:border-brand-orange data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none",
  "focus-visible:ring-0 focus-visible:ring-offset-0",
  FOCUS_RING,
);

const SUBMIT_CLASS = cn(
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold",
  "disabled:pointer-events-none disabled:bg-muted disabled:text-muted-foreground disabled:shadow-none",
  PRESSABLE,
  PRIMARY_ACTION,
  FOCUS_RING,
);

const SeePlansLink = () => (
  <Link to="/upgrade" className={cn("font-semibold text-brand-text underline-offset-4 hover:underline", FOCUS_RING)}>
    See plans
  </Link>
);

const formatDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
};

const displayDuration = (mins: number) => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const parts = [
    h > 0 ? `${h} ${h === 1 ? "hour" : "hours"}` : null,
    m > 0 ? `${m} ${m === 1 ? "minute" : "minutes"}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : "0 minutes";
};

const standardCourses = (subjects: string[]) =>
  Object.fromEntries(
    subjects.map((subject) => {
      const key = subject.toLowerCase();
      return [key, key === "english" ? 60 : 40];
    }),
  );

interface NewTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
  onStart?: (opts: PrepareTestPayload) => void;
  subjects?: string[];
  /** Opened from "Practise <subject>": the custom tab starts with only this subject picked. */
  preselectedSubject?: string | null;
  /** What the plan has left for standard tests; null while unknown (the API still decides). */
  standardAllowance?: StandardTestAllowance | null;
  /** Free plan: custom tests use each subject's free set, capped at its size; null otherwise. */
  freeQuestionPool?: FreeQuestionPool | null;
}

export default function NewTestDialog({
  open,
  onOpenChange,
  onCloseAutoFocus,
  onStart,
  subjects = [],
  preselectedSubject = null,
  standardAllowance = null,
  freeQuestionPool = null,
}: NewTestDialogProps) {
  const id = useId();
  // One entry per selected subject; null while its field is empty
  const [questionCounts, setQuestionCounts] = useState<Record<string, number | null>>({});
  const [durationMinutes, setDurationMinutes] = useState(60);

  // On the free plan a subject takes at most its free set; one with too few can't be picked
  const maxQuestionsFor = (subject: string) =>
    freeQuestionPool
      ? Math.min(MAX_QUESTIONS, freeQuestionPool.maxBySubject[subject.toLowerCase()] ?? 0)
      : MAX_QUESTIONS;
  const isAvailable = (subject: string) => maxQuestionsFor(subject) >= MIN_QUESTIONS;
  const defaultCountFor = (subject: string) => Math.min(DEFAULT_QUESTIONS, maxQuestionsFor(subject));
  const unavailableSubjects = subjects.filter((subject) => !isAvailable(subject));

  useEffect(() => {
    if (open && preselectedSubject && subjects.includes(preselectedSubject)) {
      setQuestionCounts({ [preselectedSubject]: DEFAULT_QUESTIONS });
    }
  }, [open, preselectedSubject, subjects]);

  const selectedSubjects = Object.keys(questionCounts);
  const isValidCount = (subject: string, count: number | null) =>
    count !== null && Number.isInteger(count) && count >= MIN_QUESTIONS && count <= maxQuestionsFor(subject);
  const firstInvalidSubject = selectedSubjects.find((subject) => !isValidCount(subject, questionCounts[subject]));

  const customProblem =
    selectedSubjects.length === 0
      ? "Pick at least one subject."
      : firstInvalidSubject === undefined
        ? null
        : !isAvailable(firstInvalidSubject)
          ? `${firstInvalidSubject} has no free questions yet. Remove it from the test.`
          : freeQuestionPool
            ? `Use ${MIN_QUESTIONS} to ${maxQuestionsFor(firstInvalidSubject)} questions for ${firstInvalidSubject}.`
            : `Use ${MIN_QUESTIONS} to ${MAX_QUESTIONS} questions for each subject.`;

  const standardProblem =
    subjects.length !== MAX_SUBJECTS
      ? "A standard test needs 4 subjects. Choose yours in Settings."
      : (standardAllowance?.blockedMessage ?? null);

  const toggleSubject = (subject: string) => {
    setQuestionCounts((previous) => {
      if (!(subject in previous)) return { ...previous, [subject]: defaultCountFor(subject) };
      const { [subject]: _removed, ...rest } = previous;
      return rest;
    });
  };

  const start = (options: PrepareTestPayload) => {
    onOpenChange(false);
    onStart?.(options);
  };

  const startCustom = () =>
    start({
      duration: formatDuration(durationMinutes),
      courses: Object.fromEntries(
        Object.entries(questionCounts).map(([subject, count]) => [
          subject.toLowerCase(),
          count ?? DEFAULT_QUESTIONS,
        ]),
      ),
      practiceTestType: PracticeTestType.Custom,
    });

  const startStandard = () =>
    start({
      duration: "02:00:00",
      courses: standardCourses(subjects),
      practiceTestType: PracticeTestType.Standard,
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Four subjects make this taller than a small phone, so it scrolls
        className={cn(
          "fasiti-theme block max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto overflow-x-hidden rounded-2xl bg-card px-4 text-foreground sm:rounded-2xl sm:px-6",
          OVERLAY_MOTION,
        )}
        closeClassName={CLOSE_TARGET}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle className="pr-8 text-lg font-bold">New Test</DialogTitle>
        <DialogDescription className="sr-only">
          Choose a custom or standard practice test.
        </DialogDescription>

        <Tabs defaultValue="custom" className="mt-3">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-2 rounded-none border-b bg-transparent p-0">
            <TabsTrigger value="custom" className={TAB_CLASS}>
              Custom
            </TabsTrigger>
            <TabsTrigger value="standard" className={TAB_CLASS}>
              Standard
            </TabsTrigger>
            <TabsTrigger value="mock" disabled className={TAB_CLASS}>
              Mock
            </TabsTrigger>
          </TabsList>

          <TabsContent value="custom" className="mt-5">
            <div className="space-y-5">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <p id={`${id}-duration`} className="text-sm font-semibold">
                    Duration
                  </p>
                  <p className="text-lg font-bold tabular-nums">{displayDuration(durationMinutes)}</p>
                </div>
                <Slider
                  className="h-11"
                  thumbProps={{
                    "aria-labelledby": `${id}-duration`,
                    "aria-valuetext": displayDuration(durationMinutes),
                  }}
                  min={5}
                  max={120}
                  step={1}
                  value={[durationMinutes]}
                  onValueChange={(value) => setDurationMinutes(value[0])}
                />
                <div className="flex justify-between text-xs text-muted-foreground" aria-hidden="true">
                  <span>5 min</span>
                  <span>2 hr</span>
                </div>
              </div>

              <fieldset className="min-w-0">
                <legend className="mb-2 text-sm font-semibold">
                  Subjects <span className="font-normal text-muted-foreground">(up to 4)</span>
                </legend>
                <div className="flex flex-wrap gap-2">
                  {subjects.map((subject) => {
                    const selected = subject in questionCounts;
                    return (
                      <button
                        key={subject}
                        type="button"
                        aria-pressed={selected}
                        disabled={!selected && (selectedSubjects.length >= MAX_SUBJECTS || !isAvailable(subject))}
                        onClick={() => toggleSubject(subject)}
                        className={cn(
                          "inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl border px-3 text-sm capitalize disabled:opacity-50",
                          PRESSABLE,
                          FOCUS_RING,
                          selected
                            ? "border-brand-orange bg-brand-orange/10 font-semibold text-foreground"
                            : "border-muted-foreground/60 text-muted-foreground hover:bg-muted active:bg-border",
                        )}
                      >
                        {selected && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        {subject}
                      </button>
                    );
                  })}
                </div>
                {freeQuestionPool && unavailableSubjects.length > 0 && (
                  <p className="mt-2 text-pretty text-sm text-muted-foreground">
                    No free questions yet in <span className="capitalize">{unavailableSubjects.join(", ")}</span>.
                  </p>
                )}
              </fieldset>

              {selectedSubjects.length > 0 && (
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-semibold">
                    Questions per subject
                    {!freeQuestionPool && (
                      <span className="font-normal text-muted-foreground">
                        {" "}
                        ({MIN_QUESTIONS} to {MAX_QUESTIONS})
                      </span>
                    )}
                  </legend>
                  <div className="space-y-2">
                    {selectedSubjects.map((subject, index) => {
                      const count = questionCounts[subject];
                      const isValid = isValidCount(subject, count);
                      const max = maxQuestionsFor(subject);
                      return (
                        <div key={subject} className="flex flex-wrap items-center justify-between gap-x-4">
                          <label htmlFor={`${id}-count-${index}`} className="text-sm capitalize">
                            {subject}
                          </label>
                          <div className="flex items-center gap-3">
                            <Input
                              id={`${id}-count-${index}`}
                              type="number"
                              inputMode="numeric"
                              min={MIN_QUESTIONS}
                              max={max}
                              step={1}
                              aria-invalid={!isValid}
                              aria-describedby={
                                [freeQuestionPool && `${id}-max-${index}`, !isValid && `${id}-custom-problem`]
                                  .filter(Boolean)
                                  .join(" ") || undefined
                              }
                              value={count ?? ""}
                              onChange={(event) => {
                                const { value } = event.target;
                                setQuestionCounts((previous) => ({
                                  ...previous,
                                  [subject]: value === "" ? null : Number(value),
                                }));
                              }}
                              className={cn(
                                "h-11 w-24 rounded-xl border-muted-foreground/60 text-base tabular-nums",
                                "aria-[invalid=true]:border-destructive",
                                FOCUS_RING,
                              )}
                            />
                            {freeQuestionPool && (
                              <span id={`${id}-max-${index}`} className="text-sm tabular-nums text-muted-foreground">
                                up to {max}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              {freeQuestionPool && (
                <p className="text-pretty text-sm text-muted-foreground">
                  {freeQuestionPool.summary} <SeePlansLink />
                </p>
              )}

              <div>
                <p
                  id={`${id}-custom-problem`}
                  aria-live="polite"
                  className={cn("text-sm text-muted-foreground", customProblem && "mb-2")}
                >
                  {customProblem}
                </p>
                <button
                  type="button"
                  className={SUBMIT_CLASS}
                  disabled={customProblem !== null}
                  onClick={startCustom}
                >
                  Prepare Questions
                </button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="standard" className="mt-5">
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-semibold">Subjects</p>
                <ul className="flex flex-wrap gap-2">
                  {subjects.map((subject) => (
                    <li key={subject} className="rounded-xl bg-muted px-3 py-2 text-sm capitalize">
                      {subject}
                    </li>
                  ))}
                </ul>
              </div>

              <dl className="flex flex-wrap gap-x-12 gap-y-3">
                <div>
                  <dt className="text-sm text-muted-foreground">Duration</dt>
                  <dd className="text-base font-semibold tabular-nums">2 hours</dd>
                </div>
                <div>
                  <dt className="text-sm text-muted-foreground">Questions</dt>
                  <dd className="text-base font-semibold tabular-nums">180</dd>
                </div>
              </dl>

              <p className="text-pretty text-sm text-muted-foreground">
                A countdown timer shows during the test.
              </p>

              <div>
                {standardProblem ? (
                  <p className="mb-2 text-pretty text-sm text-muted-foreground">
                    {standardProblem}
                    {standardAllowance?.blockedMessage === standardProblem && standardAllowance.showUpgrade && (
                      <>
                        {" "}
                        <SeePlansLink />
                      </>
                    )}
                  </p>
                ) : (
                  standardAllowance?.summary && (
                    <p className="mb-2 text-pretty text-sm text-muted-foreground">{standardAllowance.summary}</p>
                  )
                )}
                <button
                  type="button"
                  className={SUBMIT_CLASS}
                  disabled={standardProblem !== null}
                  onClick={startStandard}
                >
                  Prepare Questions
                </button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
