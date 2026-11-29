"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { ErrorState, LoadingState } from "@/components/state-panel";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/components/auth-provider";
import { fieldOpsClient, type Asset, type Ticket } from "@/lib/api";
import { formatDateTime } from "@/lib/format";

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
    return () => {
      active = false;
    };
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState label="Pripravljam delovni pregled …" />;

  const open = data.tickets.filter((ticket) => ticket.status === "OPEN").length;
  const inProgress = data.tickets.filter((ticket) => ticket.status === "IN_PROGRESS").length;
  const highPriority = data.tickets.filter(
    (ticket) => ticket.priority === "HIGH" && ticket.status !== "RESOLVED",
  ).length;

  return (
    <>
      <PageHeading
        eyebrow={session?.user.role === "admin" ? "Skrbniški pregled" : "Moje delo"}
        title={`Pozdravljen${session?.user.displayName.endsWith("a") ? "a" : ""}, ${session?.user.displayName.split(" ")[0]}`}
        description="Najpomembnejše stanje opreme in prijav na enem mestu."
        action={
          <Link className="secondary-button" href="/tickets">
            Preglej prijave
          </Link>
        }
      />

      <section className="metric-grid" aria-label="Ključne metrike">
        <article className="metric-card accent-blue">
          <span className="metric-icon" aria-hidden="true">◇</span>
          <div><strong>{data.assets.length}</strong><span>naprav v evidenci</span></div>
        </article>
        <article className="metric-card accent-orange">
          <span className="metric-icon" aria-hidden="true">!</span>
          <div><strong>{open}</strong><span>odprtih prijav</span></div>
        </article>
        <article className="metric-card accent-teal">
          <span className="metric-icon" aria-hidden="true">↻</span>
          <div><strong>{inProgress}</strong><span>v obravnavi</span></div>
        </article>
        <article className="metric-card accent-red">
          <span className="metric-icon" aria-hidden="true">↑</span>
          <div><strong>{highPriority}</strong><span>visoke prioritete</span></div>
        </article>
      </section>

      <section className="dashboard-grid">
        <article className="panel recent-panel">
          <div className="panel-heading">
            <div><p className="eyebrow">Aktualno</p><h2>Zadnje prijave</h2></div>
            <Link href="/tickets">Vse prijave →</Link>
          </div>
          <div className="ticket-stack">
            {data.tickets.slice(0, 3).map((ticket) => {
              const asset = data.assets.find((item) => item.id === ticket.assetId);
              return (
                <Link className="ticket-row" href={`/tickets/${ticket.id}`} key={ticket.id}>
                  <span className="ticket-mark" aria-hidden="true" />
                  <span className="ticket-main">
                    <strong>{ticket.title}</strong>
                    <small>{asset?.inventoryCode} · {asset?.name}</small>
                  </span>
                  <span className="ticket-badges">
                    <PriorityBadge priority={ticket.priority} />
                    <StatusBadge status={ticket.status} />
                  </span>
                  <time>{formatDateTime(ticket.updatedAt)}</time>
                </Link>
              );
            })}
          </div>
        </article>

        <aside className="panel focus-panel">
          <p className="eyebrow">Naslednji korak</p>
          <h2>{session?.user.role === "admin" ? "Razporedi odprte prijave" : "Preveri dodeljeno delo"}</h2>
          <p>
            {session?.user.role === "admin"
              ? "Odprta prijava CNC rezkalnika še nima dodeljenega tehnika."
              : "Centrifuga v laboratoriju 2.18 je trenutno v obravnavi."}
          </p>
          <Link className="primary-button" href="/tickets">
            Odpri delovni seznam
          </Link>
        </aside>
      </section>
    </>
  );
}
