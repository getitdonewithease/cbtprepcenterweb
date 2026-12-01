import { useCallback, useState } from "react";
import { useToast } from "@/components/ui/use-toast";
import { subscriptionService } from "../service/subscriptionService";
import type { SubscriptionPlan } from "../types/subscriptionTypes";

export interface UseSubscriptionPaymentResult {
  /** The plan whose Paystack page is opening; every buy button waits meanwhile. */
  initiatingPlanId: string | null;
  isInitiating: boolean;
  initiatePayment: (plan: SubscriptionPlan) => Promise<void>;
}

/**
 * Sends the candidate straight to Paystack, in the same tab. Paystack's callback (set on the
 * Paystack dashboard) brings them back to the dashboard, and the webhook upgrades the plan.
 * No pop-up to block, and no second tab to lose.
 */
export const useSubscriptionPayment = (): UseSubscriptionPaymentResult => {
  const [initiatingPlanId, setInitiatingPlanId] = useState<string | null>(null);
  const { toast } = useToast();

  const initiatePayment = useCallback(
    async (plan: SubscriptionPlan) => {
      if (plan.isCurrentPlan || plan.price === 0) return;
      setInitiatingPlanId(plan.id);
      try {
        const checkoutUrl = await subscriptionService.initiatePayment(plan);
        if (!checkoutUrl) throw new Error("No checkout address");
        window.location.assign(checkoutUrl);
        // The page is leaving; keep the buttons waiting until it does
      } catch {
        setInitiatingPlanId(null);
        toast({
          title: "We couldn't open Paystack",
          description: "Check your connection and try again. You haven't been charged.",
          variant: "destructive",
        });
      }
    },
    [toast],
  );

  return { initiatingPlanId, isInitiating: Boolean(initiatingPlanId), initiatePayment };
};
