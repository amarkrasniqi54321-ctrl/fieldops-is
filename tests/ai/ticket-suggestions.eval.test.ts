import cases from "../../eval/ticket-suggestions.json";
import { expect, it } from "vitest";
import { suggestTicket } from "@/server/ai/ticket-suggestions";

it.skipIf(process.env.FIELDOPS_LLM_EVAL !== "1")("preveri mali eval nabor z dejanskim ponudnikom", async () => {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL;
  if (!apiKey || !model) throw new Error("Za eval nastavi GROQ_API_KEY in GROQ_MODEL v zasebnem okolju.");

  let correct = 0;
  for (const item of cases) {
    const result = await suggestTicket(item.description, { apiKey, model });
    if (result.priority === item.priority && result.category === item.category) correct++;
  }
  console.info(`LLM eval: ${correct}/${cases.length} pravilnih kombinacij prioritete in kategorije.`);
  expect(correct).toBeGreaterThanOrEqual(8);
}, 180_000);
