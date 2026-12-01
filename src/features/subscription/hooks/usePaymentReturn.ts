import { useCallback, useEffect, useRef, useState } from "react";
import { subscriptionService } from "../service/subscriptionService";
import type { PaymentOutcome } from "../types/subscriptionTypes";

const RECHECK_MS = 5000;
const MAX_CHECKS = 24; // about two minutes

/**
 * Checks the payment Paystack sent the candidate back from. While Paystack is still confirming
 * (a transfer or USSD can take a while) it checks again by itself, then leaves a button.
 * `onReceived` runs once, so the app can load the new plan.
 */
export const usePaymentReturn = (reference: string | null, onReceived: () => void) => {
  const [outcome, setOutcome] = useState<PaymentOutcome>(reference ? { status: "checking" } : { status: "missing" });
  const checks = useRef(0);
  const notified = useRef(false);
  const receivedRef = useRef(onReceived);
  useEffect(() => {
    receivedRef.current = onReceived;
  }, [onReceived]);

  const check = useCallback(async () => {
    if (!reference) return;
    checks.current += 1;
    try {
      const next = await subscriptionService.checkPayment(reference);
      setOutcome(next);
      if (next.status === "received" && !notified.current) {
        notified.current = true;
        receivedRef.current();
      }
    } catch {
      setOutcome({ status: "error" });
    }
  }, [reference]);

  useEffect(() => {
    void check();
  }, [check]);

  useEffect(() => {
    if (outcome.status !== "confirming" || checks.current >= MAX_CHECKS) return;
    const timer = setTimeout(() => void check(), RECHECK_MS);
    return () => clearTimeout(timer);
  }, [outcome, check]);

  const checkAgain = useCallback(() => {
    checks.current = 0;
    setOutcome({ status: "checking" });
    void check();
  }, [check]);

  return { outcome, checkAgain };
};
