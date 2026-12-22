import { afterEach, describe, expect, it, vi } from "vitest";
import { isAiMessageLimitError, streamChatApiResponse } from "../chatStreamingApi";

const respond = (status: number, body: string) =>
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body, { status })));

const send = () =>
  streamChatApiResponse({ prompt: "hello", chatId: "chat-1", baseUrl: "https://api.example.test" }).catch(
    (error: unknown) => error,
  );

describe("streamChatApiResponse", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("throws the AI limit error when the plan's daily messages are used up", async () => {
    respond(
      403,
      JSON.stringify({ status: 403, errors: { "Plan.AiMessageLimitReached": ["AI message limit reached."] } }),
    );

    expect(isAiMessageLimitError(await send())).toBe(true);
  });

  it("treats any other failure as a normal error", async () => {
    respond(500, "boom");

    const error = await send();
    expect(error).toBeInstanceOf(Error);
    expect(isAiMessageLimitError(error)).toBe(false);
  });
});
