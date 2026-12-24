"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { useAuth } from "@/components/auth-provider";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-panel";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { fieldOpsClient, type Asset, type Ticket, type TicketStatus } from "@/lib/api";
import { loadAllPages } from "@/lib/api/load-all-pages";

const filters: Array<{ value: "ALL" | TicketStatus; label: string }> = [
  { value: "ALL", label: "Vse" },
  { value: "OPEN", label: "Odprte" },
  { value: "IN_PROGRESS", label: "V obravnavi" },
  { value: "RESOLVED", label: "Rešene" },
];

export default function TicketsPage() {
  const { session } = useAuth();
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [status, setStatus] = useState<"ALL" | TicketStatus>("ALL");
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadAllPages((page) => fieldOpsClient.listTickets({ page, pageSize: 100 })),
      loadAllPages((page) => fieldOpsClient.listAssets({ page, pageSize: 100 })),
    ])
      .then(([ticketItems, assetItems]) => {
        if (active) {
          setTickets(ticketItems);
          setAssets(assetItems);
        }
      })
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Nepričakovana napaka."));
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("sl");
    return (tickets ?? []).filter((ticket) => {
      const asset = assets.find((item) => item.id === ticket.assetId);
      const matchesStatus = status === "ALL" || ticket.status === status;
      const matchesQuery =
        !needle ||
        [ticket.title, ticket.description, asset?.name ?? "", asset?.inventoryCode ?? ""].some((value) =>
          value.toLocaleLowerCase("sl").includes(needle),
        );
      return matchesStatus && matchesQuery;
    });
  }, [assets, query, status, tickets]);

  if (error) return <ErrorState message={error} />;
  if (!tickets) return <LoadingState label="Nalagam prijave okvar …" />;

  return (
    <>
      <PageHeading
        eyebrow="Delovni seznam"
        title="Prijave okvar"
        description="Pregled prijav in njihovega stanja."
        action={
          session?.user.role === "technician" ? <Link className="primary-button" href="/tickets/new">+ Nova prijava</Link> : undefined
        }
      />

      <div className="filter-row">
        <div className="segmented-control" aria-label="Filter po statusu">
          {filters.map((filter) => (
            <button
              type="button"
              className={status === filter.value ? "selected" : ""}
              onClick={() => setStatus(filter.value)}
              key={filter.value}
            >
              {filter.label}
            </button>
          ))}
        </div>
        <label className="search-field compact">
          <span className="sr-only">Išči prijave</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>
          <input
            type="search"
            placeholder="Išči prijavo"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Ni prijav" description="Za izbrani filter ni nobene prijave." />
      ) : (
        <section className="ticket-table" aria-label="Prijave okvar">
          <div className="ticket-table-head" aria-hidden="true">
            <span>Prijava</span><span>Naprava</span><span>Prioriteta</span><span>Status</span><span />
          </div>
          {filtered.map((ticket) => {
            const asset = assets.find((item) => item.id === ticket.assetId);
            return (
              <Link className="ticket-table-row" href={`/tickets/${ticket.id}`} key={ticket.id}>
                <span className="table-title">
                  <strong>{ticket.title}</strong>
                </span>
                <span><strong>{asset?.name ?? "Neznana naprava"}</strong><small>{asset?.inventoryCode}</small></span>
                <span><PriorityBadge priority={ticket.priority} /></span>
                <span><StatusBadge status={ticket.status} /></span>
                <span className="row-arrow" aria-hidden="true">→</span>
              </Link>
            );
          })}
        </section>
      )}
    </>
  );
}
