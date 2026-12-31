import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppError, getErrorMessage } from "@/core/errors";
import { DAILY_LIMIT_CODE, prepareTest, STANDARD_TEST_LIMIT_CODE, TOPIC_TEST_PLAN_CODE } from "../service/prepareTestService";
import { PrepareTestPayload } from "../types/dashboardTypes";

/**
 * Hook for preparing and starting practice tests.
 * Used by components that need to initiate test sessions.
 */
export const usePrepareTest = () => {
  const [preparing, setPreparing] = useState(false);
  const [cbtSessionId, setCbtSessionId] = useState<string | null>(null);
  const [showPreparedDialog, setShowPreparedDialog] = useState(false);
  const [prepareError, setPrepareError] = useState<string | null>(null);
  /** The test a plan limit stopped: the upgrade modal opens with it, not an error. */
  const [limitReachedFor, setLimitReachedFor] = useState<PrepareTestPayload | null>(null);
  /** Set when the day's questions are used up: New Test reopens with this line above its button. */
  const [dailyLimitMessage, setDailyLimitMessage] = useState<string | null>(null);
  const navigate = useNavigate();
  const latestRequestRef = useRef(0);

  const handlePrepareTest = async (options: PrepareTestPayload) => {
    const requestId = ++latestRequestRef.current;
    const isStale = () => requestId !== latestRequestRef.current;
    setPreparing(true);
    setCbtSessionId(null);
    setPrepareError(null);
    setDailyLimitMessage(null);
    try {
      const sessionId = await prepareTest(options);
      if (isStale()) return;
      setCbtSessionId(sessionId);
      setShowPreparedDialog(true);
    } catch (err) {
      if (isStale()) return;
      if (err instanceof AppError && (err.code === STANDARD_TEST_LIMIT_CODE || err.code === TOPIC_TEST_PLAN_CODE)) {
        setLimitReachedFor(options);
        return;
      }
      if (err instanceof AppError && err.code === DAILY_LIMIT_CODE) {
        setDailyLimitMessage(err.message);
        return;
      }
      // The service only rejects with copy that is safe to show
      setPrepareError(getErrorMessage(err, "We couldn't prepare your questions. Please try again."));
    } finally {
      if (!isStale()) setPreparing(false);
    }
  };

  const handleGoToTest = async () => {
    if (!cbtSessionId) return;
    setPreparing(true);
    setPrepareError(null);
    try {
      setShowPreparedDialog(false);
      navigate(`/practice/summary/${cbtSessionId}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to fetch test configuration";
      setPrepareError(message);
    } finally {
      setPreparing(false);
    }
  };

  const clearLimitReached = useCallback(() => setLimitReachedFor(null), []);

  const clearDailyLimitMessage = useCallback(() => setDailyLimitMessage(null), []);

  const resetPrepareTest = useCallback(() => {
    latestRequestRef.current += 1;
    setPreparing(false);
    setCbtSessionId(null);
    setShowPreparedDialog(false);
    setPrepareError(null);
    setLimitReachedFor(null);
    setDailyLimitMessage(null);
  }, []);

  return {
    preparing,
    cbtSessionId,
    showPreparedDialog,
    prepareError,
    handlePrepareTest,
    handleGoToTest,
    setShowPreparedDialog,
    resetPrepareTest,
    clearPrepareError: () => setPrepareError(null),
    limitReachedFor,
    clearLimitReached,
    dailyLimitMessage,
    clearDailyLimitMessage,
  };
};
