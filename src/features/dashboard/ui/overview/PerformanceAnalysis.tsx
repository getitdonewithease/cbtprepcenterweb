import type { MouseEvent, ReactNode } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { cn } from "@/core/ui/cn";
import {
  EXAM_QUESTIONS,
  EXAM_SECONDS_PER_QUESTION,
  type PerformanceAnalysis as Analysis,
  type PracticeBar,
} from "../../service/performanceAnalysisService";
import { STRONG_TOPIC_PERCENT } from "../../service/dashboardSummaryService";
import ScoreTrendChart from "./ScoreTrendChart";
import { SECTION, SectionError, SectionHeading, Skeleton, textLink } from "./sheetParts";

/**
 * "What your tests show" (approved 2026-12-03 as a combination of options A and B):
 * the candidate's own data written out as findings, each a sentence carrying its number
 * with the evidence under it. Beside them, the score out of 400 over full practices (from 2)
 * or, before the first full test, what practice shows per subject. Weak topics close it.
 * No boxes: ruled rows and one vertical line, like the rest of the sheet.
 */

interface PerformanceAnalysisProps {
  analysis: Analysis;
  isLoading: boolean;
  error: string;
  onPractise: (event: MouseEvent<HTMLButtonElement>, course: string) => void;
  onAskTutor: (subject: string, topic?: string) => void;
}

const Num = ({ children }: { children: ReactNode }) => <span className="tabular-nums text-brand-text">{children}</span>;

const Finding = ({ title, evidence, action }: { title: ReactNode; evidence: ReactNode; action?: ReactNode }) => (
  <li className="border-t py-5 first:border-t-0 first:pt-0">
    <p className="text-pretty text-lg font-bold leading-snug tracking-[-0.01em]">{title}</p>
    <p className="mt-1 max-w-prose text-pretty text-sm text-muted-foreground">{evidence}</p>
    {action && <div className="mt-1">{action}</div>}
  </li>
);

/** Share right in practice per subject, against the target pace. Striped: not a mark out of 100. */
const PracticeBars = ({ bars, pace }: { bars: PracticeBar[]; pace: number }) => (
  <table className="w-full text-sm">
    <caption className="sr-only">Share right in practice per subject, against your {pace} pace</caption>
    <tbody>
      {bars.map((bar) => (
        <tr key={bar.course} className="border-t first:border-t-0">
          <th scope="row" className="w-[40%] py-3 pr-3 text-left align-middle font-semibold">
            {bar.label}
            <span className="block text-xs font-normal text-muted-foreground">
              {bar.tests === 0 ? "not practised yet" : `${bar.tests} ${bar.tests === 1 ? "test" : "tests"}`}
            </span>
          </th>
          <td className="py-3 align-middle" aria-hidden="true">
            <span className="relative block h-2.5 rounded-full bg-muted">
              {bar.percent !== null && bar.percent > 0 && (
                <span
                  className="block h-full rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--brand-orange))_0_4px,hsl(var(--brand-orange)/0.45)_4px_8px)]"
                  style={{ width: `${Math.min(bar.percent, 100)}%` }}
                />
              )}
              <span
                className="absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-foreground ring-2 ring-background"
                style={{ left: `${pace}%` }}
              />
            </span>
          </td>
          <td className="w-16 py-3 pl-3 text-right align-middle text-base font-extrabold tabular-nums">
            {bar.percent === null ? (
              <>
                <span aria-hidden="true" className="text-muted-foreground">—</span>
                <span className="sr-only">no answers yet</span>
              </>
            ) : (
              <>
                {bar.percent}%
                <span className="sr-only">{bar.percent >= pace ? `, at or above your ${pace} pace` : `, below your ${pace} pace`}</span>
              </>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const Findings = ({ analysis, onPractise }: { analysis: Extract<Analysis, { kind: "ready" }>; onPractise: PerformanceAnalysisProps["onPractise"] }) => {
  const { accuracy, needed, target, pace, trend, subjects } = analysis;
  const first = trend?.[0];
  const last = trend?.[trend.length - 1];
  return (
    <ol>
      {accuracy !== null && (
        <Finding
          title={
            <>
              You get <Num>{accuracy}</Num> of every 100 questions right.
            </>
          }
          evidence={
            accuracy >= needed
              ? `Your ${target} target needs about ${needed}. Keep it there under time.`
              : `Your ${target} target needs about ${needed}: ${needed - accuracy} more right in every 100.`
          }
        />
      )}

      {pace && (
        <Finding
          title={
            <>
              You take <Num>{pace.seconds} seconds</Num> a question.
            </>
          }
          evidence={
            pace.unanswered === 0
              ? `The UTME allows ${EXAM_SECONDS_PER_QUESTION}: ${EXAM_QUESTIONS} questions in 2 hours. You have ${EXAM_SECONDS_PER_QUESTION - pace.seconds} seconds to spare.`
              : `The UTME allows ${EXAM_SECONDS_PER_QUESTION}: ${EXAM_QUESTIONS} questions in 2 hours. At your pace about ${pace.unanswered} would go unanswered.`
          }
        />
      )}

      {first && last && trend && (
        <Finding
          title={
            <>
              Your score {last.total > first.total ? "rose" : last.total < first.total ? "fell" : "held"} from{" "}
              <Num>{first.total}</Num> to <Num>{last.total}</Num>.
            </>
          }
          evidence={`Across your last ${trend.length} practice exams, out of 400.`}
        />
      )}

      {subjects && (
        <Finding
          title={`${subjects.strongest.label} is your strongest subject, ${subjects.weakest.label} your weakest.`}
          evidence={
            subjects.source === "full"
              ? `In your latest practice exam: ${subjects.strongest.value} and ${subjects.weakest.value} out of 100.`
              : `In custom tests you get ${subjects.strongest.value}% and ${subjects.weakest.value}% right. A practice exam gives each a mark out of 100.`
          }
          action={
            // Study next already offers this subject's practice
            subjects.showPractise && (
              <button type="button" className={textLink} onClick={(event) => onPractise(event, subjects.weakest.course)}>
                Practise {subjects.weakest.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          }
        />
      )}
    </ol>
  );
};

const PerformanceAnalysis = ({ analysis, isLoading, error, onPractise, onAskTutor }: PerformanceAnalysisProps) => (
  <section aria-labelledby="analysis-heading" className={SECTION}>
    <SectionHeading id="analysis-heading">What your tests show</SectionHeading>

    {isLoading ? (
      <div aria-busy="true" aria-label="Loading your results" className="mt-6 space-y-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-6 w-full max-w-md" />
            <Skeleton className="h-4 w-full max-w-xs" />
          </div>
        ))}
      </div>
    ) : error ? (
      <SectionError message="We couldn't load your results. Your answers are safe; reload the page to try again." />
    ) : analysis.kind === "none" ? (
      <p className="mt-3 max-w-prose text-pretty text-muted-foreground">
        After your first test, this shows how many you get right, how fast you answer against the UTME clock, and
        which subjects and topics hold you back.
      </p>
    ) : (
      (() => {
        const visual = analysis.trend ? "trend" : analysis.practiceBars ? "practice" : null;
        return (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              From {analysis.testsCompleted} {analysis.testsCompleted === 1 ? "test" : "tests"}.
            </p>

            <div className={cn("mt-6 grid grid-cols-1 gap-10", visual && "lg:grid-cols-12 lg:gap-0")}>
              <div className={cn(visual && "lg:col-span-7 lg:pr-10 xl:pr-14")}>
                <Findings analysis={analysis} onPractise={onPractise} />
              </div>

              {visual && (
                <div className="border-t pt-8 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0 xl:pl-14">
                  {visual === "trend" && analysis.trend ? (
                    <>
                      <h3 className="text-base font-bold">Score out of 400</h3>
                      <div className="mt-4">
                        <ScoreTrendChart points={analysis.trend} target={analysis.target} />
                      </div>
                    </>
                  ) : analysis.practiceBars ? (
                    <>
                      <h3 className="text-base font-bold">Right in practice</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Against your {analysis.needed} pace. A practice exam turns these into marks.
                      </p>
                      <div className="mt-2">
                        <PracticeBars bars={analysis.practiceBars} pace={analysis.needed} />
                      </div>
                    </>
                  ) : null}
                </div>
              )}
            </div>

            <div className="mt-8 border-t pt-8">
              <h3 className="text-base font-bold">Topics that need work</h3>
              {analysis.topics.length > 0 ? (
                <ul className="mt-2 divide-y">
                  {analysis.topics.map((t) => (
                    <li key={`${t.course}-${t.topic}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
                      <span className="min-w-0">
                        <span className="font-semibold">{t.topic}</span>
                        <span className="block text-sm text-muted-foreground">
                          {t.subject} · <span className="font-bold tabular-nums text-foreground">{t.right}</span> of{" "}
                          <span className="tabular-nums">{t.answered}</span> right
                        </span>
                      </span>
                      <button type="button" className={textLink} onClick={() => onAskTutor(t.subject, t.topic)}>
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        Learn it with the AI tutor<span className="sr-only">: {t.topic}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 max-w-prose text-pretty text-sm text-muted-foreground">
                  {analysis.studyNextTopic
                    ? `No other topic is below ${STRONG_TOPIC_PERCENT}% right.`
                    : `No topic is below ${STRONG_TOPIC_PERCENT}% right.`}{" "}
                  A topic is measured after 6 answers to questions in it.
                </p>
              )}
            </div>
          </>
        );
      })()
    )}
  </section>
);

export default PerformanceAnalysis;
