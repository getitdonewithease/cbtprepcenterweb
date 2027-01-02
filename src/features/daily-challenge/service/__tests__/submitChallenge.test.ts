import { beforeEach, describe, expect, it, vi } from "vitest";
import { ServerError } from "@/core/errors";
import { openDailyChallengeSolution, submitDailyChallenge } from "../../api/dailyChallengeApi";
import type { DailyChallengeQuestion } from "../../types/dailyChallengeTypes";
import { dailyChallengeService } from "../dailyChallengeService";

vi.mock("../../api/dailyChallengeApi", () => ({ submitDailyChallenge: vi.fn(), openDailyChallengeSolution: vi.fn() }));

const submitRequest = vi.mocked(submitDailyChallenge);
const openRequest = vi.mocked(openDailyChallengeSolution);

const question = (questionId: string): DailyChallengeQuestion => ({
  questionId, subjectName: "physics", questionContent: "A question", imageUrl: null, options: [],
});
const questions = [question("q1"), question("q2")];

beforeEach(() => {
  submitRequest.mockReset();
  openRequest.mockReset();
});

describe("submitChallenge", () => {
  it("sends every question, with X for a blank", async () => {
    await dailyChallengeService.submitChallenge("c1", { q1: "B" }, questions);
    expect(submitRequest).toHaveBeenCalledWith("c1", {
      questionAnswers: [{ questionId: "q1", chosenOption: "B" }, { questionId: "q2", chosenOption: "X" }],
    });
  });

  it("can be finished with nothing answered", async () => {
    await dailyChallengeService.submitChallenge("c1", {}, questions);
    expect(submitRequest.mock.calls[0][1].questionAnswers.map((a) => a.chosenOption)).toEqual(["X", "X"]);
  });

  it("blames the connection only when the server was never reached", async () => {
    submitRequest.mockRejectedValueOnce(new ServerError("Network error."));
    await expect(dailyChallengeService.submitChallenge("c1", {}, questions)).rejects.toThrow(/Check your connection/);
    submitRequest.mockRejectedValueOnce(new ServerError("Request failed with status code 400", { statusCode: 400 }));
    await expect(dailyChallengeService.submitChallenge("c1", {}, questions)).rejects.toThrow(/went wrong on our side/);
  });
});

describe("openSolution", () => {
  it("opens through the daily challenge's own endpoint", async () => {
    openRequest.mockResolvedValue({ questionId: "q1", solution: "F = ma", solutions: null });
    await expect(dailyChallengeService.openSolution("q1")).resolves.toEqual({ solution: "F = ma", usage: null });
    expect(openRequest).toHaveBeenCalledWith("q1");
  });
});
