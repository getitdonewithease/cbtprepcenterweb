import { useMemo } from "react";
import { formatYearMonthDay, useDailyChallengeStreak } from "@/features/daily-challenge";
import { useDashboard } from "./useDashboard";
import {
  buildLedger,
  buildScoreSummary,
  hasTakenExam,
  mondayOffset,
  monthTotal,
  pickStudyFocus,
} from "../service/dashboardSummaryService";
import { buildPerformanceAnalysis, weakestPracticeSubject } from "../service/performanceAnalysisService";

/**
 * The dashboard's view model: raw dashboard and daily-challenge data passed through the
 * summary rules. Each section keeps its own loading and error state.
 */
export const useDashboardSummary = () => {
  const dashboard = useDashboard();
  const month = useDailyChallengeStreak();

  const courses = useMemo(() => dashboard.user?.courses ?? [], [dashboard.user]);

  const score = useMemo(
    () => buildScoreSummary(courses, dashboard.cards, dashboard.recentTests, dashboard.user?.targetScore),
    [courses, dashboard.cards, dashboard.recentTests, dashboard.user?.targetScore],
  );
  const examTaken = hasTakenExam(dashboard.cards, dashboard.recentTests);

  const focus = useMemo(
    () =>
      pickStudyFocus(
        courses,
        dashboard.subjectsPerformance,
        dashboard.topicConfidences,
        examTaken ? null : weakestPracticeSubject(courses, dashboard.recentTests),
      ),
    [courses, dashboard.subjectsPerformance, dashboard.topicConfidences, dashboard.recentTests, examTaken],
  );

  const analysis = useMemo(
    () =>
      buildPerformanceAnalysis(
        courses,
        dashboard.cards,
        dashboard.recentTests,
        dashboard.topicConfidences,
        focus.kind === "topic" ? focus.topicId : undefined,
      ),
    [courses, dashboard.cards, dashboard.recentTests, dashboard.topicConfidences, focus],
  );

  const ledger = useMemo(() => buildLedger(dashboard.recentTests), [dashboard.recentTests]);
  const totals = useMemo(() => monthTotal(month.calendarDays), [month.calendarDays]);
  const testDates = useMemo(
    () => new Set(dashboard.recentTests.map((t) => formatYearMonthDay(new Date(t.dateTaken)))),
    [dashboard.recentTests],
  );

  // Null is an answer too: the API looked and there is no exam yet
  const apiSentExam = dashboard.cards?.latestExam !== undefined;

  return {
    user: dashboard.user,
    userLoading: dashboard.userLoading,
    userError: dashboard.userError,
    score,
    scoreLoading: dashboard.cardsLoading || (!apiSentExam && dashboard.recentTestsLoading),
    // Recent tests can still show an exam when the cards fail, but can't prove there is none
    scoreError:
      apiSentExam || score.kind === "full-test" ? "" : dashboard.cardsError || dashboard.recentTestsError,
    focus,
    focusLoading:
      dashboard.subjectsPerformanceLoading || dashboard.topicConfidencesLoading || dashboard.recentTestsLoading ||
      dashboard.cardsLoading,
    analysis,
    analysisLoading: dashboard.cardsLoading || dashboard.recentTestsLoading || dashboard.topicConfidencesLoading,
    // Either source alone still gives findings; only both failing is an error
    analysisError: dashboard.cardsError && dashboard.recentTestsError ? dashboard.cardsError : "",
    ledger,
    ledgerLoading: dashboard.recentTestsLoading,
    ledgerError: dashboard.recentTestsError,
    month: {
      label: month.monthLabel,
      days: month.calendarDays,
      offset: mondayOffset(month.startOffset),
      totals,
      testDates,
      currentStreak: month.currentStreak,
      longestStreak: month.longestStreak,
      loading: month.loading,
      error: month.error,
      retry: month.refetch,
      canGoNext: month.canGoNext,
      goToPrevMonth: month.goToPrevMonth,
      goToNextMonth: month.goToNextMonth,
    },
  };
};
