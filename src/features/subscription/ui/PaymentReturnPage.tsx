import { Link, useSearchParams } from "react-router-dom";
import { CircleCheck, Clock, Loader2 } from "lucide-react";
import { useUserContext } from "@/features/dashboard";
import { primaryButton, secondaryButton } from "@/features/practice";
import { usePaymentReturn } from "../hooks/usePaymentReturn";
import PlansShell from "./PlansShell";

/**
 * Where Paystack's callback lands (set on the Paystack dashboard), with ?reference=... (or
 * ?trxref=...). Checks the payment with the API and says what happened, in plain words:
 * received, still confirming (checks again by itself), or not completed. Never invites a
 * second payment while one may still be confirming.
 */

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** One payment gives 30 days from when it was paid. */
const until = (paidAt: string | null) => {
  const start = paidAt ? new Date(paidAt) : new Date();
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(start);
  end.setDate(end.getDate() + 30);
  return `${end.getDate()} ${MONTH[end.getMonth()]} ${end.getFullYear()}`;
};

const PaymentReturnPage = () => {
  const [params] = useSearchParams();
  const reference = params.get("reference") || params.get("trxref");
  const { user, refetchUser } = useUserContext();
  const { outcome, checkAgain } = usePaymentReturn(reference, () => void refetchUser());

  let body;
  switch (outcome.status) {
    case "checking":
      body = (
        <div role="status" className="flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          Checking your payment with Paystack…
        </div>
      );
      break;
    case "received": {
      const plan = user?.planName && user.planName.trim().toLowerCase() !== "free" ? user.planName : null;
      const end = until(outcome.paidAt);
      body = (
        <div role="status">
          <CircleCheck className="h-10 w-10 text-brand-text" aria-hidden="true" />
          <h2 className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">Payment received.{plan ? ` You're on ${plan}.` : ""}</h2>
          <p className="mt-2 text-pretty text-muted-foreground">
            Paid once{end ? `, for 30 days until ${end}` : ", for 30 days"}. Nothing renews: after that you're back on Free unless you pay again.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/dashboard" className={primaryButton()}>
              Back to your dashboard
            </Link>
            <Link to="/test-history" className={secondaryButton()}>
              Review a test with the AI Tutor
            </Link>
          </div>
        </div>
      );
      break;
    }
    case "confirming":
      body = (
        <div role="status">
          <Clock className="h-10 w-10 text-brand-text" aria-hidden="true" />
          <h2 className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">Paystack is still confirming your payment</h2>
          <p className="mt-2 text-pretty text-muted-foreground">
            A bank transfer or USSD can take a little longer than a card. This page checks again by itself. Please don't pay a second time.
          </p>
          <button type="button" onClick={checkAgain} className={secondaryButton("mt-6")}>
            Check again
          </button>
        </div>
      );
      break;
    case "failed":
      body = (
        <div role="alert">
          <h2 className="text-2xl font-extrabold tracking-[-0.02em]">The payment didn't go through</h2>
          <p className="mt-2 text-pretty text-muted-foreground">
            Paystack didn't confirm a payment, so your plan hasn't changed. You can try again with a card, a bank transfer or USSD.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/upgrage" className={primaryButton()}>
              See the plans again
            </Link>
            <Link to="/dashboard" className={secondaryButton()}>
              Back to your dashboard
            </Link>
          </div>
        </div>
      );
      break;
    case "missing":
      body = (
        <div role="alert">
          <h2 className="text-2xl font-extrabold tracking-[-0.02em]">There's no payment to check here</h2>
          <p className="mt-2 text-pretty text-muted-foreground">This page opens when Paystack sends you back after paying.</p>
          <Link to="/upgrage" className={secondaryButton("mt-6")}>
            See the plans
          </Link>
        </div>
      );
      break;
    default:
      body = (
        <div role="alert">
          <h2 className="text-2xl font-extrabold tracking-[-0.02em]">We couldn't check your payment</h2>
          <p className="mt-2 text-pretty text-muted-foreground">
            Check your connection and try again. If Paystack took the money, your plan will still be updated; please don't pay a second time.
          </p>
          <button type="button" onClick={checkAgain} className={secondaryButton("mt-6")}>
            Try again
          </button>
        </div>
      );
  }

  return (
    <PlansShell title="Your payment">
      <div className="mx-auto mt-10 max-w-xl">{body}</div>
    </PlansShell>
  );
};

export default PaymentReturnPage;
