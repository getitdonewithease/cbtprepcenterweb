import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion, useReducedMotion } from "framer-motion";
import { Check, X } from "lucide-react";
import { cn } from "@/core/ui/cn";
import { FOCUS_RING, PRESSABLE, PRIMARY_ACTION } from "@/core/ui/styles";
import type { StreakDay, StreakMoment } from "../types/dailyChallengeTypes";

/**
 * The moment after finishing today's daily challenge (design picked 2026-12-01: a calm dialog
 * with a simple flame). It praises showing up in plain words, shows the real last seven days
 * and today's score, and makes the next step the main button. A bottom sheet on phones, like
 * the test screen's dialogs; closable from the first frame; focus starts on the next step.
 * One moment of about half a second (the count steps up, today fills), settled under reduced motion.
 */

const EASE = [0.16, 1, 0.3, 1] as const;
const DELAY = 0.15;

const PANEL =
  "fasiti-theme fixed inset-x-0 bottom-0 z-50 max-h-[90dvh] overflow-y-auto rounded-t-2xl bg-card px-5 pb-6 pt-5 text-center text-foreground shadow-soft outline-none sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[min(26rem,94vw)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:px-7 sm:pb-7 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 sm:data-[state=open]:slide-in-from-bottom-2 data-[state=open]:duration-200 motion-reduce:animate-none";

const BUTTON = "inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold";

/** A flat flame in brand orange, its inner tongue cut out in the card colour. */
const Flame = () => {
  const reduce = useReducedMotion();
  return (
    <motion.svg
      viewBox="0 0 48 64"
      aria-hidden="true"
      className="mx-auto mt-2 h-14 w-auto"
      initial={reduce ? false : { opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3, ease: EASE }}
    >
      <path
        className="fill-brand-orange"
        d="M24 2c1.2 9.6 13 15.4 16.6 28.2C44 42.4 38 61 24 62 10 61 4 46 6.6 34c1.4-6.6 6-10.6 7.4-16.6 3 3 4 6.6 4 10 2.8-7.4 5-15.6 6-25.4Z"
      />
      <path className="fill-card" d="M24 34c1 5.2 7 8.4 7 15.2 0 5.6-3.2 8.8-7 8.8s-7-3.2-7-8.8c0-5.4 6-9 7-15.2Z" />
    </motion.svg>
  );
};

/** The count steps from yesterday's to today's. A first day or a restart just shows 1. */
const StreakNumber = ({ streak }: { streak: number }) => {
  const reduce = useReducedMotion();
  const rolls = !reduce && streak > 1;
  const [stepped, setStepped] = useState(!rolls);
  useEffect(() => {
    if (!rolls) return;
    setStepped(false);
    const timer = setTimeout(() => setStepped(true), DELAY * 1000);
    return () => clearTimeout(timer);
  }, [rolls, streak]);
  return (
    <span className="block h-[1em] overflow-hidden text-6xl font-extrabold leading-none tracking-[-0.03em] tabular-nums" aria-hidden="true">
      {rolls ? (
        <span className={cn("block transition-transform duration-500 ease-soft-out", stepped ? "-translate-y-1/2" : "translate-y-0")}>
          <span className="block h-[1em]">{streak - 1}</span>
          <span className="block h-[1em]">{streak}</span>
        </span>
      ) : (
        <span className="block h-[1em]">{streak}</span>
      )}
    </span>
  );
};

/** What the student did, in plain words, and why to come back. Never "extended" for a day that started something. */
const streakLine = ({ streak, best, restarted }: StreakMoment) => {
  const next = `Come back tomorrow to make it ${streak + 1}.`;
  if (restarted) return `You showed up today, so a new streak starts. Your best is ${best} days. ${next}`;
  if (streak === 1) return `You showed up today, so your streak starts. ${next}`;
  if (streak === best && streak >= 3) return `You showed up again: your longest streak yet. ${next}`;
  return `You showed up again. ${next}`;
};

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STATE_WORDS: Record<StreakDay["state"], string> = {
  done: "done",
  late: "done late, not counted",
  missed: "missed",
  none: "no challenge done",
};

const dayParts = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = WEEKDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { weekday, label: `${weekday} ${d} ${MONTH[m - 1]}` };
};

/** The last seven days from the history. Each state has its own mark, not only a colour. */
const WeekStrip = ({ week }: { week: StreakDay[] }) => {
  const reduce = useReducedMotion();
  return (
    <ol aria-label="Your last 7 days" className="mt-5 flex justify-center gap-1.5">
      {week.map((day, i) => {
        const { weekday, label } = dayParts(day.date);
        const today = i === week.length - 1;
        const done = day.state === "done";
        const mark = (
          <span
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full",
              today && done && "bg-primary text-primary-foreground",
              !today && done && "bg-brand-orange/15 text-brand-text",
              day.state === "late" && "border border-brand-orange/50 text-muted-foreground",
              day.state === "missed" && "border border-dashed border-muted-foreground/60",
              day.state === "none" && "bg-muted",
            )}
          >
            {(done || day.state === "late") && <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
          </span>
        );
        return (
          <li key={day.date} className="flex w-9 flex-col items-center gap-1">
            {today && !reduce ? (
              <motion.span initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.4, delay: DELAY + 0.1, ease: EASE }}>
                {mark}
              </motion.span>
            ) : (
              mark
            )}
            <span className={cn("text-xs", today ? "font-bold text-foreground" : "text-muted-foreground")} aria-hidden="true">
              {today ? "Today" : weekday}
            </span>
            <span className="sr-only">
              {today ? "Today" : label}, {STATE_WORDS[day.state]}
            </span>
          </li>
        );
      })}
    </ol>
  );
};

interface StreakDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moment: StreakMoment;
  right: number;
  total: number;
  /** The next step: the questions missed, or all answers when everything was right. */
  onReview: () => void;
}

const StreakDialog = ({ open, onOpenChange, moment, right, total, onReview }: StreakDialogProps) => {
  const primaryRef = useRef<HTMLButtonElement>(null);
  const missed = total - right;
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          className={PANEL}
          onOpenAutoFocus={(event: Event) => {
            event.preventDefault();
            primaryRef.current?.focus();
          }}
        >
          <Dialog.Close
            aria-label="Close"
            className={cn("absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground", FOCUS_RING)}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Dialog.Close>

          <Flame />
          <Dialog.Title className="mt-4 flex flex-col items-center">
            <StreakNumber streak={moment.streak} />
            <span className="mt-1 text-base font-semibold text-muted-foreground">
              <span className="sr-only">{moment.streak} </span>
              {moment.streak === 1 ? "day" : "days in a row"}
            </span>
          </Dialog.Title>
          <Dialog.Description className="mx-auto mt-3 max-w-[30ch] text-pretty text-[15px] leading-6">{streakLine(moment)}</Dialog.Description>

          {moment.week.length > 0 && <WeekStrip week={moment.week} />}

          {total > 0 && (
            <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
              Today: {right} of {total} right.
            </p>
          )}
          <div className="mt-4 flex flex-col gap-2">
            <button
              ref={primaryRef}
              type="button"
              onClick={() => {
                onOpenChange(false);
                // Everything right: the answers are already the page under the dialog
                if (missed > 0) onReview();
              }}
              className={cn(BUTTON, PRIMARY_ACTION, PRESSABLE, FOCUS_RING)}
            >
              {missed > 0 ? `Go through the ${missed} you missed` : "See your answers"}
            </button>
            <Dialog.Close className={cn(BUTTON, "text-muted-foreground hover:bg-muted hover:text-foreground", PRESSABLE, FOCUS_RING)}>Close</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default StreakDialog;
