// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AssignmentAssistant } from "./assignment-assistant";

const client = vi.hoisted(() => ({
  recommendAssignment: vi.fn(),
  confirmAssignment: vi.fn(),
}));
vi.mock("@/lib/api", () => ({ fieldOpsClient: client }));

const ticketId = "b74a52e8-d732-4638-92f0-dd89d5584d12";
const technician = { id: "421b50a5-3e84-42f0-889a-2e098ca22a31", displayName: "Tim Novak", activeTicketCount: 0 };
const recommendation = { ticketId, technician, reason: "Najmanj aktivnih prijav." };

describe("assignment assistant", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    client.recommendAssignment.mockResolvedValue(recommendation);
    client.confirmAssignment.mockResolvedValue({});
  });

  it("only writes after explicit confirmation of the displayed pair", async () => {
    const onAssigned = vi.fn(async () => undefined);
    render(<AssignmentAssistant ticketId={ticketId} onAssigned={onAssigned} />);
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj tehnika" }));
    expect(await screen.findByRole("group", { name: "Predlog za potrditev" })).toHaveTextContent("Tim Novak");
    expect(client.confirmAssignment).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Potrdi dodelitev" }));
    await waitFor(() => expect(client.confirmAssignment).toHaveBeenCalledWith(ticketId, technician.id));
    await waitFor(() => expect(onAssigned).toHaveBeenCalledOnce());
  });

  it("rejecting a suggestion never writes", async () => {
    render(<AssignmentAssistant ticketId={ticketId} onAssigned={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj tehnika" }));
    await screen.findByRole("group", { name: "Predlog za potrditev" });
    fireEvent.click(screen.getByRole("button", { name: "Zavrni" }));
    expect(screen.queryByRole("group", { name: "Predlog za potrditev" })).toBeNull();
    expect(client.confirmAssignment).not.toHaveBeenCalled();
  });

  it("discards a mismatched recommendation", async () => {
    client.recommendAssignment.mockResolvedValue({ ...recommendation, ticketId: technician.id });
    render(<AssignmentAssistant ticketId={ticketId} onAssigned={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj tehnika" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("ne ujema");
    expect(screen.queryByRole("button", { name: "Potrdi dodelitev" })).toBeNull();
  });

  it("clears the suggestion after an uncertain confirmation failure", async () => {
    client.confirmAssignment.mockRejectedValue(new Error("Povezava je prekinjena."));
    render(<AssignmentAssistant ticketId={ticketId} onAssigned={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj tehnika" }));
    await screen.findByRole("group", { name: "Predlog za potrditev" });
    fireEvent.click(screen.getByRole("button", { name: "Potrdi dodelitev" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Osveži prijavo");
    expect(screen.queryByRole("button", { name: "Potrdi dodelitev" })).toBeNull();
  });

  it("does not confirm a result from a previous view after unmount", async () => {
    let resolveRecommendation!: (value: typeof recommendation) => void;
    client.recommendAssignment.mockImplementation(() => new Promise((resolve) => { resolveRecommendation = resolve; }));
    const { unmount } = render(<AssignmentAssistant ticketId={ticketId} onAssigned={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj tehnika" }));
    unmount();
    resolveRecommendation(recommendation);
    await Promise.resolve();
    expect(client.confirmAssignment).not.toHaveBeenCalled();
  });
});
