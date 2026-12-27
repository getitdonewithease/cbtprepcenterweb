import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Layout, { type TutorQuestionRequest } from "@/components/common/Layout";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING } from "@/core/ui/styles";
import { TutorPinnedQuestion, outcomeOf, primaryButton, secondaryButton, subjectName, textLink, useSolutions } from "@/features/practice";
import { UNDO_WINDOW_MS, useSavedQuestions } from "../hooks/useSavedQuestions";
import { needsWork } from "../service/savedQuestionsService";
import type { SavedQuestion } from "../types/savedQuestionsTypes";
import SavedList from "./SavedList";
import SavedQuestionView from "./SavedQuestionView";

/**
 * Saved questions as a revision tool. The list and the open question sit side by side on a
 * laptop; on a phone the list comes first and the question replaces it (the open question is
 * in the URL as ?q=, so Back returns to the list). Two filters: still to fix or all, and
 * subject. Removing has Undo instead of a warning. "Practise these" waits, marked Soon, until
 * the API can build a test from saved questions.
 */

type Show = "fix" | "all";

const useIsWide = () => {
  const query = "(min-width: 1024px)";
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const onChange = () => setWide(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return wide;
};

const chip = (active: boolean) =>
  cn(
    "inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-semibold transition-colors duration-150 motion-reduce:transition-none",
    active ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:bg-muted hover:text-foreground",
    FOCUS_RING,
  );

const LoadingState = () => (
  <div aria-busy="true">
    <p role="status" className="sr-only">
      Loading your saved questions
    </p>
    <span className="block h-7 w-40 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
    <span className="mt-2 block h-4 w-56 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
    <span className="mt-8 block h-11 w-64 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
    {[0, 1, 2, 3].map((i) => (
      <span key={i} className="mt-5 block h-20 w-full max-w-xl animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
    ))}
  </div>
);

const SavedQuestionsPage = () => {
  const [params, setParams] = useSearchParams();
  const wide = useIsWide();
  const { toast } = useToast();
  const { status, questions, reload, remove, saveNote } = useSavedQuestions();
  const solutions = useSolutions(questions);

  const [show, setShow] = useState<Show>("fix");
  const [subject, setSubject] = useState("all");
  const [tutorRequest, setTutorRequest] = useState<TutorQuestionRequest | undefined>(undefined);
  const questionRef = useRef<HTMLDivElement>(null);

  const subjects = useMemo(() => [...new Set(questions.map((q) => subjectName(q.subject)))].sort(), [questions]);
  const toFix = questions.filter(needsWork);
  const listed = useMemo(
    () =>
      questions
        .filter((q) => (show === "fix" ? needsWork(q) : true))
        .filter((q) => subject === "all" || subjectName(q.subject) === subject),
    [questions, show, subject],
  );

  // A subject that no longer has questions (all removed) falls back to every subject
  useEffect(() => {
    if (subject !== "all" && !subjects.includes(subject)) setSubject("all");
  }, [subject, subjects]);

  const openId = params.get("q");
  const selectedId = openId && listed.some((q) => q.id === openId) ? openId : wide ? listed[0]?.id ?? null : null;
  const selectedIndex = listed.findIndex((q) => q.id === selectedId);
  const selected = selectedIndex >= 0 ? listed[selectedIndex] : null;

  const open = (id: string | null) => {
    const next = new URLSearchParams(params);
    if (id) next.set("q", id);
    else next.delete("q");
    setParams(next, { replace: wide });
  };

  useEffect(() => {
    // Phones: the question replaces the list, so start at its top. Laptops keep the list where it is.
    if (openId && !wide) questionRef.current?.scrollIntoView({ block: "start" });
  }, [openId, wide]);

  const removeQuestion = (question: SavedQuestion, index: number) => {
    const after = listed[index + 1] ?? listed[index - 1];
    const { undo, done } = remove(question.id);
    if (wide) open(after?.id ?? null);
    else open(null);
    toast({
      title: "Removed from saved",
      duration: UNDO_WINDOW_MS,
      action: (
        <ToastAction altText="Undo removing the question" onClick={undo}>
          Undo
        </ToastAction>
      ),
    });
    void done.then((removed) => {
      if (!removed) {
        toast({
          variant: "destructive",
          title: "We couldn't remove that question",
          description: "It's still in your saved questions. Try again in a moment.",
        });
      }
    });
  };

  const handleNoteSave = async (id: string, note: string) => {
    const saved = await saveNote(id, note);
    toast(
      saved
        ? { title: note ? "Note saved" : "Note removed", variant: "success" }
        : { title: "We couldn't save your note", description: "Your text is still in the box. Try again in a moment.", variant: "destructive" },
    );
    return saved;
  };

  const askTutor = (question: SavedQuestion, number: number) =>
    setTutorRequest({
      requestId: Date.now(),
      question: {
        id: question.id,
        text: question.text,
        options: question.options,
        optionLetters: question.optionAlphas,
        userAnswerIndex: question.userAnswer,
        correctAnswerIndex: question.correctAnswer,
      },
      label: `${subjectName(question.subject)}, saved question`,
      pinned: <TutorPinnedQuestion question={question} number={number} />,
      starters: [
        outcomeOf(question) === "wrong" ? "Why is my answer wrong?" : outcomeOf(question) === "skipped" ? "How do I work this out?" : "Why is this the answer?",
        "Show it step by step",
        "Give me a similar question",
      ],
    });

  let body;
  if (status === "loading") {
    body = <LoadingState />;
  } else if (status === "error") {
    body = (
      <div role="alert" className="max-w-xl">
        <h2 className="text-xl font-extrabold tracking-[-0.02em]">We couldn't load your saved questions</h2>
        <p className="mt-2 text-muted-foreground">Check your connection and try again. Nothing you saved is lost.</p>
        <button type="button" onClick={() => void reload()} className={secondaryButton("mt-5")}>
          Try again
        </button>
      </div>
    );
  } else if (questions.length === 0) {
    body = (
      <div className="max-w-xl">
        <h2 className="text-xl font-extrabold tracking-[-0.02em]">No saved questions yet</h2>
        <p className="mt-2 text-pretty text-muted-foreground">
          After a test, open its review and choose <span className="font-semibold text-foreground">Save question</span> on any question you want to
          come back to. It waits here with your answer, the solution and room for your own note.
        </p>
        <Link to="/test-history" className={primaryButton("mt-5")}>
          Open your tests
        </Link>
      </div>
    );
  } else {
    const showList = wide || !selected;
    body = (
      <>
        {showList && (
          <header className="flex items-center justify-between gap-4 border-b pb-5">
            <div className="min-w-0">
              <p className="text-2xl font-extrabold tracking-[-0.02em] tabular-nums">
                {toFix.length === 0 ? "Nothing left to fix" : `${toFix.length} to fix`}
              </p>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                {questions.length} saved · {questions.length - toFix.length} you got right
              </p>
            </div>
            {toFix.length > 0 && (
              // Kept in sight as a reminder, like Resources in the sidebar, until the API can build this test
              <button
                type="button"
                disabled
                aria-describedby="practise-soon"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-dashed border-muted-foreground/50 px-3 text-sm font-semibold text-muted-foreground"
              >
                Practise these
                <span id="practise-soon" className="rounded-md bg-muted px-1.5 py-0.5 text-xs">
                  Soon
                </span>
              </button>
            )}
          </header>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {showList && (
            <div className="min-w-0 pt-6 lg:col-span-5 lg:border-r lg:pr-8 xl:pr-12">
              <div role="group" aria-label="Show" className="inline-flex rounded-xl bg-muted p-1 text-sm font-semibold">
                {(
                  [
                    { value: "fix", label: `To fix (${toFix.length})` },
                    { value: "all", label: `All (${questions.length})` },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={show === option.value}
                    onClick={() => setShow(option.value)}
                    className={cn(
                      "inline-flex min-h-9 items-center rounded-lg px-3 tabular-nums",
                      show === option.value ? "bg-card text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground",
                      FOCUS_RING,
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
              {subjects.length > 1 && (
                <>
                  {/* Phones: one compact menu; wider screens: every subject in sight */}
                  <label className="mt-3 block sm:hidden">
                    <span className="sr-only">Subject</span>
                    <select
                      value={subject}
                      onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setSubject(event.target.value)}
                      className={cn("min-h-11 w-full rounded-xl border border-input bg-background px-3 text-sm font-semibold", FOCUS_RING)}
                    >
                      <option value="all">Every subject</option>
                      {subjects.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div role="group" aria-label="Subject" className="mt-3 hidden flex-wrap gap-2 sm:flex">
                    {["all", ...subjects].map((s) => (
                      <button key={s} type="button" aria-pressed={subject === s} onClick={() => setSubject(s)} className={chip(subject === s)}>
                        {s === "all" ? "Every subject" : s}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="mt-4">
                {listed.length === 0 ? (
                  <div className="py-6">
                    <p className="font-semibold">
                      {show === "fix" ? `Nothing to fix${subject === "all" ? "" : ` in ${subject}`}.` : `No saved ${subject} questions.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setShow("all");
                        setSubject("all");
                      }}
                      className={cn(textLink, "mt-1")}
                    >
                      Show every saved question
                    </button>
                  </div>
                ) : (
                  <SavedList questions={listed} selectedId={selectedId} onOpen={open} />
                )}
              </div>
            </div>
          )}

          {selected && (
            <div
              ref={questionRef}
              className="min-w-0 scroll-mt-4 pt-2 lg:sticky lg:top-0 lg:col-span-7 lg:max-h-[calc(100dvh-8rem)] lg:self-start lg:overflow-y-auto lg:pl-8 lg:pt-6 xl:pl-12"
            >
              <SavedQuestionView
                solutions={solutions}
                question={selected}
                number={selectedIndex + 1}
                total={listed.length}
                onNoteSave={(note) => handleNoteSave(selected.id, note)}
                onRemove={() => removeQuestion(selected, selectedIndex)}
                onAskTutor={() => askTutor(selected, selectedIndex + 1)}
                onPrevious={selectedIndex > 0 ? () => open(listed[selectedIndex - 1].id) : undefined}
                onNext={selectedIndex < listed.length - 1 ? () => open(listed[selectedIndex + 1].id) : undefined}
                onBack={() => open(null)}
              />
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <Layout title="Saved questions" darkReady tutorQuestion={tutorRequest}>
      <div className="fasiti-theme max-w-[1600px] px-2 text-foreground sm:px-0">{body}</div>
    </Layout>
  );
};

export default SavedQuestionsPage;
