import { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { ReviewView, outcomeOf, type ReviewQuestion } from "@/features/practice";
import { useDailyChallengeReview } from "../hooks/useDailyChallengeReview";
import { useStreakMoment } from "../hooks/useStreakMoment";
import StreakDialog from "./StreakDialog";

/**
 * The daily challenge review: loads one day's answers and shows them in the shared review
 * view (the same page as a test review). A fresh, on-time finish opens the streak dialog over it.
 */

const formatDay = (dateString?: string): string => {
  if (!dateString) return "";
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime())
    ? dateString
    : date.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
};

export const DailyChallengeReviewPage = () => {
  const { date } = useParams<{ date: string }>();
  const location = useLocation();
  const locationState = location.state as { showStreakModal?: boolean; streakCount?: number } | null;
  const [showStreakModal, setShowStreakModal] = useState(false);
  // Only a count the submission actually returned; without one there is no streak moment
  const [streakCount] = useState<number | null>(() =>
    locationState?.showStreakModal && typeof locationState.streakCount === "number" && locationState.streakCount > 0 ? locationState.streakCount : null,
  );

  const { questions, isLateCompletion, loading, error, notFound, refetch, openSolution } = useDailyChallengeReview(date);
  const streakMoment = useStreakMoment(date, streakCount);

  // The streak dialog shows once, shortly after a just-finished challenge's review appears
  useEffect(() => {
    if (!loading && !error && streakMoment) {
      window.history.replaceState({}, document.title);
      const timer = setTimeout(() => setShowStreakModal(true), 400);
      return () => clearTimeout(timer);
    }
  }, [loading, error, streakMoment]);

  const mappedQuestions: ReviewQuestion[] = useMemo(
    () =>
      questions.map((q) => {
        const correctIndex = q.options.findIndex((opt) => opt.isCorrect);
        const chosenIndex = q.chosenOption ? q.options.findIndex((opt) => opt.label === q.chosenOption) : -1;
        return {
          id: q.questionId,
          subject: q.subjectName || "Daily challenge",
          text: q.questionContent,
          section: q.section ?? undefined,
          imageUrl: q.imageUrl ?? undefined,
          options: q.options.map((opt) => opt.content ?? ""),
          optionAlphas: q.options.map((opt) => opt.label),
          optionImages: q.options.map((opt) => opt.imageUrl ?? undefined),
          // No correct option in the data: leave it unmarked rather than guess A
          correctAnswer: correctIndex >= 0 ? correctIndex : undefined,
          userAnswer: chosenIndex >= 0 ? chosenIndex : undefined,
          isCorrect: q.isChosenOptionCorrect,
          solution: q.solution ?? undefined,
          hasSolution: q.hasSolution,
        };
      }),
    [questions],
  );

  const day = formatDay(date);
  const right = mappedQuestions.filter((q) => outcomeOf(q) === "right").length;

  return (
    <>
      <ReviewView
        title="Daily challenge review"
        status={loading ? "loading" : error ? "error" : "ready"}
        questions={mappedQuestions}
        detail={day ? `Daily challenge, ${day}${isLateCompletion ? " · done late" : ""}` : undefined}
        back={{ to: "/dashboard", label: "Dashboard" }}
        onRetry={refetch}
        openSolution={openSolution}
        emptyMessage={
          notFound
            ? `You haven't finished the daily challenge for ${day || "this day"}, so there is nothing to review yet.`
            : `There are no answers to review for ${day || "this day"}.`
        }
        emptyAction={notFound && date ? { to: `/daily-challenge/${date}`, label: "Do this challenge" } : undefined}
        overlay={(showMissed) =>
          streakMoment && (
            <StreakDialog
              open={showStreakModal}
              onOpenChange={setShowStreakModal}
              moment={streakMoment}
              right={right}
              total={mappedQuestions.length}
              onReview={showMissed}
            />
          )
        }
      />
    </>
  );
};

export default DailyChallengeReviewPage;
