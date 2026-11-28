"use client";

import { useEffect, useMemo, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-panel";
import { useAuth } from "@/components/auth-provider";
import { fieldOpsClient, type Asset } from "@/lib/api";

export default function AssetsPage() {
  const { session } = useAuth();
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fieldOpsClient
      .listAssets()
      .then((result) => active && setAssets(result.items))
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

  if (error) return <ErrorState message={error} />;
  if (!assets) return <LoadingState label="Nalagam evidenco opreme …" />;

  return (
    <>
      <PageHeading
        eyebrow="Evidenca"
        title="Oprema"
        description="Naprave, na katere se navezujejo prijave okvar."
        action={
          session?.user.role === "admin" ? (
            <button className="primary-button" type="button" disabled title="Ustvarjanje sledi v naslednjem PR-ju">
              + Nova naprava
            </button>
          ) : undefined
        }
      />

      <div className="toolbar">
        <label className="search-field">
          <span className="sr-only">Išči opremo</span>
          <span aria-hidden="true">⌕</span>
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
        <section className="asset-grid" aria-label="Seznam opreme">
          {filtered.map((asset) => (
            <article className="asset-card" key={asset.id}>
              <div className="asset-card-top">
                <span className="asset-code">{asset.inventoryCode}</span>
                <span className="asset-health"><span className="dot dot-live" /> Aktivna</span>
              </div>
              <div className="asset-illustration" aria-hidden="true">◇</div>
              <h2>{asset.name}</h2>
              <p>{asset.description}</p>
              <footer>
                <span><small>Lokacija</small><strong>{asset.location}</strong></span>
                <button className="text-button" type="button" disabled title="Podrobnosti sledijo z backend integracijo">
                  Podrobnosti →
                </button>
              </footer>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
