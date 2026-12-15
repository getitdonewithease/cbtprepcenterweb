import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorMessage } from "@/core/errors";
import { entitlementsService } from "../service/entitlementsService";
import type { EntitlementsState } from "../types/subscriptionTypes";

/**
 * Loads what the student's plan allows. Loads each time `enabled` turns true (for example when
 * a dialog opens), so counts are fresh after a test starts; `refresh` reloads on demand.
 */
export const useEntitlements = (enabled = true) => {
  const [state, setState] = useState<EntitlementsState>({ status: "loading" });
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    // A refresh keeps the last answer on screen until the new one arrives, so lines don't flicker
    setState((previous) => (previous.status === "success" ? previous : { status: "loading" }));
    try {
      const entitlements = await entitlementsService.getEntitlements();
      if (requestId === latestRequest.current) setState({ status: "success", entitlements });
    } catch (error: unknown) {
      if (requestId === latestRequest.current) {
        setState({ status: "error", message: getErrorMessage(error, "We couldn't load your plan.") });
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void load();
    return () => {
      // A response for a closed dialog is ignored
      latestRequest.current += 1;
    };
  }, [enabled, load]);

  return { state, refresh: load };
};
