import { describe, expect, it } from "vitest";
import { MockFieldOpsClient, mockAssets } from "./mock-client";

describe("MockFieldOpsClient", () => {
  const client = new MockFieldOpsClient();

  it("returns the contract-shaped admin session", async () => {
    const result = await client.login({ email: "admin@fieldops.local", password: "demo" });
    expect(result.tokenType).toBe("Bearer");
    expect(result.expiresIn).toBe(1800);
    expect(result.user.role).toBe("admin");
  });

  it("rejects invalid demo credentials", async () => {
    await expect(client.login({ email: "admin@fieldops.local", password: "wrong" })).rejects.toThrow(
      "Napačen e-poštni naslov ali geslo.",
    );
  });

  it("filters tickets by status", async () => {
    const result = await client.listTickets({ status: "OPEN" });
    expect(result.items.length).toBeGreaterThan(0);
    expect(result.items.every((ticket) => ticket.status === "OPEN")).toBe(true);
  });

  it("creates, updates and deletes an asset without linked tickets", async () => {
    const created = await client.createAsset({
      inventoryCode: " test-crud-001 ",
      name: "Testna naprava",
      location: "Laboratorij",
      description: "Za preverjanje odjemalskega toka.",
    });
    expect(created.inventoryCode).toBe("TEST-CRUD-001");

    const updated = await client.updateAsset(created.id, { location: "Delavnica" });
    expect(updated.location).toBe("Delavnica");

    await client.deleteAsset(created.id);
    await expect(client.deleteAsset(created.id)).rejects.toThrow("Naprava ne obstaja.");
  });

  it("creates, updates and logically deletes a ticket with events", async () => {
    const ticketClient = new MockFieldOpsClient();
    await ticketClient.login({ email: "tech@fieldops.local", password: "demo" });
    const created = await ticketClient.createTicket({
      assetId: mockAssets[0]!.id,
      title: "Testna prijava",
      description: "Dovolj dolg opis za preverjanje prijave.",
    });
    expect(created.status).toBe("OPEN");
    expect((await ticketClient.listTicketEvents(created.id)).items[0]?.eventType).toBe("CREATED");

    const updated = await ticketClient.updateTicket(created.id, { title: "Posodobljena testna prijava" });
    expect(updated.title).toBe("Posodobljena testna prijava");
    expect((await ticketClient.listTicketEvents(created.id)).items.at(-1)?.eventType).toBe("UPDATED");

    await ticketClient.login({ email: "admin@fieldops.local", password: "demo" });
    await ticketClient.deleteTicket(created.id);
    await expect(ticketClient.getTicket(created.id)).rejects.toThrow("Prijava ne obstaja");
  });

  it("allows an admin to assign an active technician and records the event", async () => {
    const assignmentClient = new MockFieldOpsClient();
    await assignmentClient.login({ email: "tech@fieldops.local", password: "demo" });
    const ticket = await assignmentClient.createTicket({
      assetId: mockAssets[0]!.id,
      title: "Prijava za dodelitev",
      description: "Dovolj dolg opis za preverjanje dodelitve tehnika.",
    });
    await assignmentClient.login({ email: "admin@fieldops.local", password: "demo" });
    const technicians = await assignmentClient.listTechnicians();
    const technician = technicians.items.find((item) => !ticket.assignedTechnicianIds.includes(item.id));
    expect(technician).toBeDefined();

    const assignment = await assignmentClient.assignTechnician(ticket.id, { technicianId: technician!.id });
    expect(assignment.technicianId).toBe(technician!.id);
    expect((await assignmentClient.getTicket(ticket.id)).assignedTechnicianIds).toContain(technician!.id);
    expect((await assignmentClient.listTicketEvents(ticket.id)).items.at(-1)?.eventType).toBe("ASSIGNED");
    await expect(
      assignmentClient.assignTechnician(ticket.id, { technicianId: technician!.id }),
    ).rejects.toThrow("že dodeljen");
  });

  it("allows only the assigned technician to follow the status sequence", async () => {
    const workflowClient = new MockFieldOpsClient();
    await workflowClient.login({ email: "tech@fieldops.local", password: "demo" });
    const ticket = await workflowClient.createTicket({
      assetId: mockAssets[0]!.id,
      title: "Prijava za statusni potek",
      description: "Dovolj dolg opis za preverjanje statusnih prehodov.",
    });

    await workflowClient.login({ email: "admin@fieldops.local", password: "demo" });
    const technician = (await workflowClient.listTechnicians()).items.find(
      (item) => item.displayName === "Tim Novak",
    );
    expect(technician).toBeDefined();
    await workflowClient.assignTechnician(ticket.id, { technicianId: technician!.id });
    await expect(
      workflowClient.changeTicketStatus(ticket.id, { status: "IN_PROGRESS" }),
    ).rejects.toThrow("samo dodeljeni tehnik");

    await workflowClient.login({ email: "tech@fieldops.local", password: "demo" });
    const inProgress = await workflowClient.changeTicketStatus(ticket.id, { status: "IN_PROGRESS" });
    expect(inProgress.status).toBe("IN_PROGRESS");
    expect(inProgress.resolvedAt).toBeNull();
    const resolved = await workflowClient.changeTicketStatus(ticket.id, { status: "RESOLVED" });
    expect(resolved.status).toBe("RESOLVED");
    expect(resolved.resolvedAt).not.toBeNull();
    expect(
      (await workflowClient.listTicketEvents(ticket.id)).items.filter(
        (event) => event.eventType === "STATUS_CHANGED",
      ),
    ).toHaveLength(2);
    await expect(
      workflowClient.changeTicketStatus(ticket.id, { status: "RESOLVED" }),
    ).rejects.toThrow("ni dovoljen");
  });
});
