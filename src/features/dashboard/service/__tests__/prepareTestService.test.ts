import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError, DomainError, ServerError } from "@/core/errors";
import { prepareTest as prepareTestRequest } from "../../api/dashboardApi";
import { PracticeTestType } from "../../types/dashboardTypes";
import { DAILY_LIMIT_CODE, prepareTest, STANDARD_TEST_LIMIT_CODE, TOPIC_TEST_PLAN_CODE } from "../prepareTestService";

vi.mock("../../api/dashboardApi", () => ({ prepareTest: vi.fn() }));

const request = vi.mocked(prepareTestRequest);
const options = {
  duration: "02:00:00",
  courses: { english: 60 },
  practiceTestType: PracticeTestType.Standard,
};

// The API puts its sentence in the error code, so it arrives as a key
const apiFailure = (sentence: string) =>
  new DomainError(sentence, { [sentence]: ["A failure has occurred."] }, { statusCode: 500 });

const messageFor = async (error: unknown) => {
  request.mockRejectedValueOnce(error);
  const caught: unknown = await prepareTest(options).catch((e: unknown) => e);
  expect(caught).toBeInstanceOf(AppError);
  return (caught as AppError).message;
};

describe("prepareTestService", () => {
  beforeEach(() => request.mockReset());

  it("returns the session id on success", async () => {
    request.mockResolvedValueOnce("session-1");
    await expect(prepareTest(options)).resolves.toBe("session-1");
  });

  it("marks a topic test the plan doesn't include, so the upgrade modal opens", async () => {
    request.mockRejectedValueOnce(
      new DomainError("Plan.TopicTestsNotIncluded", { "Plan.TopicTestsNotIncluded": ["Not on this plan."] }, { statusCode: 403 }),
    );
    await expect(prepareTest({ ...options, topicId: "t1" })).rejects.toMatchObject({ code: TOPIC_TEST_PLAN_CODE });
  });

  it.each(["Topic.NoQuestions", "Topic.NotFound"])("explains %s", async (code) => {
    const message = await messageFor(new DomainError(code, { [code]: ["x"] }, { statusCode: 404 }));
    expect(message).toBe("This topic has no questions to practise right now. Try a custom test in the subject.");
  });

  it("explains a test already in progress", async () => {
    const message = await messageFor(
      apiFailure("You have an active Custom CBT session. Please complete it before starting a new one."),
    );
    expect(message).toBe(
      "You already have a test in progress. Finish or cancel it in Test History, then start a new one.",
    );
  });

  it("explains the plan's standard test limit with the day it resets", async () => {
    const message = await messageFor(
      new DomainError(
        "Plan.StandardTestLimitReached",
        { "Plan.StandardTestLimitReached": ["Standard test limit reached. It resets at 2026-12-20T23:00:00Z."] },
        { statusCode: 403 },
      ),
    );
    expect(message).toBe(
      "You've used your practice exams for now. Your next one opens Monday 21 Dec. You can take a custom test now.",
    );
  });

  it("explains the limit without a day when the API gives no reset time", async () => {
    const message = await messageFor(
      new DomainError(
        "Plan.StandardTestLimitReached",
        { "Plan.StandardTestLimitReached": ["Standard test limit reached."] },
        { statusCode: 403 },
      ),
    );
    expect(message).toBe("You've used your practice exams for now. You can take a custom test now.");
  });

  it("explains a subject with no free questions", async () => {
    const message = await messageFor(
      new DomainError(
        "Subject.NoFreeQuestions",
        { "Subject.NoFreeQuestions": ["There are no free practice questions for biology yet."] },
        { statusCode: 404 },
      ),
    );
    expect(message).toBe("One of your subjects has no free questions yet. Remove it from the test, then try again.");
  });

  it("reads validation messages from the error values", async () => {
    const message = await messageFor(
      new DomainError("Data.Courses", {
        "Data.Courses": ["A standard UTME exam consists of 4 subjects"],
      }),
    );
    expect(message).toBe("A practice exam needs 4 subjects. Choose yours in Settings, then try again.");
  });

  it("asks for a connection check when there was no response", async () => {
    const message = await messageFor(new ServerError("Network error. Please check your internet connection."));
    expect(message).toBe("We couldn't reach Fasiti. Check your connection, then try again.");
  });

  it.each([
    new ServerError("Request failed with status code 500", { statusCode: 500 }),
    new ServerError("An error occured", { statusCode: 500 }),
    apiFailure("NpgsqlException: relation \"StoredQuestions\" does not exist"),
    new Error("Cannot read properties of undefined"),
  ])("never passes unknown backend text through: %s", async (error) => {
    expect(await messageFor(error)).toBe("We couldn't prepare your questions. Please try again.");
  });

  it("marks the standard test limit so the upgrade modal opens instead of an error", async () => {
    request.mockRejectedValueOnce(
      new DomainError(
        "Plan.StandardTestLimitReached",
        { "Plan.StandardTestLimitReached": ["Standard test limit reached."] },
        { statusCode: 403 },
      ),
    );
    const caught = (await prepareTest(options).catch((e: unknown) => e)) as AppError;
    expect(caught.code).toBe(STANDARD_TEST_LIMIT_CODE);
  });

  describe("the daily question limit", () => {
    const refusedAt = async (now: string, sentence = "Daily question cap reached. It resets at 2026-12-24T23:00:00Z.") => {
      vi.useFakeTimers({ now: new Date(now) });
      request.mockRejectedValueOnce(
        new DomainError("Test.DailyQuestionCapReached", { "Test.DailyQuestionCapReached": [sentence] }, { statusCode: 403 }),
      );
      return (await prepareTest(options).catch((e: unknown) => e)) as AppError;
    };

    afterEach(() => vi.useRealTimers());

    it("has its own code, apart from the plan's limit", async () => {
      expect((await refusedAt("2026-12-24T18:00:00Z")).code).toBe(DAILY_LIMIT_CODE);
    });

    it.each([
      ["2026-12-24T18:00:00Z", "5 hours"],
      ["2026-12-24T17:40:00Z", "6 hours"],
      ["2026-12-24T22:00:00Z", "1 hour"],
      ["2026-12-24T22:35:00Z", "25 minutes"],
      ["2026-12-24T22:59:30Z", "1 minute"],
      ["2026-12-24T23:00:05Z", "1 minute"],
    ])("at %s says it resets in %s", async (now, wait) => {
      expect((await refusedAt(now)).message).toBe(`You've reached today's 1,800 questions. Your limit resets in ${wait}.`);
    });

    it("says midnight when the API gives no reset time", async () => {
      expect((await refusedAt("2026-12-24T18:00:00Z", "Daily question cap reached.")).message).toBe(
        "You've reached today's 1,800 questions. Your limit resets at midnight.",
      );
    });
  });

  it("leaves other failures as plain errors", async () => {
    request.mockRejectedValueOnce(apiFailure("Something else went wrong"));
    const caught = (await prepareTest(options).catch((e: unknown) => e)) as AppError;
    expect(caught.code).toBe("PREPARE_TEST_FAILED");
  });
});
