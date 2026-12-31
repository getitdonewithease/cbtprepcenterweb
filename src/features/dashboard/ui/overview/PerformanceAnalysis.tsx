import type { ReactNode } from "react";
import { Gauge, Sparkles } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { STRONG_TOPIC_PERCENT, UTME_MAX } from "../../service/dashboardSummaryService";
import {
  EXAM_SECONDS_PER_QUESTION,
  type Pace,
  type PerformanceAnalysis as Analysis,
  type PracticeBar,
} from "../../service/performanceAnalysisService";
import { Change, SECTION, SectionError, SectionHeading, Skeleton, textLink } from "./sheetParts";

/**
 * "Your performance" (approved 2026-12-31): figures, not sentences. Average, best and change
 * come with the second practice exam; before the first, correct answers per subject. Scores
 * over time live on the test history page. No boxes: figures divided by hairlines.
 */

interface PerformanceAnalysisProps {
  analysis: Analysis;
  isLoading: boolean;
  error: string;
  onAskTutor: (subject: string, topic?: string) => void;
}

type ReadyAnalysis = Extract<Analysis, { kind: "ready" }>;

const plural = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

const Unit = ({ children }: { children: ReactNode }) => (
  <span className="ml-0.5 text-base font-semibold tracking-normal text-muted-foreground"> {children}</span>
);

const Figure = ({ label, value, note, className }: { label: string; value: ReactNode; note?: ReactNode; className?: string }) => (
  <div className={cn("flex flex-col border-t py-4 xl:border-l xl:border-t-0 xl:py-1 xl:pl-6 xl:first:border-l-0 xl:first:pl-0", className)}>
    <dt className="text-sm font-semibold text-muted-foreground">{label}</dt>
    <dd className="mt-1 whitespace-nowrap text-3xl font-extrabold leading-tight tracking-[-0.03em] tabular-nums">{value}</dd>
    {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
  </div>
);

const PACE_FLAG = { slow: "Too slow", fast: "Too fast" } as const;
const PACE_SOURCE = { exams: "In practice exams", custom: "In custom tests" } as const;

const PaceNote = ({ pace }: { pace: Pace }) => (
  <>
    <span className="flex flex-wrap items-center gap-x-3">
      UTME: {EXAM_SECONDS_PER_QUESTION} sec
      {pace.flag && (
        <span className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-brand-text">
          <Gauge className="h-4 w-4" aria-hidden="true" />
          {PACE_FLAG[pace.flag]}
        </span>
      )}
    </span>
    {pace.source && <span className="block">{PACE_SOURCE[pace.source]}</span>}
  </>
);

const Figures = ({ scores, accuracy, pace }: Pick<ReadyAnalysis, "scores" | "accuracy" | "pace">) => (
  <dl className={cn("mt-5 grid grid-cols-2 gap-x-6", scores ? "sm:grid-cols-3 xl:grid-cols-5" : "max-w-2xl")}>
    {scores && (
      <>
        <Figure label="Average score" value={<>{scores.average}<Unit>/ {UTME_MAX}</Unit></>} />
        <Figure label="Best score" value={<>{scores.best}<Unit>/ {UTME_MAX}</Unit></>} />
        <Figure
          label="Since last exam"
          className="col-span-2 sm:col-span-1"
          value={
            <>
              <Change value={scores.change} className="font-extrabold" />
              {scores.change !== 0 && <Unit>{Math.abs(scores.change) === 1 ? "mark" : "marks"}</Unit>}
            </>
          }
        />
      </>
    )}
    {accuracy !== null && <Figure label="Correct answers" value={`${accuracy}%`} />}
    {pace && <Figure label="Time per question" value={<>{pace.seconds}<Unit>sec</Unit></>} note={<PaceNote pace={pace} />} />}
  </dl>
);

/** Striped: a share right in custom tests, not a mark out of 100 like the solid bars above. */
const PracticeBars = ({ bars }: { bars: PracticeBar[] }) => (
  <table className="mt-2 w-full text-sm">
    <caption className="sr-only">Correct answers in custom tests, per subject</caption>
    <tbody>
      {bars.map((bar) => (
        <tr key={bar.course} className="border-t first:border-t-0">
          <th scope="row" className="w-[40%] py-3 pr-3 text-left font-semibold">
            {bar.label}
          </th>
          {bar.percent === null ? (
            <td colSpan={2} className="py-3 text-right text-muted-foreground">
              No tests yet
            </td>
          ) : (
            <>
              <td className="py-3" aria-hidden="true">
                <span className="block h-2.5 rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--brand-orange))_0_4px,hsl(var(--brand-orange)/0.45)_4px_8px)]"
                    style={{ width: `${Math.min(bar.percent, 100)}%` }}
                  />
                </span>
              </td>
              <td className="w-16 py-3 pl-3 text-right text-base font-extrabold tabular-nums">{bar.percent}%</td>
            </>
          )}
        </tr>
      ))}
    </tbody>
  </table>
);

const WeakTopics = ({ analysis, onAskTutor }: { analysis: ReadyAnalysis; onAskTutor: PerformanceAnalysisProps["onAskTutor"] }) => (
  <div className="mt-6 border-t pt-6">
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
);

const PerformanceAnalysis = ({ analysis, isLoading, error, onAskTutor }: PerformanceAnalysisProps) => (
  <section aria-labelledby="analysis-heading" className={SECTION}>
    <SectionHeading id="analysis-heading">Your performance</SectionHeading>

    {isLoading ? (
      <div aria-busy="true" aria-label="Loading your results" className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={cn("space-y-2", i === 2 && "col-span-2 sm:col-span-1")}>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-28" />
          </div>
        ))}
      </div>
    ) : error ? (
      <SectionError message="We couldn't load your results. Your answers are safe; reload the page to try again." />
    ) : analysis.kind === "none" ? (
      <p className="mt-3 max-w-prose text-pretty text-muted-foreground">
        Your scores, correct answers and time per question appear here after your first test.
      </p>
    ) : (
      <>
        <p className="mt-1 text-sm text-muted-foreground">
          {plural(analysis.testsCompleted, "test")}
          {analysis.examsCompleted > 0 && `, ${plural(analysis.examsCompleted, "practice exam")}`}
        </p>
        <Figures scores={analysis.scores} accuracy={analysis.accuracy} pace={analysis.pace} />
        {analysis.practiceBars && (
          <div className="mt-6 border-t pt-6">
            <h3 className="text-base font-bold">Correct answers by subject</h3>
            <PracticeBars bars={analysis.practiceBars} />
          </div>
        )}
        <WeakTopics analysis={analysis} onAskTutor={onAskTutor} />
      </>
    )}
  </section>
);

export default PerformanceAnalysis;
