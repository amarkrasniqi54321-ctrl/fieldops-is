"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import type { Asset, Category, Priority, Ticket } from "@/lib/api";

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
}

export function TicketForm({ assets, ticket, submitting, error, onCancel, onSubmit }: TicketFormProps) {
  const [values, setValues] = useState<TicketFormValues>({
    assetId: ticket?.assetId ?? assets[0]?.id ?? "",
    title: ticket?.title ?? "",
    description: ticket?.description ?? "",
    priority: ticket?.priority ?? "MEDIUM",
    category: ticket?.category ?? "OTHER",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const setValue = <K extends keyof TicketFormValues>(field: K, value: TicketFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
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
      <label className="form-span">
        Naprava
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
      <label className="form-span">
        Naslov
        <input value={values.title} onChange={(event) => setValue("title", event.target.value)} maxLength={120} autoFocus />
        {fieldErrors.title && <small className="field-error">{fieldErrors.title}</small>}
      </label>
      <label className="form-span">
        Opis težave
        <textarea value={values.description} onChange={(event) => setValue("description", event.target.value)} maxLength={2000} rows={6} />
        {fieldErrors.description && <small className="field-error">{fieldErrors.description}</small>}
      </label>
      <label>
        Prioriteta
        <select value={values.priority} onChange={(event) => setValue("priority", event.target.value as Priority)}>
          <option value="LOW">Nizka</option><option value="MEDIUM">Srednja</option><option value="HIGH">Visoka</option>
        </select>
      </label>
      <label>
        Kategorija
        <select value={values.category} onChange={(event) => setValue("category", event.target.value as Category)}>
          <option value="MECHANICAL">Mehanska</option><option value="ELECTRICAL">Električna</option>
          <option value="SOFTWARE">Programska</option><option value="OTHER">Drugo</option>
        </select>
      </label>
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
