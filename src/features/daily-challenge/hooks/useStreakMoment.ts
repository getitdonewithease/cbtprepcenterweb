import { useEffect, useState } from "react";
import { dailyChallengeService } from "../service/dailyChallengeService";
import type { StreakMoment } from "../types/dailyChallengeTypes";

/**
 * Loads the streak moment once a fresh finish gives a count. If the history can't load, the
 * moment still has the count (and no week row) rather than invented days.
 */
export const useStreakMoment = (today: string | undefined, streak: number | null): StreakMoment | null => {
  const [moment, setMoment] = useState<StreakMoment | null>(null);

  useEffect(() => {
    if (!today || !streak) return;
    let live = true;
    dailyChallengeService
      .getStreakMoment(today, streak)
      .then((value) => live && setMoment(value))
      .catch(() => live && setMoment({ streak, best: streak, restarted: false, week: [] }));
    return () => {
      live = false;
    };
  }, [today, streak]);

  return moment;
};
