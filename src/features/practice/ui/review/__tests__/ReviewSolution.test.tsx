import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/core/errors";
import { entitlementsService, subscriptionApi, type Entitlements, type LimitUsage, type RawPlanDto } from "@/features/subscription";
import { useSolutions } from "../../../hooks/useSolutions";
import { solutionService, type OpenedSolution } from "../../../service/solutionService";
import type { ReviewQuestion } from "../../../types/practiceTypes";
import ReviewSolution from "../ReviewSolution";

const question = (id: string, overrides: Partial<ReviewQuestion> = {}): ReviewQuestion => ({
  id, text: "A question", options: ["1", "2"], correctAnswer: 0, subject: "physics", hasSolution: true, ...overrides,
});

const daily = (used: number, max: number): LimitUsage => ({
  used, max, window: "Day", resetsAt: null, remaining: max - used, isUsedUp: used >= max,
});

const plan = (solutions: LimitUsage | null): Entitlements => ({
  planSlug: "standard", planName: "Standard", isPaid: true, periodEnd: null,
  standardTests: null, aiMessages: null, solutions, freeQuestionCounts: null,
});

// Example numbers only
const rawPlan = (slug: string, price: number, max: number): RawPlanDto => ({
  planId: slug, name: slug, slug, description: "", audience: "", price, interval: "Monthly", features: [],
  limits: { solutions: { max, window: "Day" } },
});
const usedUp = new AppError("More open Tuesday 29 Dec.", "SOLUTION_LIMIT_REACHED");

const Page = ({ questions, index = 0 }: { questions: ReviewQuestion[]; index?: number }) => {
  const solutions = useSolutions(questions);
  return <ReviewSolution question={questions[index]} solutions={solutions} onAskTutor={() => undefined} />;
};

const locked = () => screen.getByRole("button", { name: "Open the solution" });
const open = vi.spyOn(solutionService, "open");
const entitlements = vi.spyOn(entitlementsService, "getEntitlements");

const plans = vi.spyOn(subscriptionApi, "getPlans");

beforeEach(() => {
  plans.mockReset().mockResolvedValue([rawPlan("free", 0, 0), rawPlan("standard", 2500, 5), rawPlan("scholar", 6000, 9)]);
  open.mockReset();
  entitlements.mockReset().mockResolvedValue(plan(null));
});

describe("ReviewSolution", () => {
  it("opens from the keyboard, moves focus to the text and stays open between questions", async () => {
    open.mockResolvedValue({ solution: "Force is mass times acceleration", usage: null });
    const questions = [question("a"), question("b")];
    const { rerender } = render(<Page questions={questions} />);

    await userEvent.tab();
    expect(locked()).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    const text = await screen.findByText("Force is mass times acceleration");
    expect(screen.queryByRole("button", { name: "Open the solution" })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("group", { name: "Solution" })).toHaveFocus());
    expect(text).toBeInTheDocument();

    rerender(<Page questions={questions} index={1} />);
    expect(locked()).toBeInTheDocument();
    rerender(<Page questions={questions} index={0} />);
    expect(screen.getByText("Force is mass times acceleration")).toBeInTheDocument();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("asks once when pressed twice", async () => {
    let finish: (opened: OpenedSolution) => void = () => undefined;
    open.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    render(<Page questions={[question("a")]} />);
    await userEvent.dblClick(locked());
    expect(screen.getByRole("button", { name: "Opening the solution" })).toHaveAttribute("aria-busy", "true");
    expect(open).toHaveBeenCalledTimes(1);
    finish({ solution: "Done", usage: null });
    expect(await screen.findByText("Done")).toBeInTheDocument();
  });

  it("stays locked and says why when it fails, and can be tried again", async () => {
    open.mockRejectedValueOnce(new AppError("Try again.", "OPEN_SOLUTION_FAILED"));
    open.mockResolvedValueOnce({ solution: "Done", usage: null });
    render(<Page questions={[question("a")]} />);
    await userEvent.click(locked());
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    await userEvent.click(locked());
    expect(await screen.findByText("Done")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("offers Free the upgrade, and stays locked once that is closed", async () => {
    entitlements.mockResolvedValue({ ...plan({ ...daily(0, 0), window: "Total" }), planSlug: "free", planName: "Free", isPaid: false });
    open.mockRejectedValue(new AppError("This plan opens no solutions.", "PLAN_HAS_NO_SOLUTIONS"));
    render(<Page questions={[question("a")]} />, { wrapper: MemoryRouter });
    await userEvent.click(locked());
    expect(await screen.findByRole("heading", { name: "Open this solution with Standard" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(locked()).toHaveFocus());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("offers a used-up Standard student Scholar", async () => {
    entitlements.mockResolvedValue(plan(daily(5, 5)));
    open.mockRejectedValue(usedUp);
    render(<Page questions={[question("a")]} />, { wrapper: MemoryRouter });
    await userEvent.click(locked());
    expect(await screen.findByRole("heading", { name: "Open this solution with Scholar" })).toBeInTheDocument();
  });

  it("says when more open where no plan opens more, or the plans can't load", async () => {
    entitlements.mockResolvedValue({ ...plan(daily(9, 9)), planSlug: "scholar", planName: "Scholar" });
    open.mockRejectedValue(usedUp);
    render(<Page questions={[question("a")]} />, { wrapper: MemoryRouter });
    await userEvent.click(locked());
    expect(await screen.findByRole("alert")).toHaveTextContent("More open Tuesday 29 Dec.");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    plans.mockRejectedValue(new Error("offline"));
    await userEvent.click(locked());
    expect(await screen.findByRole("alert")).toHaveTextContent("More open Tuesday 29 Dec.");
  });

  it("counts down on a plan with a daily number", async () => {
    entitlements.mockResolvedValue(plan(daily(3, 5)));
    open.mockResolvedValue({ solution: "Done", usage: daily(4, 5) });
    render(<Page questions={[question("a")]} />);
    expect(await screen.findByText("2 left today")).toBeInTheDocument();
    await userEvent.click(locked());
    expect(await screen.findByText("1 left today")).toBeInTheDocument();
  });

  it("shows no count without a daily number", async () => {
    render(<Page questions={[question("a")]} />);
    await waitFor(() => expect(entitlements).toHaveBeenCalled());
    expect(screen.queryByText(/left today/)).not.toBeInTheDocument();
  });

  it("has nothing to open when no solution was written", () => {
    render(<Page questions={[question("a", { hasSolution: false })]} />);
    expect(screen.getByText(/no written solution yet/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open the solution" })).not.toBeInTheDocument();
    expect(entitlements).not.toHaveBeenCalled();
  });

  it("shows the text straight away from an API that doesn't lock solutions", () => {
    render(<Page questions={[question("a", { hasSolution: undefined, solution: "F = ma" })]} />);
    expect(screen.getByText("F = ma")).toBeInTheDocument();
  });
});
