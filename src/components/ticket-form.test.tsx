// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TicketForm } from "./ticket-form";

const assets = [{
  id: "20000000-0000-4000-8000-000000000001",
  inventoryCode: "M-001",
  name: "Elektromotor",
  location: "Delavnica A",
  description: "",
  createdAt: "2026-12-14T00:00:00.000Z",
  updatedAt: "2026-12-14T00:00:00.000Z",
}];

describe("TicketForm LLM predlog", () => {
  afterEach(cleanup);
  it("predlog najprej pokaže v pregled in ga uporabi samo po kliku", async () => {
    const onSuggest = vi.fn().mockResolvedValue({ title: "Motor se pregreva", priority: "HIGH", category: "MECHANICAL" });
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<TicketForm assets={assets} submitting={false} onCancel={() => {}} onSubmit={onSubmit} onSuggest={onSuggest} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Opis težave" }), { target: { value: "Motor se med delom močno pregreva." } });
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj naslov in oznake" }));
    await screen.findByText("Motor se pregreva");
    expect(screen.getByRole("textbox", { name: "Naslov prijave" })).toHaveValue("");
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Uporabi predlog" }));
    expect(screen.getByRole("textbox", { name: "Naslov prijave" })).toHaveValue("Motor se pregreva");
    expect(screen.getByRole("combobox", { name: "Kategorija" })).toHaveValue("MECHANICAL");
    expect(screen.getByRole("radio", { name: /Visoka/ })).toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Oddaj prijavo" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Motor se pregreva", priority: "HIGH" })));
  });

  it("ob napaki pusti ročni obrazec uporaben", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<TicketForm assets={assets} submitting={false} onCancel={() => {}} onSubmit={onSubmit} onSuggest={() => Promise.reject(new Error("503"))} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Opis težave" }), { target: { value: "Motor se med delom pregreva." } });
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj naslov in oznake" }));
    await screen.findByRole("alert");
    fireEvent.change(screen.getByRole("textbox", { name: "Naslov prijave" }), { target: { value: "Pregrevanje motorja" } });
    fireEvent.click(screen.getByRole("button", { name: "Oddaj prijavo" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
  });

  it("lahko predlog zavrže brez spremembe obrazca", async () => {
    render(<TicketForm assets={assets} submitting={false} onCancel={() => {}} onSubmit={async () => {}} onSuggest={async () => ({ title: "Predlagan naslov", priority: "HIGH", category: "MECHANICAL" })} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Opis težave" }), { target: { value: "Motor se med delom pregreva." } });
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj naslov in oznake" }));
    await screen.findByText("Predlagan naslov");
    fireEvent.click(screen.getByRole("button", { name: "Zavrzi" }));
    expect(screen.queryByText("Predlagan naslov")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Naslov prijave" })).toHaveValue("");
  });

  it("zavrže predlog, če se opis med čakanjem spremeni", async () => {
    let resolveSuggestion!: (value: { title: string; priority: "HIGH"; category: "MECHANICAL" }) => void;
    const onSuggest = () => new Promise<{ title: string; priority: "HIGH"; category: "MECHANICAL" }>((resolve) => { resolveSuggestion = resolve; });
    render(<TicketForm assets={assets} submitting={false} onCancel={() => {}} onSubmit={async () => {}} onSuggest={onSuggest} />);
    const description = screen.getByRole("textbox", { name: "Opis težave" });
    fireEvent.change(description, { target: { value: "Motor se med delom pregreva." } });
    fireEvent.click(screen.getByRole("button", { name: "Predlagaj naslov in oznake" }));
    fireEvent.change(description, { target: { value: "Motor ima zdaj drugačen zvok." } });
    resolveSuggestion({ title: "Star predlog", priority: "HIGH", category: "MECHANICAL" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Predlagaj naslov in oznake" })).toBeEnabled());
    expect(screen.queryByText("Star predlog")).not.toBeInTheDocument();
  });
});
