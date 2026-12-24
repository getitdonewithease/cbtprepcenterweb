import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/core/ui/cn";
import {
  CLOSE_TARGET,
  FOCUS_RING,
  OVERLAY_MOTION,
  PRESSABLE,
  PRIMARY_ACTION,
} from "@/core/ui/styles";
import {
  describeFreeQuestionPool,
  UpgradeModal,
  useEntitlements,
  type CustomTestOverage,
  type UpgradeFreeWay,
} from "@/features/subscription";
import { capToFreeSets, describeTestSetup, findFreeSetOverage, totalQuestions } from "../service/testSetupService";
import { PracticeTestType, type PrepareTestPayload } from "../types/dashboardTypes";
import { useStartTest } from "../contexts/StartTestContext";
import { useUserContext } from "../contexts/UserContext";
import NewTestDialog from "./NewTestDialog";

// Dialogs render in a portal, outside the nav, so they need the token wrapper themselves
const DIALOG_CLASS = cn(
  "fasiti-theme max-h-[calc(100dvh-1rem)] max-w-[min(24rem,calc(100%-2rem))] overflow-y-auto rounded-2xl bg-card text-center text-foreground sm:rounded-2xl",
  OVERLAY_MOTION,
);
const ACTION_CLASS = cn(
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-semibold",
  PRESSABLE,
  FOCUS_RING,
);

/** A test a plan limit stopped, kept while the upgrade modal shows (and through its exit). */
interface StoppedTest {
  reason: "standard" | "custom";
  payload: PrepareTestPayload;
  overage: CustomTestOverage | null;
  /** The same custom test cut to the free sets; null when nothing free is left to take. */
  freePayload: PrepareTestPayload | null;
}

const StartTestDialogs = () => {
  const { user } = useUserContext();
  const {
    preparing,
    showPreparedDialog,
    setShowPreparedDialog,
    handleGoToTest,
    isSetupOpen,
    setSetupOpen,
    setupSubject,
    isProgressOpen,
    setProgressOpen,
    startPreparing,
    returnFocus,
    limitReachedFor,
    clearLimitReached,
    dailyLimitMessage,
  } = useStartTest();

  // Reloaded each time the dialog opens, so the count includes a test just started
  const { state: entitlementsState, refresh: refreshEntitlements } = useEntitlements(isSetupOpen);
  const entitlements = entitlementsState.status === "success" ? entitlementsState.entitlements : null;
  const freeQuestionPool = entitlements ? describeFreeQuestionPool(entitlements) : null;

  const [stoppedTest, setStoppedTest] = useState<StoppedTest | null>(null);
  const [isUpgradeOpen, setUpgradeOpen] = useState(false);

  const showUpgrade = (test: StoppedTest) => {
    setStoppedTest(test);
    setUpgradeOpen(true);
  };

  /**
   * The student has set up their test and pressed Prepare Questions. A limit we already know about
   * opens the upgrade modal with their test; anything else goes to the API, which has the last word.
   */
  const handleStart = (payload: PrepareTestPayload) => {
    if (payload.practiceTestType === PracticeTestType.Standard && entitlements?.standardTests?.isUsedUp) {
      showUpgrade({ reason: "standard", payload, overage: null, freePayload: null });
      return;
    }
    if (payload.practiceTestType === PracticeTestType.Custom && freeQuestionPool) {
      const over = findFreeSetOverage(payload, freeQuestionPool.maxBySubject);
      if (over) {
        showUpgrade({
          reason: "custom",
          payload,
          overage: { ...over, totalQuestions: totalQuestions(payload) },
          freePayload: capToFreeSets(payload, freeQuestionPool.maxBySubject),
        });
        return;
      }
    }
    void startPreparing(payload);
  };

  // The API refused a standard test our copy of the plan thought was open: same modal, fresh counts
  useEffect(() => {
    if (!limitReachedFor) return;
    void refreshEntitlements();
    showUpgrade({ reason: "standard", payload: limitReachedFor, overage: null, freePayload: null });
    clearLimitReached();
  }, [limitReachedFor, clearLimitReached, refreshEntitlements]);

  const freeWay: UpgradeFreeWay | null = (() => {
    if (!stoppedTest) return null;
    if (stoppedTest.reason === "standard") {
      return {
        label: "Take a custom test instead",
        onSelect: () => {
          setUpgradeOpen(false);
          setSetupOpen(true);
        },
      };
    }
    const free = stoppedTest.freePayload;
    if (!free) return null;
    const count = totalQuestions(free);
    return {
      label: `Start with ${count} free question${count === 1 ? "" : "s"}`,
      onSelect: () => {
        setUpgradeOpen(false);
        void startPreparing(free);
      },
    };
  })();

  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();
    returnFocus();
  };

  return (
    <>
      <p role="status" className="sr-only">
        {preparing && !isProgressOpen ? "Preparing your test in the background" : ""}
      </p>

      <NewTestDialog
        open={isSetupOpen}
        onOpenChange={setSetupOpen}
        onCloseAutoFocus={handleCloseAutoFocus}
        onStart={handleStart}
        subjects={user?.courses ?? []}
        preselectedSubject={setupSubject}
        notice={dailyLimitMessage}
        canTakeStandardTest={entitlements !== null && !entitlements.standardTests?.isUsedUp}
      />

      {stoppedTest && (
        <UpgradeModal
          open={isUpgradeOpen}
          onOpenChange={setUpgradeOpen}
          onCloseAutoFocus={handleCloseAutoFocus}
          reason={stoppedTest.reason}
          entitlements={entitlements}
          intent={describeTestSetup(stoppedTest.payload)}
          overage={stoppedTest.overage}
          freeWay={freeWay}
        />
      )}

      <Dialog open={preparing && isProgressOpen} onOpenChange={setProgressOpen}>
        <DialogContent
          className={DIALOG_CLASS}
          closeClassName={CLOSE_TARGET}
          onInteractOutside={(event) => event.preventDefault()}
          onCloseAutoFocus={handleCloseAutoFocus}
        >
          <Loader2
            className="mx-auto h-6 w-6 text-brand-text motion-safe:animate-spin"
            aria-hidden="true"
          />
          <DialogTitle>Preparing your test…</DialogTitle>
          <DialogDescription>This takes a few seconds.</DialogDescription>
          <button
            type="button"
            className={cn(ACTION_CLASS, "text-foreground hover:bg-muted active:bg-border")}
            onClick={() => setProgressOpen(false)}
          >
            Continue in background
          </button>
        </DialogContent>
      </Dialog>

      <Dialog open={showPreparedDialog} onOpenChange={setShowPreparedDialog}>
        <DialogContent className={DIALOG_CLASS} closeClassName={CLOSE_TARGET} onCloseAutoFocus={handleCloseAutoFocus}>
          <DialogTitle>Ready to go!</DialogTitle>
          <DialogDescription>Your questions are prepared.</DialogDescription>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              className={cn(ACTION_CLASS, PRIMARY_ACTION)}
              onClick={handleGoToTest}
            >
              Go to test
            </button>
            <button
              type="button"
              className={cn(ACTION_CLASS, "text-foreground hover:bg-muted active:bg-border")}
              onClick={() => setShowPreparedDialog(false)}
            >
              Not now
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default StartTestDialogs;
