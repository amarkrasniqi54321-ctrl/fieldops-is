import { expect, it } from "vitest";
import { recommendAssignment } from "@/server/ai/assignment-agent";
import { createGroqAgentModel } from "@/server/ai/groq-agent-model";

const ticketId = "10000000-0000-4000-8000-000000000010";
const busyId = "10000000-0000-4000-8000-000000000011";
const availableId = "10000000-0000-4000-8000-000000000012";

it.skipIf(process.env.FIELDOPS_AGENT_EVAL !== "1")("uses real Groq with synthetic read tools", async () => {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL;
  if (!apiKey || !model) throw new Error("Nastavi GROQ_API_KEY in GROQ_MODEL v zasebnem okolju.");
  const steps: string[] = [];
  const recommendation = await recommendAssignment(ticketId, {
    complete: createGroqAgentModel({ apiKey, model }),
    getTicket: async () => ({
      id: ticketId, title: "Synthetic motor fault", description: "The test motor stopped and needs inspection.",
      status: "OPEN", assignedTechnicianIds: [],
    }),
    listTechnicians: async () => ({ items: [
      { id: busyId, displayName: "Busy test technician", activeTicketCount: 2 },
      { id: availableId, displayName: "Available test technician", activeTicketCount: 0 },
    ], total: 2, page: 1, pageSize: 100 }),
    onStep: step => steps.push(step.tool),
  });
  expect(steps).toContain("getTicket");
  expect(steps).toContain("listTechnicians");
  expect(recommendation.technician.id).toBe(availableId);
  expect(recommendation.reason.length).toBeGreaterThan(0);
}, 45_000);
