import { useCallback, useRef } from "react";
import { Check } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/core/ui/cn";
import { CLOSE_TARGET, FOCUS_RING, OVERLAY_MOTION, PRESSABLE, PRIMARY_ACTION, SECONDARY_ACTION } from "@/core/ui/styles";
import { useSubscriptionPlans } from "../hooks/useSubscriptionPlans";
import { describeUpgrade, type CustomTestOverage, type UpgradeReason } from "../service/upgradeService";
import type { Entitlements } from "../types/subscriptionTypes";

const primaryButton = cn(
  "inline-flex min-h-12 w-full items-center justify-center rounded-xl px-5 text-center text-base font-semibold",
  PRESSABLE,
  PRIMARY_ACTION,
  FOCUS_RING,
);
const secondaryButton = cn(
  "inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 text-center text-sm font-semibold",
  PRESSABLE,
  SECONDARY_ACTION,
  FOCUS_RING,
);
const textButton = cn(
  "inline-flex min-h-11 items-center justify-center rounded-xl px-3 text-sm font-semibold text-muted-foreground hover:text-foreground",
  FOCUS_RING,
);

export interface UpgradeFreeWay {
  label: string;
  onSelect: () => void;
}

export interface UpgradeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason: UpgradeReason;
  /** The student's plan and usage; null only if it couldn't load. */
  entitlements: Entitlements | null;
  /** What they set up, quoted back: "Practice exam · …" or their question. Left out while they are still picking. */
  intent?: string;
  /** A custom test over the free set: which subject, and how many questions it asked for. */
  overage?: CustomTestOverage | null;
  /** The topic they pressed Practise on, e.g. "Algebra". */
  topic?: string;
  /** A free way to carry on now, when there is one. */
  freeWay?: UpgradeFreeWay | null;
  onCloseAutoFocus?: (event: Event) => void;
}

/** "Ready to start" for a test the plan unlocks; "You set up" when nothing above lifts the limit. */
const intentLabel = (reason: UpgradeReason, hasOffer: boolean) =>
  reason === "tutor" ? "Your question" : hasOffer ? "Ready to start" : "You set up";

const ModalBody = ({ reason, entitlements, intent, overage, topic, freeWay, onClose }: Omit<UpgradeModalProps, "open" | "onOpenChange" | "onCloseAutoFocus"> & { onClose: () => void }) => {
  const { plans, isLoading, error } = useSubscriptionPlans();
  // The heading takes focus the moment it appears (after the plans load), so reading starts at why
  const focusOnMount = useCallback((heading: HTMLHeadingElement | null) => heading?.focus(), []);

  if (isLoading) {
    return (
      <div aria-busy="true">
        <DialogTitle className="sr-only">Loading your options</DialogTitle>
        <DialogDescription className="sr-only">One moment.</DialogDescription>
        <span className="block h-8 w-3/4 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <span className="mt-3 block h-5 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <span className="mt-8 block h-40 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
      </div>
    );
  }

  const copy = entitlements ? describeUpgrade({ reason, entitlements, plans, overage, topic }) : null;
  // The plans or the plan couldn't load: say so plainly, and offer the plans page
  if (!copy || (error && !copy.offer)) {
    return (
      <>
        <DialogTitle ref={focusOnMount} tabIndex={-1} className="pr-10 text-xl font-extrabold tracking-[-0.02em] text-balance outline-none sm:text-2xl">{reason === "topic" ? "Practice by topic needs a paid plan" : "You've reached your plan's limit"}</DialogTitle>
        <DialogDescription className="mt-2 text-pretty text-[15px] leading-relaxed text-muted-foreground">
          We couldn't load the plans just now. You can see them on the plans page.
        </DialogDescription>
        <Link to="/upgrade" className={cn(primaryButton, "mt-6")}>
          See plans
        </Link>
        {freeWay && (
          <button type="button" onClick={freeWay.onSelect} className={cn(secondaryButton, "mt-4")}>
            {freeWay.label}
          </button>
        )}
      </>
    );
  }

  const { heading, description, offer, alternative } = copy;

  return (
    <>
      <DialogTitle ref={focusOnMount} tabIndex={-1} className="pr-10 text-xl font-extrabold tracking-[-0.02em] text-balance outline-none sm:text-2xl">
        {heading}
      </DialogTitle>
      <DialogDescription className="mt-2 text-pretty text-[15px] leading-relaxed text-muted-foreground">{description}</DialogDescription>

      {intent && (
        <div className="mt-5 border-l-2 border-brand-orange pl-4">
          <p className="text-sm text-muted-foreground">{intentLabel(reason, Boolean(offer))}</p>
          <p className="mt-0.5 break-words text-pretty text-[15px] font-semibold">{intent}</p>
        </div>
      )}

      {offer ? (
        <>
          <div className="mt-6 border-t pt-5">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-extrabold tracking-[-0.02em] tabular-nums">{offer.plan.formattedPrice}</span>
              <span className="text-sm text-muted-foreground">{offer.plan.billingNote}</span>
            </p>
            <ul className="mt-4 space-y-2.5" aria-label={`What ${offer.plan.name} gives you`}>
              {offer.lines.map((line, index) => (
                <li key={line} className="flex gap-3 text-[15px]">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand-text" aria-hidden="true" />
                  <span className={cn(index === 0 && "font-semibold")}>{line}</span>
                </li>
              ))}
            </ul>
          </div>
          <Link to={offer.href} className={cn(primaryButton, "mt-6")}>
            {offer.actionLabel}
          </Link>
          {alternative && (
            <Link to={alternative.href} className={cn(secondaryButton, "mt-3")}>
              {alternative.label}
            </Link>
          )}
          {freeWay && (
            <button type="button" onClick={freeWay.onSelect} className={cn(secondaryButton, "mt-4")}>
              {freeWay.label}
            </button>
          )}
        </>
      ) : (
        // The top plan: nothing to sell, only the free way on
        <>
          {freeWay && (
            <button type="button" onClick={freeWay.onSelect} className={cn(primaryButton, "mt-6")}>
              {freeWay.label}
            </button>
          )}
          <div className="mt-2 flex justify-center">
            <button type="button" onClick={onClose} className={textButton}>
              Close
            </button>
          </div>
        </>
      )}
    </>
  );
};

/**
 * Opens at the moment a limit stops the student: it quotes back what they set up (if they have), says why and when the limit lifts, and offers the next plan up. Paying happens on the
 * plans page (the button goes there with the plan picked); the X, Esc or a click outside closes it,
 * and there's a free way on where one exists. Centred on desktop, a bottom sheet on a phone.
 */
const UpgradeModal = ({ open, onOpenChange, onCloseAutoFocus, ...body }: UpgradeModalProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={contentRef}
        // Focus starts on the heading, never the pay button: a second Enter must not leave the page
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          contentRef.current?.focus();
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        className={cn(
          "fasiti-theme block max-h-[calc(100dvh-1rem)] w-full max-w-md overflow-y-auto overflow-x-hidden rounded-2xl border bg-card p-6 text-foreground shadow-soft sm:rounded-2xl",
          // Phone: a sheet from the bottom, in thumb reach, with the page still visible above
          "max-sm:bottom-0 max-sm:top-auto max-sm:max-h-[92dvh] max-sm:translate-y-0 max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-5 max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))] max-sm:data-[state=open]:slide-in-from-bottom-8 max-sm:data-[state=open]:slide-in-from-top-0",
          OVERLAY_MOTION,
        )}
        closeClassName={CLOSE_TARGET}
      >
        <span aria-hidden="true" className="mx-auto -mt-2 mb-4 block h-1 w-10 rounded-full bg-border sm:hidden" />
        <ModalBody {...body} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
};

export default UpgradeModal;
