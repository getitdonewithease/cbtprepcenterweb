import { beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError, ServerError } from "@/core/errors";
import { openSolution } from "../../api/practiceApi";
import { NO_SOLUTIONS_CODE, SOLUTION_LIMIT_CODE, solutionService, solutionStateOf } from "../solutionService";

vi.mock("../../api/practiceApi", () => ({ openSolution: vi.fn() }));

const openRequest = vi.mocked(openSolution);
const refused = (message: string) => new DomainError(message, { "Plan.SolutionLimitReached": [message] });

// Braces: a returned mock would run as the test's cleanup
beforeEach(() => {
  openRequest.mockReset();
});

describe("solutionStateOf", () => {
  it("is locked while there is a solution whose text the API held back", () => {
    expect(solutionStateOf({ solution: undefined, hasSolution: true })).toBe("locked");
  });

  it("is open once the text is there, and from an API that always sends it", () => {
    expect(solutionStateOf({ solution: "F = ma", hasSolution: true })).toBe("open");
    expect(solutionStateOf({ solution: "F = ma" })).toBe("open");
  });

  it("is none when nothing was written", () => {
    expect(solutionStateOf({ hasSolution: false })).toBe("none");
    expect(solutionStateOf({ solution: "" })).toBe("none");
    expect(solutionStateOf({ solution: "null", hasSolution: true })).toBe("none");
  });
});

describe("solutionService.open", () => {
  it("gives the solution and what is left of the plan's number", async () => {
    openRequest.mockResolvedValue({
      questionId: "q1",
      solution: "F = ma",
      solutions: { used: 3, max: 5, window: "Day", resetsAtUtc: "2026-12-28T23:00:00Z" },
    });
    const opened = await solutionService.open("q1");
    expect(opened.solution).toBe("F = ma");
    expect(opened.usage?.remaining).toBe(2);
  });

  it("says when more open once the day's are used", async () => {
    openRequest.mockRejectedValue(refused("Solution limit reached. It resets at 2026-12-28T23:00:00Z."));
    await expect(solutionService.open("q1")).rejects.toMatchObject({
      code: SOLUTION_LIMIT_CODE,
      message: "You've opened all your solutions for now. More open Tuesday 29 Dec.",
    });
  });

  it("tells apart a plan that opens none", async () => {
    openRequest.mockRejectedValue(refused("Solution limit reached."));
    await expect(solutionService.open("q1")).rejects.toMatchObject({ code: NO_SOLUTIONS_CODE });
  });

  it("never shows the server's own words", async () => {
    openRequest.mockRejectedValue(new ServerError("NullReferenceException"));
    await expect(solutionService.open("q1")).rejects.toMatchObject({
      message: "We couldn't open this solution. Check your connection, then try again.",
    });
  });
});
