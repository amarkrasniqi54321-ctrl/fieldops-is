"use client";

import { useRef, useState, type FormEvent } from "react";
import { z } from "zod";
import type { Asset, Category, Priority, Ticket, TicketSuggestion } from "@/lib/api";
import { formatCategory, formatPriority } from "@/lib/format";

const ticketSchema = z.object({
  assetId: z.string().uuid("Izberi napravo."),
  title: z.string().trim().min(3, "Naslov mora imeti vsaj 3 znake.").max(120, "Največ 120 znakov."),
  description: z.string().trim().min(10, "Opis mora imeti vsaj 10 znakov.").max(2000, "Največ 2000 znakov."),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  category: z.enum(["MECHANICAL", "ELECTRICAL", "SOFTWARE", "OTHER"]),
});

export interface TicketFormValues {
  assetId: string;
  title: string;
  description: string;
  priority: Priority;
  category: Category;
}

interface TicketFormProps {
  assets: Asset[];
  ticket?: Ticket;
  submitting: boolean;
  error?: string | null;
  onCancel(): void;
  onSubmit(input: TicketFormValues): Promise<void>;
  onSuggest?(description: string): Promise<TicketSuggestion>;
}

export function TicketForm({ assets, ticket, submitting, error, onCancel, onSubmit, onSuggest }: TicketFormProps) {
  const [values, setValues] = useState<TicketFormValues>({
    assetId: ticket?.assetId ?? assets[0]?.id ?? "",
    title: ticket?.title ?? "",
    description: ticket?.description ?? "",
    priority: ticket?.priority ?? "MEDIUM",
    category: ticket?.category ?? "OTHER",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [suggestion, setSuggestion] = useState<TicketSuggestion | null>(null);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const suggestionRequest = useRef(0);

  const setValue = <K extends keyof TicketFormValues>(field: K, value: TicketFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
    if (field === "description") {
      suggestionRequest.current += 1;
      setSuggestion(null);
      setSuggestionError(null);
    }
  };

  const handleSuggest = async () => {
    if (!onSuggest || suggesting) return;
    const description = values.description.trim();
    if (description.length < 10 || description.length > 2000) {
      setFieldErrors((current) => ({ ...current, description: "Opis mora imeti od 10 do 2000 znakov." }));
      return;
    }
    const request = ++suggestionRequest.current;
    setSuggesting(true);
    setSuggestion(null);
    setSuggestionError(null);
    try {
      const result = await onSuggest(description);
      if (request === suggestionRequest.current) setSuggestion(result);
    } catch {
      if (request === suggestionRequest.current) {
        setSuggestionError("Predloga trenutno ni mogoče pripraviti. Prijavo lahko izpolniš ročno.");
      }
    } finally {
      setSuggesting(false);
    }
  };

  const applySuggestion = () => {
    if (!suggestion) return;
    setValues((current) => ({ ...current, ...suggestion }));
    setFieldErrors((current) => ({ ...current, title: "" }));
    setSuggestion(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = ticketSchema.safeParse(values);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) nextErrors[String(issue.path[0])] = issue.message;
      setFieldErrors(nextErrors);
      return;
    }
    await onSubmit(result.data);
  };

  return (
    <form className="entity-form ticket-form" onSubmit={handleSubmit} noValidate>
      <div className="form-section-head form-span"><span>01</span><div><h2>Naprava</h2><p>Izberite napravo, za katero prijavljate težavo.</p></div></div>
      <label className="form-span">
        Izberite napravo
        <select
          value={values.assetId}
          onChange={(event) => setValue("assetId", event.target.value)}
          disabled={Boolean(ticket)}
          aria-invalid={Boolean(fieldErrors.assetId)}
        >
          {assets.map((asset) => <option value={asset.id} key={asset.id}>{asset.inventoryCode} · {asset.name}</option>)}
        </select>
        {fieldErrors.assetId && <small className="field-error">{fieldErrors.assetId}</small>}
      </label>
      <div className="form-section-head form-span form-section-divider"><span>02</span><div><h2>Opis težave</h2><p>Opišite, kaj se je zgodilo in kako nujna je odprava.</p></div></div>
      <label>
        Naslov prijave
        <input value={values.title} onChange={(event) => setValue("title", event.target.value)} maxLength={120} placeholder="Kratek povzetek težave" autoFocus />
        {fieldErrors.title && <small className="field-error">{fieldErrors.title}</small>}
      </label>
      <label>
        Kategorija
        <select value={values.category} onChange={(event) => setValue("category", event.target.value as Category)}>
          <option value="MECHANICAL">Mehanska</option><option value="ELECTRICAL">Električna</option>
          <option value="SOFTWARE">Programska</option><option value="OTHER">Drugo</option>
        </select>
      </label>
      <label className="form-span">
        Opis težave
        <textarea value={values.description} onChange={(event) => setValue("description", event.target.value)} maxLength={2000} rows={5} placeholder="Kaj se je zgodilo? Ali se težava ponavlja?" />
        {fieldErrors.description && <small className="field-error">{fieldErrors.description}</small>}
      </label>
      {onSuggest && !ticket && (
        <div className="ticket-suggestion form-span">
          <button className="secondary-button" type="button" onClick={handleSuggest} disabled={suggesting || submitting || values.description.trim().length < 10}>
            {suggesting ? "Pripravljam predlog …" : "Predlagaj naslov in oznake"}
          </button>
          {suggestionError && <p className="form-error" role="alert">{suggestionError}</p>}
          {suggestion && (
            <div className="ticket-suggestion-preview" aria-label="Predlog za pregled">
              <strong>Predlog za pregled</strong>
              <p>{suggestion.title}</p>
              <span>{formatCategory(suggestion.category)} · {formatPriority(suggestion.priority)}</span>
              <div className="ticket-suggestion-controls">
                <button className="primary-button" type="button" onClick={applySuggestion} disabled={submitting}>Uporabi predlog</button>
                <button className="secondary-button" type="button" onClick={() => setSuggestion(null)} disabled={submitting}>Zavrzi</button>
              </div>
            </div>
          )}
        </div>
      )}
      <fieldset className="priority-field form-span">
        <legend>Prioriteta</legend>
        <div className="priority-options">
          {([
            ["LOW", "Nizka", "Delo ni ovirano"],
            ["MEDIUM", "Srednja", "Delo je delno ovirano"],
            ["HIGH", "Visoka", "Delo je ustavljeno"],
          ] as const).map(([priority, label, hint]) => (
            <label key={priority}>
              <input type="radio" name="priority" value={priority} checked={values.priority === priority} onChange={() => setValue("priority", priority)} />
              <span><i className={`priority-mark priority-${priority.toLowerCase()}`} aria-hidden="true">{priority === "LOW" ? "1" : priority === "MEDIUM" ? "2" : "3"}</i><strong>{label}</strong><small>{hint}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p className="form-error form-span" role="alert">{error}</p>}
      <div className="form-actions form-span">
        <button className="secondary-button" type="button" onClick={onCancel} disabled={submitting}>Prekliči</button>
        <button className="primary-button" type="submit" disabled={submitting}>
          {submitting ? "Shranjujem …" : ticket ? "Shrani prijavo" : "Oddaj prijavo"}
        </button>
      </div>
    </form>
  );
}
