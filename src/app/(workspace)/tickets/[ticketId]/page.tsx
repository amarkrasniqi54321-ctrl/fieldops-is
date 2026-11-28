"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { ErrorState, LoadingState } from "@/components/state-panel";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { fieldOpsClient, type Asset, type Ticket, type TicketEvent } from "@/lib/api";
import { formatCategory, formatDateTime, formatEvent } from "@/lib/format";

interface TicketDetailData {
  ticket: Ticket;
  asset?: Asset;
  events: TicketEvent[];
}

export default function TicketDetailPage() {
  const params = useParams<{ ticketId: string }>();
  const [data, setData] = useState<TicketDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fieldOpsClient.getTicket(params.ticketId),
      fieldOpsClient.listTicketEvents(params.ticketId),
      fieldOpsClient.listAssets(),
    ])
      .then(([ticket, eventResult, assetResult]) => {
        if (active) {
          setData({
            ticket,
            events: eventResult.items,
            asset: assetResult.items.find((asset) => asset.id === ticket.assetId),
          });
        }
      })
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Nepričakovana napaka."));
    return () => {
      active = false;
    };
  }, [params.ticketId]);

  if (error) {
    return <ErrorState message={error} action={<Link href="/tickets">← Nazaj na prijave</Link>} />;
  }
  if (!data) return <LoadingState label="Nalagam podrobnosti prijave …" />;

  return (
    <>
      <Link className="back-link" href="/tickets">← Nazaj na prijave</Link>
      <PageHeading
        eyebrow={data.asset?.inventoryCode}
        title={data.ticket.title}
        description={`${data.asset?.name ?? "Neznana naprava"} · ${data.asset?.location ?? "Lokacija ni znana"}`}
        action={<div className="heading-badges"><PriorityBadge priority={data.ticket.priority} /><StatusBadge status={data.ticket.status} /></div>}
      />

      <section className="detail-grid">
        <article className="panel detail-copy">
          <p className="eyebrow">Opis težave</p>
          <p className="ticket-description">{data.ticket.description}</p>
          <dl className="detail-list">
            <div><dt>Kategorija</dt><dd>{formatCategory(data.ticket.category)}</dd></div>
            <div><dt>Ustvarjeno</dt><dd>{formatDateTime(data.ticket.createdAt)}</dd></div>
            <div><dt>Posodobljeno</dt><dd>{formatDateTime(data.ticket.updatedAt)}</dd></div>
            <div><dt>Dodelitve</dt><dd>{data.ticket.assignedTechnicianIds.length || "Brez dodelitve"}</dd></div>
          </dl>
        </article>

        <aside className="panel timeline-panel">
          <div className="panel-heading"><div><p className="eyebrow">Sledljivost</p><h2>Časovnica</h2></div></div>
          {data.events.length === 0 ? (
            <p className="muted">Za to prijavo še ni prikazanih dogodkov.</p>
          ) : (
            <ol className="timeline">
              {data.events.map((event) => (
                <li key={event.id}>
                  <span className="timeline-dot" aria-hidden="true" />
                  <div><strong>{formatEvent(event.eventType)}</strong><time>{formatDateTime(event.createdAt)}</time></div>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </section>
    </>
  );
}
