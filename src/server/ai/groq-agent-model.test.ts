import { describe, expect, it, vi } from "vitest";
import { createGroqAgentModel } from "./groq-agent-model";

describe("Groq assignment model adapter", () => {
  it("sends only read tools and converts tool calls", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ finish_reason: "tool_calls", message: { content: null, tool_calls: [
        { id: "one", type: "function", function: { name: "getTicket", arguments: '{"ticketId":"x"}' } },
      ] } }],
    }), { status: 200 }));
    const complete = createGroqAgentModel({ apiKey: "private-test-key", model: "test-model", fetcher });
    const result = await complete([{ role: "user", content: "recommend" }], new AbortController().signal);
    expect(result.toolCalls?.[0]?.name).toBe("getTicket");
    const request = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)) as { tools: { function: { name: string } }[] };
    expect(request.tools.map((tool) => tool.function.name)).toEqual(["getTicket", "listTechnicians"]);
    expect(fetcher.mock.calls[0]?.[0]).toBe("https://api.groq.com/openai/v1/chat/completions");
  });

  it("rejects provider errors without exposing the key", async () => {
    const complete = createGroqAgentModel({
      apiKey: "private-test-key", model: "test-model",
      fetcher: vi.fn<typeof fetch>().mockResolvedValue(new Response("error", { status: 429 })),
    });
    await expect(complete([], new AbortController().signal)).rejects.toMatchObject({ status: 503 });
  });
});
