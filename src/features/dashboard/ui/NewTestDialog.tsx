import { useEffect, useId, useRef, useState } from "react";
import { Check } from "lucide-react";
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
import {
  describeFreeQuestionPool,
  isOnlyFreeStandardTest,
  UpgradeModal,
  type Entitlements,
} from "@/features/subscription";
import { isNearStandardTest, MIN_QUESTIONS_PER_SUBJECT as MIN_QUESTIONS, subjectLabel } from "../service/testSetupService";
import { PrepareTestPayload, PracticeTestType } from "../types/dashboardTypes";

const MAX_SUBJECTS = 4;
const MAX_QUESTIONS = 180;
const DEFAULT_QUESTIONS = 10;
/** Long enough to finish typing a number, short enough to feel immediate. */
const TYPING_PAUSE_MS = 600;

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
  /** The tab a fresh opening shows. */
  initialTab?: "custom" | "standard";
  /** Why the test they just set up can't start: shown above the button, with their choices kept. */
  notice?: string | null;
  /** The student's plan and usage; null until it loads (the limits are checked again on Prepare Questions). */
  entitlements?: Entitlements | null;
}

export default function NewTestDialog({
  open,
  onOpenChange,
  onCloseAutoFocus,
  onStart,
  subjects = [],
  preselectedSubject = null,
  initialTab = "custom",
  notice = null,
  entitlements = null,
}: NewTestDialogProps) {
  const id = useId();
  // One entry per selected subject; null while its field is empty
  const [questionCounts, setQuestionCounts] = useState<Record<string, number | null>>({});
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [tab, setTab] = useState("custom");
  const submitRef = useRef<HTMLButtonElement>(null);
  const standardTabRef = useRef<HTMLButtonElement>(null);

  const freeBySubject = entitlements ? describeFreeQuestionPool(entitlements)?.maxBySubject ?? null : null;
  const canTakeStandardTest = entitlements !== null && !entitlements.standardTests?.isUsedUp;
  // The subject whose number the student last changed: only their own change opens the upgrade modal
  const [editedSubject, setEditedSubject] = useState<string | null>(null);
  const [overSubject, setOverSubject] = useState<string | null>(null);
  const [isUpgradeOpen, setUpgradeOpen] = useState(false);
  const offeredSubjects = useRef(new Set<string>());

  // A fresh opening starts on the tab asked for; one with a notice keeps what the student set up
  useEffect(() => {
    if (open && !notice) setTab(initialTab);
  }, [open, notice, initialTab]);

  useEffect(() => {
    if (open && !notice && preselectedSubject && subjects.includes(preselectedSubject)) {
      setQuestionCounts({ [preselectedSubject]: DEFAULT_QUESTIONS });
    }
  }, [open, notice, preselectedSubject, subjects]);

  // A quick refusal reopens the dialog while it is still closing, and then onOpenAutoFocus doesn't run
  useEffect(() => {
    if (open && notice) submitRef.current?.focus();
  }, [open, notice]);

  // Each opening offers more questions once per subject
  useEffect(() => {
    if (!open) return;
    offeredSubjects.current.clear();
    setEditedSubject(null);
    setUpgradeOpen(false);
  }, [open]);

  const freeCountOf = (subject: string) => freeBySubject?.[subject.toLowerCase()] ?? 0;
  const editedCount = editedSubject ? questionCounts[editedSubject] ?? 0 : 0;
  const isEditedOverFree = editedSubject !== null && freeBySubject !== null && editedCount > freeCountOf(editedSubject);

  // A free student asked for more than a subject's free questions: offer the next plan once they stop typing
  useEffect(() => {
    if (!open || tab !== "custom" || !editedSubject || !isEditedOverFree || offeredSubjects.current.has(editedSubject)) return;
    const timer = setTimeout(() => {
      offeredSubjects.current.add(editedSubject);
      setOverSubject(editedSubject);
      setUpgradeOpen(true);
    }, TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [open, tab, editedSubject, editedCount, isEditedOverFree]);

  const selectedSubjects = Object.keys(questionCounts);
  const largestFreeSet = Math.max(0, ...selectedSubjects.map(freeCountOf));
  const questionsUpTo = largestFreeSet >= MIN_QUESTIONS ? largestFreeSet : MAX_QUESTIONS;
  const isValidCount = (subject: string, count: number | null) =>
    count !== null && Number.isInteger(count) && count >= MIN_QUESTIONS && count <= MAX_QUESTIONS;
  const firstInvalidSubject = selectedSubjects.find((subject) => !isValidCount(subject, questionCounts[subject]));

  const customProblem =
    selectedSubjects.length === 0
      ? "Pick at least one subject."
      : firstInvalidSubject === undefined
        ? null
        : `Use ${MIN_QUESTIONS} to ${questionsUpTo} questions for each subject.`;

  const standardProblem = subjects.length !== MAX_SUBJECTS ? "A practice exam needs 4 subjects. Choose yours in Settings." : null;

  const showsOnlyFreeTest = standardProblem === null && entitlements !== null && isOnlyFreeStandardTest(entitlements);

  const recommendsStandard =
    canTakeStandardTest && !notice && customProblem === null && standardProblem === null && isNearStandardTest(questionCounts);

  // The link goes away with the Custom tab, so focus moves to the tab it opens
  const switchToStandard = () => {
    setTab("standard");
    standardTabRef.current?.focus();
  };

  const toggleSubject = (subject: string) => {
    setQuestionCounts((previous) => {
      if (!(subject in previous)) return { ...previous, [subject]: DEFAULT_QUESTIONS };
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

  const keepFreeQuestions = (subject: string) => {
    setQuestionCounts((previous) => ({ ...previous, [subject]: freeCountOf(subject) }));
    setUpgradeOpen(false);
  };

  const noticeLine = notice && (
    <p id={`${id}-notice`} role="alert" className="mb-2 text-pretty text-sm font-semibold">
      {notice}
    </p>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Four subjects make this taller than a small phone, so it scrolls
        className={cn(
          "fasiti-theme block max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-lg overflow-y-auto overflow-x-hidden rounded-2xl bg-card px-4 text-foreground sm:rounded-2xl sm:px-6",
          OVERLAY_MOTION,
        )}
        closeClassName={CLOSE_TARGET}
        onOpenAutoFocus={(event) => {
          // Start at the button, so the line above it is in view and read out
          if (!notice || !submitRef.current) return;
          event.preventDefault();
          submitRef.current.focus();
        }}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle className="pr-8 text-lg font-bold">New Test</DialogTitle>
        <DialogDescription className="sr-only">
          Choose a custom test or a practice exam.
        </DialogDescription>

        <Tabs value={tab} onValueChange={setTab} className="mt-3">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-2 rounded-none border-b bg-transparent p-0">
            <TabsTrigger value="custom" className={TAB_CLASS}>
              Custom
            </TabsTrigger>
            <TabsTrigger ref={standardTabRef} value="standard" className={TAB_CLASS}>
              Practice exam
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
                        disabled={!selected && selectedSubjects.length >= MAX_SUBJECTS}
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
              </fieldset>

              {selectedSubjects.length > 0 && (
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-sm font-semibold">
                    Questions per subject
                    <span className="font-normal text-muted-foreground">
                      {" "}
                      ({MIN_QUESTIONS} to {questionsUpTo})
                    </span>
                  </legend>
                  <div className="space-y-2">
                    {selectedSubjects.map((subject, index) => {
                      const count = questionCounts[subject];
                      const isValid = isValidCount(subject, count);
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
                              max={MAX_QUESTIONS}
                              step={1}
                              aria-invalid={!isValid}
                              aria-describedby={isValid ? undefined : `${id}-custom-problem`}
                              value={count ?? ""}
                              onChange={(event) => {
                                const { value } = event.target;
                                setEditedSubject(subject);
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
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              )}

              <div>
                <p
                  id={`${id}-custom-problem`}
                  aria-live="polite"
                  className={cn("text-sm text-muted-foreground", customProblem && "mb-2")}
                >
                  {customProblem}
                </p>
                <div role="status">
                  {recommendsStandard && (
                    <p className="mb-1 text-sm">
                      We recommend you{" "}
                      <button
                        type="button"
                        onClick={switchToStandard}
                        className={cn(
                          "min-h-11 rounded-lg font-semibold text-brand-text underline underline-offset-4 hover:decoration-2",
                          FOCUS_RING,
                        )}
                      >
                        take a practice exam
                      </button>{" "}
                      instead.
                    </p>
                  )}
                </div>
                {noticeLine}
                <button
                  ref={submitRef}
                  type="button"
                  aria-describedby={notice ? `${id}-notice` : undefined}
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
                {standardProblem && <p className="mb-2 text-pretty text-sm text-muted-foreground">{standardProblem}</p>}
                {showsOnlyFreeTest && (
                  <p id={`${id}-only-free`} className="mb-2 text-pretty text-sm font-semibold">
                    This is your one free practice exam.
                  </p>
                )}
                {noticeLine}
                <button
                  ref={submitRef}
                  type="button"
                  aria-describedby={
                    [showsOnlyFreeTest && `${id}-only-free`, notice && `${id}-notice`].filter(Boolean).join(" ") || undefined
                  }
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

        {overSubject && (
          <UpgradeModal
            open={isUpgradeOpen}
            onOpenChange={setUpgradeOpen}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              document.getElementById(`${id}-count-${selectedSubjects.indexOf(overSubject)}`)?.focus();
            }}
            reason="custom"
            entitlements={entitlements}
            overage={{ subject: subjectLabel(overSubject), freeCount: freeCountOf(overSubject), totalQuestions: null }}
            freeWay={
              freeCountOf(overSubject) >= MIN_QUESTIONS
                ? { label: `Keep ${freeCountOf(overSubject)} free questions`, onSelect: () => keepFreeQuestions(overSubject) }
                : null
            }
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
