"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-panel";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { fieldOpsClient, type Asset, type Ticket } from "@/lib/api";
import { loadAllPages } from "@/lib/api/load-all-pages";

interface DashboardData {
  assets: Asset[];
  tickets: Ticket[];
}

export default function DashboardPage() {
  const { session } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      loadAllPages((page) => fieldOpsClient.listAssets({ page, pageSize: 100 })),
      loadAllPages((page) => fieldOpsClient.listTickets({ page, pageSize: 100 })),
    ])
      .then(([assets, tickets]) => {
        if (active) setData({ assets, tickets });
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Nepričakovana napaka.");
      });
    return () => { active = false; };
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState label="Pripravljam pregled …" />;

  const isAdmin = session?.user.role === "admin";
  const activeTickets = data.tickets.filter((ticket) => ticket.status !== "RESOLVED");
  const myTickets = isAdmin
    ? activeTickets
    : activeTickets.filter((ticket) => ticket.assignedTechnicianIds.includes(session?.user.id ?? ""));
  const nextTicket = isAdmin
    ? myTickets.find((ticket) => ticket.status === "OPEN" && ticket.assignedTechnicianIds.length === 0)
    : myTickets.find((ticket) => ticket.status === "IN_PROGRESS") ?? myTickets[0];
  const shownTickets = myTickets.slice(0, 5);
  const nextAsset = data.assets.find((asset) => asset.id === nextTicket?.assetId);
  const unassignedCount = activeTickets.filter((ticket) => ticket.assignedTechnicianIds.length === 0).length;
  const metrics = [
    { label: "Oprema", value: data.assets.length, tone: "blue", symbol: "▣" },
    { label: "Odprte prijave", value: data.tickets.filter((ticket) => ticket.status === "OPEN").length, tone: "red", symbol: "!" },
    { label: "V obravnavi", value: data.tickets.filter((ticket) => ticket.status === "IN_PROGRESS").length, tone: "amber", symbol: "◷" },
    { label: "Rešene prijave", value: data.tickets.filter((ticket) => ticket.status === "RESOLVED").length, tone: "green", symbol: "✓" },
  ];

  return (
    <>
      <PageHeading
        eyebrow={isAdmin ? "Skrbniški pregled" : "Moje delo"}
        title={`${isAdmin ? "Dobro jutro" : "Pozdravljeni"}, ${session?.user.displayName.split(" ")[0] ?? ""}.`}
        description={isAdmin ? "Stanje opreme in prijav na enem mestu." : "Vaše dodeljene prijave in naslednji koraki."}
        action={isAdmin ? undefined : <Link className="primary-button" href="/tickets/new">+ Prijavi okvaro</Link>}
      />

      {isAdmin && <section className="metrics" aria-label="Stanje prijav in opreme">
        {metrics.map((metric) => <article key={metric.label}>
          <span className={`metric-icon ${metric.tone}`} aria-hidden="true">{metric.symbol}</span>
          <div><small>{metric.label}</small><strong>{metric.value}</strong></div>
        </article>)}
      </section>}

      <section className={isAdmin ? "dashboard-grid" : "dashboard-layout"} aria-label="Delovni pregled">
        <div className="dashboard-main">
          {!isAdmin && (nextTicket ? (
            <article className="next-action">
              <p className="eyebrow">Naslednji korak</p>
              <h2>{isAdmin ? "Dodeli tehnika" : nextTicket.status === "OPEN" ? "Začni obravnavo" : "Nadaljuj obravnavo"}</h2>
              <p className="next-action-title">{nextTicket.title}</p>
              <p className="next-action-meta">{nextAsset?.name ?? "Neznana naprava"}{nextAsset?.location ? ` · ${nextAsset.location}` : ""}</p>
              <Link className="primary-button" href={`/tickets/${nextTicket.id}`}>Odpri prijavo</Link>
            </article>
          ) : (
            <EmptyState
              title={isAdmin ? "Ni prijave za dodelitev" : "Ni dodeljene aktivne prijave"}
              description={isAdmin ? "Preverite vse prijave v delovnem seznamu." : "Ko vam skrbnik dodeli prijavo, bo prikazana tukaj."}
            />
          ))}

          <section className="panel recent-panel" aria-labelledby="active-tickets-title">
            <div className="panel-heading">
              <h2 id="active-tickets-title">{isAdmin ? "Zadnje aktivne prijave" : "Moje aktivne prijave"}</h2>
              <Link href="/tickets">Vse prijave →</Link>
            </div>
            {shownTickets.length ? (
              <div className="ticket-stack">
                {shownTickets.map((ticket) => {
                  const asset = data.assets.find((item) => item.id === ticket.assetId);
                  return (
                    <Link className="ticket-row" href={`/tickets/${ticket.id}`} key={ticket.id}>
                      <span className="ticket-main">
                        <strong>{ticket.title}</strong>
                        <small>{asset?.name ?? "Neznana naprava"}{asset?.inventoryCode ? ` · ${asset.inventoryCode}` : ""}</small>
                      </span>
                      <span className="ticket-badges"><PriorityBadge priority={ticket.priority} /><StatusBadge status={ticket.status} /></span>
                      <span className="row-arrow" aria-hidden="true">→</span>
                    </Link>
                  );
                })}
              </div>
            ) : <p className="muted">Trenutno ni aktivnih prijav.</p>}
          </section>
        </div>
        {isAdmin && <aside className="dashboard-side">
          <section className="panel attention-panel">
            <div className="panel-heading"><h2>Zahteva pozornost</h2><span className="attention-count">{unassignedCount}</span></div>
            {unassignedCount ? <Link className="attention-link" href="/tickets">
              <span className="attention-symbol" aria-hidden="true">!</span>
              <span><strong>{unassignedCount} {unassignedCount === 1 ? "prijava brez tehnika" : "prijav brez tehnika"}</strong><small>Odpri seznam prijav</small></span>
              <span aria-hidden="true">→</span>
            </Link> : <p className="attention-empty">Vse aktivne prijave imajo dodeljenega tehnika.</p>}
          </section>
        </aside>}
      </section>
    </>
  );
}
