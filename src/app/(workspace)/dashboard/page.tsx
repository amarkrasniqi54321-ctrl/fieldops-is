"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { EmptyState, ErrorState, LoadingState } from "@/components/state-panel";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { fieldOpsClient, type Asset, type Ticket } from "@/lib/api";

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
    Promise.all([fieldOpsClient.listAssets(), fieldOpsClient.listTickets()])
      .then(([assets, tickets]) => {
        if (active) setData({ assets: assets.items, tickets: tickets.items });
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

  return (
    <>
      <PageHeading
        eyebrow={isAdmin ? "Skrbniški pregled" : "Moje delo"}
        title={`Pozdravljeni, ${session?.user.displayName.split(" ")[0] ?? ""}.`}
        description={isAdmin ? "Pregled prijav, ki čakajo na obravnavo." : "Vaše dodeljene prijave na enem mestu."}
        action={isAdmin ? undefined : <Link className="primary-button" href="/tickets/new">+ Prijavi okvaro</Link>}
      />

      <section className="dashboard-layout" aria-label="Delovni pregled">
        <div className="dashboard-main">
          {nextTicket ? (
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
          )}

          <section className="panel recent-panel" aria-labelledby="active-tickets-title">
            <div className="panel-heading">
              <h2 id="active-tickets-title">{isAdmin ? "Aktivne prijave" : "Moje aktivne prijave"}</h2>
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
      </section>
    </>
  );
}
