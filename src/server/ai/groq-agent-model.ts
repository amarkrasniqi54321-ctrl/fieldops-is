import { z } from "zod";
import { agentTools, AssignmentAgentError, type AgentMessage, type AgentReply } from "./assignment-agent";

const responseSchema = z.object({
  choices: z.array(z.object({
    finish_reason: z.string(),
    message: z.object({
      content: z.string().nullable().optional(),
      tool_calls: z.array(z.object({
        id: z.string(),
        type: z.literal("function"),
        function: z.object({ name: z.string(), arguments: z.string() }),
      })).optional(),
    }),
  })).min(1),
});

export function createGroqAgentModel(options: {
  apiKey: string;
  model: string;
  fetcher?: typeof fetch;
}) {
  if (!options.apiKey || !options.model) throw new Error("Groq konfiguracija manjka.");
  const fetcher = options.fetcher ?? fetch;
  return async (messages: AgentMessage[], signal: AbortSignal): Promise<AgentReply> => {
    const namesByCallId = new Map<string, string>();
    const completed = new Set<string>();
    for (const message of messages) {
      if (message.role === "assistant") {
        for (const call of message.toolCalls ?? []) namesByCallId.set(call.id, call.name);
      } else if (message.role === "tool" && message.toolCallId) {
        const name = namesByCallId.get(message.toolCallId);
        if (name) completed.add(name);
      }
    }
    const finalOnly = completed.has("getTicket") && completed.has("listTechnicians");
    const response = await fetcher("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${options.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: options.model,
        temperature: 0,
        max_completion_tokens: 600,
        tool_choice: finalOnly ? "none" : "auto",
        parallel_tool_calls: false,
        tools: agentTools,
        ...(finalOnly ? { response_format: { type: "json_object" } } : {}),
        messages: messages.map((message) => message.role === "assistant" && message.toolCalls
          ? { role: "assistant", content: null, tool_calls: message.toolCalls.map((call) => ({
            id: call.id, type: "function", function: { name: call.name, arguments: call.arguments },
          })) }
          : message.role === "tool"
            ? { role: "tool", tool_call_id: message.toolCallId, content: message.content }
            : { role: message.role, content: message.content }),
      }),
      signal,
    });
    if (!response.ok) throw new AssignmentAgentError(503, "Ponudnik priporocil ni na voljo.");
    const body = responseSchema.safeParse(await response.json());
    const choice = body.success ? body.data.choices[0] : undefined;
    if (!choice || (choice.finish_reason !== "stop" && choice.finish_reason !== "tool_calls")) {
      throw new AssignmentAgentError(503, "Ponudnik je vrnil neveljaven odgovor.");
    }
    return {
      finishReason: choice.finish_reason,
      content: choice.message.content ?? null,
      toolCalls: choice.message.tool_calls?.map((call) => ({
        id: call.id, name: call.function.name, arguments: call.function.arguments,
      })),
    };
  };
}
