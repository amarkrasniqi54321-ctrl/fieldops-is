"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import type { Asset, AssetCreate } from "@/lib/api";

const assetSchema = z.object({
  inventoryCode: z.string().trim().min(1, "Vpiši inventarno oznako.").max(40, "Največ 40 znakov."),
  name: z.string().trim().min(1, "Vpiši ime naprave.").max(100, "Največ 100 znakov."),
  location: z.string().trim().min(1, "Vpiši lokacijo.").max(100, "Največ 100 znakov."),
  description: z.string().trim().max(1000, "Največ 1000 znakov."),
});

interface AssetFormProps {
  asset?: Asset | undefined;
  submitting: boolean;
  error?: string | null;
  onCancel(): void;
  onSubmit(input: AssetCreate): Promise<void>;
}

export function AssetForm({ asset, submitting, error, onCancel, onSubmit }: AssetFormProps) {
  const [values, setValues] = useState<AssetCreate>({
    inventoryCode: asset?.inventoryCode ?? "",
    name: asset?.name ?? "",
    location: asset?.location ?? "",
    description: asset?.description ?? "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const setValue = (field: keyof AssetCreate, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: "" }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = assetSchema.safeParse(values);
    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) nextErrors[String(issue.path[0])] = issue.message;
      setFieldErrors(nextErrors);
      return;
    }
    await onSubmit(result.data);
  };

  return (
    <section className="panel asset-editor" aria-labelledby="asset-form-title">
      <div className="panel-heading">
        <span className="form-step" aria-hidden="true">01</span>
        <div>
          <h2 id="asset-form-title">{asset ? `Uredi ${asset.inventoryCode}` : "Dodaj napravo"}</h2>
          <p>Podatki za enolično prepoznavo naprave.</p>
        </div>
      </div>
      <form className="entity-form" onSubmit={handleSubmit} noValidate>
        <label>
          Inventarna oznaka
          <input
            placeholder="npr. LAB-MIK-012"
            value={values.inventoryCode}
            onChange={(event) => setValue("inventoryCode", event.target.value)}
            maxLength={40}
            autoFocus
            aria-invalid={Boolean(fieldErrors.inventoryCode)}
          />
          {fieldErrors.inventoryCode && <small className="field-error">{fieldErrors.inventoryCode}</small>}
        </label>
        <label>
          Ime naprave
          <input
            placeholder="npr. Optični mikroskop"
            value={values.name}
            onChange={(event) => setValue("name", event.target.value)}
            maxLength={100}
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name && <small className="field-error">{fieldErrors.name}</small>}
        </label>
        <label>
          Lokacija
          <input
            placeholder="npr. Laboratorij 2.18"
            value={values.location}
            onChange={(event) => setValue("location", event.target.value)}
            maxLength={100}
            aria-invalid={Boolean(fieldErrors.location)}
          />
          {fieldErrors.location && <small className="field-error">{fieldErrors.location}</small>}
        </label>
        <label className="form-span">
          Opis
          <textarea
            placeholder="Kratek opis naprave"
            value={values.description}
            onChange={(event) => setValue("description", event.target.value)}
            maxLength={1000}
            rows={3}
          />
          {fieldErrors.description && <small className="field-error">{fieldErrors.description}</small>}
        </label>
        {error && <p className="form-error form-span" role="alert">{error}</p>}
        <div className="form-actions form-span">
          <button className="secondary-button" type="button" onClick={onCancel} disabled={submitting}>Prekliči</button>
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? "Shranjujem …" : asset ? "Shrani spremembe" : "Dodaj napravo"}
          </button>
        </div>
      </form>
    </section>
  );
}
