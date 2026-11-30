"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { AssetForm } from "@/components/asset-form";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-panel";
import { useAuth } from "@/components/auth-provider";
import { fieldOpsClient, type Asset, type AssetCreate } from "@/lib/api";
import { loadAllPages } from "@/lib/api/load-all-pages";

export default function AssetsPage() {
  const { session } = useAuth();
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Asset | "new" | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    loadAllPages((page) => fieldOpsClient.listAssets({ page, pageSize: 100 }))
      .then((items) => active && setAssets(items))
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Nepričakovana napaka."));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("sl");
    if (!assets || !needle) return assets ?? [];
    return assets.filter((asset) =>
      [asset.inventoryCode, asset.name, asset.location].some((value) =>
        value.toLocaleLowerCase("sl").includes(needle),
      ),
    );
  }, [assets, query]);

  const saveAsset = async (input: AssetCreate) => {
    setSubmitting(true);
    setMutationError(null);
    setNotice(null);
    try {
      if (editing === "new") {
        const created = await fieldOpsClient.createAsset(input);
        setAssets((current) => [...(current ?? []), created].sort((a, b) => a.inventoryCode.localeCompare(b.inventoryCode, "sl")));
        setNotice(`Naprava ${created.inventoryCode} je dodana.`);
      } else if (editing) {
        const updated = await fieldOpsClient.updateAsset(editing.id, input);
        setAssets((current) => (current ?? []).map((asset) => asset.id === updated.id ? updated : asset));
        setNotice(`Naprava ${updated.inventoryCode} je posodobljena.`);
      }
      setEditing(null);
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : "Shranjevanje ni uspelo.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteAsset = async (asset: Asset) => {
    if (!window.confirm(`Izbrišem napravo ${asset.inventoryCode}?`)) return;
    setMutationError(null);
    setNotice(null);
    try {
      await fieldOpsClient.deleteAsset(asset.id);
      setAssets((current) => (current ?? []).filter((item) => item.id !== asset.id));
      setNotice(`Naprava ${asset.inventoryCode} je izbrisana.`);
    } catch (cause) {
      setNotice(null);
      setMutationError(cause instanceof Error ? cause.message : "Brisanje ni uspelo.");
    }
  };

  if (error) return <ErrorState message={error} />;
  if (!assets) return <LoadingState label="Nalagam evidenco opreme …" />;

  return (
    <>
      <PageHeading
        eyebrow="Evidenca opreme"
        title="Oprema"
        description="Pregled naprav in njihovih lokacij."
        action={
          session?.user.role === "admin" ? (
            <button className="primary-button" type="button" onClick={() => { setEditing("new"); setMutationError(null); }}>
              + Nova naprava
            </button>
          ) : undefined
        }
      />

      {editing && (
        <AssetForm
          key={editing === "new" ? "new" : editing.id}
          asset={editing === "new" ? undefined : editing}
          submitting={submitting}
          error={mutationError}
          onCancel={() => { setEditing(null); setMutationError(null); }}
          onSubmit={saveAsset}
        />
      )}

      {notice && <p className="notice notice-success" role="status">{notice}</p>}
      {!editing && mutationError && <p className="notice notice-error" role="alert">{mutationError}</p>}

      <div className="toolbar">
        <label className="search-field">
          <span className="sr-only">Išči opremo</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
          <input
            type="search"
            placeholder="Išči po oznaki, imenu ali lokaciji"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <span className="result-count">{filtered.length} od {assets.length} naprav</span>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Ni zadetkov" description="Spremeni iskalni niz in poskusi znova." />
      ) : (
        <section className="asset-list panel" aria-label="Seznam opreme">
          <div className="asset-list-head" aria-hidden="true"><span>OZNAKA IN NAPRAVA</span><span>LOKACIJA</span><span>DEJANJA</span></div>
          {filtered.map((asset) => (
            <article className="asset-row" key={asset.id}>
              <div className="asset-identity">
                <span className="asset-list-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10l3 5-3 5H7L4 9l3-5Z"/><path d="M9 14v6m6-6v6M7 20h10"/></svg></span>
                <span><span className="asset-code">{asset.inventoryCode}</span><h2>{asset.name}</h2></span>
              </div>
              <p className="asset-location">{asset.location}</p>
              {session?.user.role === "admin" && (
                <div className="card-actions">
                  <button className="text-button" type="button" onClick={() => { setEditing(asset); setMutationError(null); }}>Uredi</button>
                  <button className="text-button danger-text" type="button" onClick={() => deleteAsset(asset)}>Izbriši</button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
