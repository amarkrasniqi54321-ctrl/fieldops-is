"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { PageHeading } from "@/components/page-heading";
import { AssignmentAssistant } from "@/components/assignment-assistant";
import { useAuth } from "@/components/auth-provider";
import { ErrorState, LoadingState } from "@/components/state-panel";
import { PriorityBadge, StatusBadge } from "@/components/status-badge";
import { TicketForm, type TicketFormValues } from "@/components/ticket-form";
import { fieldOpsClient, type Asset, type Technician, type Ticket, type TicketEvent } from "@/lib/api";
import { loadAllPages } from "@/lib/api/load-all-pages";
import { formatCategory, formatDateTime, formatEvent } from "@/lib/format";

interface TicketDetailData {
  ticket: Ticket;
  asset?: Asset | undefined;
  events: TicketEvent[];
  technicians: Technician[];
}

const loadEvents = (ticketId: string) =>
  loadAllPages((page) => fieldOpsClient.listTicketEvents(ticketId, { page, pageSize: 100 }));

const loadTechnicians = () =>
  loadAllPages((page) => fieldOpsClient.listTechnicians({ page, pageSize: 100 }));

export default function TicketDetailPage() {
  const { session } = useAuth();
  const params = useParams<{ ticketId: string }>();
  const router = useRouter();
  const [data, setData] = useState<TicketDetailData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedTechnicianId, setSelectedTechnicianId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [changingStatus, setChangingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fieldOpsClient.getTicket(params.ticketId),
      loadEvents(params.ticketId),
      loadAllPages((page) => fieldOpsClient.listAssets({ page, pageSize: 100 })),
      session?.user.role === "admin" ? loadTechnicians() : Promise.resolve([]),
    ])
      .then(([ticket, events, assetResult, technicians]) => {
        if (active) {
          setData({
            ticket,
            events,
            asset: assetResult.find((asset) => asset.id === ticket.assetId),
            technicians,
          });
        }
      })
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Nepričakovana napaka."));
    return () => {
      active = false;
    };
  }, [params.ticketId, session?.user.role]);

  if (error) {
    return <ErrorState message={error} action={<Link href="/tickets">← Nazaj na prijave</Link>} />;
  }
  if (!data) return <LoadingState label="Nalagam podrobnosti prijave …" />;

  const mayEdit = data.ticket.status === "OPEN" && (
    session?.user.role === "admin" || session?.user.id === data.ticket.reporterId
  );
  const mayDelete = session?.user.role === "admin" && data.ticket.status === "OPEN" && data.ticket.assignedTechnicianIds.length === 0;
  const mayAssign = session?.user.role === "admin" && data.ticket.status !== "RESOLVED";
  const mayChangeStatus = session?.user.role === "technician"
    && data.ticket.assignedTechnicianIds.includes(session.user.id)
    && data.ticket.status !== "RESOLVED";
  const assignedTechnicians = data.technicians.filter((technician) =>
    data.ticket.assignedTechnicianIds.includes(technician.id),
  );
  const availableTechnicians = data.technicians.filter((technician) =>
    !data.ticket.assignedTechnicianIds.includes(technician.id),
  );
  const statusOrder = ["OPEN", "IN_PROGRESS", "RESOLVED"] as const;
  const statusIndex = statusOrder.indexOf(data.ticket.status);

  const saveTicket = async (values: TicketFormValues) => {
    setSubmitting(true);
    setMutationError(null);
    try {
      const ticket = await fieldOpsClient.updateTicket(data.ticket.id, {
        title: values.title,
        description: values.description,
        priority: values.priority,
        category: values.category,
      });
      const events = await loadEvents(ticket.id);
      setData((current) => current ? { ...current, ticket, events } : current);
      setEditing(false);
      setNotice("Prijava je posodobljena.");
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : "Shranjevanje ni uspelo.");
    } finally {
      setSubmitting(false);
    }
  };

  const deleteTicket = async () => {
    if (!window.confirm("Umaknem to prijavo?")) return;
    setMutationError(null);
    try {
      await fieldOpsClient.deleteTicket(data.ticket.id);
      router.push("/tickets");
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : "Umik ni uspel.");
    }
  };

  const assignTechnician = async () => {
    if (!selectedTechnicianId) {
      setAssignmentError("Izberi tehnika.");
      return;
    }
    setAssigning(true);
    setAssignmentError(null);
    try {
      await fieldOpsClient.assignTechnician(data.ticket.id, { technicianId: selectedTechnicianId });
      const [ticket, events, technicians] = await Promise.all([
        fieldOpsClient.getTicket(data.ticket.id),
        loadEvents(data.ticket.id),
        loadTechnicians(),
      ]);
      setData((current) => current ? {
        ...current,
        ticket,
        events,
        technicians,
      } : current);
      setSelectedTechnicianId("");
      setNotice("Dodelitev je dodana.");
    } catch (cause) {
      setAssignmentError(cause instanceof Error ? cause.message : "Dodelitev ni uspela.");
    } finally {
      setAssigning(false);
    }
  };

  const refreshAssignment = async () => {
    const [ticket, events, technicians] = await Promise.all([
      fieldOpsClient.getTicket(data.ticket.id),
      loadEvents(data.ticket.id),
      loadTechnicians(),
    ]);
    setData((current) => current ? { ...current, ticket, events, technicians } : current);
    setNotice("Dodelitev je dodana.");
  };

  const changeStatus = async () => {
    if (!mayChangeStatus) return;
    const status = data.ticket.status === "OPEN" ? "IN_PROGRESS" : "RESOLVED";
    setChangingStatus(true);
    setStatusError(null);
    setNotice(null);
    try {
      const ticket = await fieldOpsClient.changeTicketStatus(data.ticket.id, { status });
      const events = await loadEvents(ticket.id);
      setData((current) => current ? { ...current, ticket, events } : current);
      setNotice(status === "IN_PROGRESS" ? "Obravnava se je začela." : "Prijava je zaključena.");
    } catch (cause) {
      setStatusError(cause instanceof Error ? cause.message : "Sprememba statusa ni uspela.");
    } finally {
      setChangingStatus(false);
    }
  };

  return (
    <>
      <Link className="back-link" href="/tickets">← Nazaj na prijave</Link>
      <PageHeading
        eyebrow={data.asset?.inventoryCode}
        title={data.ticket.title}
        description={`${data.asset?.name ?? "Neznana naprava"} · ${data.asset?.location ?? "Lokacija ni znana"}`}
        action={
          <div className="heading-action-cluster">
            <div className="heading-badges"><PriorityBadge priority={data.ticket.priority} /><StatusBadge status={data.ticket.status} /></div>
            {mayEdit && <button className="secondary-button" type="button" onClick={() => { setEditing(true); setNotice(null); }}>Uredi prijavo</button>}
            {mayDelete && <button className="secondary-button danger-text" type="button" onClick={deleteTicket}>Umakni prijavo</button>}
            {mayChangeStatus && (
              <button className="primary-button" type="button" disabled={changingStatus} onClick={changeStatus}>
                {changingStatus
                  ? "Posodabljam …"
                  : data.ticket.status === "OPEN"
                    ? "Začni obravnavo"
                    : "Zaključi prijavo"}
              </button>
            )}
          </div>
        }
      />

      {editing && (
        <section className="panel entity-editor">
          <TicketForm
            assets={data.asset ? [data.asset] : []}
            ticket={data.ticket}
            submitting={submitting}
            error={mutationError}
            onCancel={() => { setEditing(false); setMutationError(null); }}
            onSubmit={saveTicket}
          />
        </section>
      )}
      {notice && <p className="notice notice-success" role="status">{notice}</p>}
      {!editing && mutationError && <p className="notice notice-error" role="alert">{mutationError}</p>}
      {statusError && <p className="notice notice-error" role="alert">{statusError}</p>}

      <section className="detail-grid">
        <div className="detail-main">
          <article className="panel detail-copy">
            <p className="eyebrow">Opis težave</p>
            <p className="ticket-description">{data.ticket.description}</p>
            <dl className="detail-list">
              <div><dt>Kategorija</dt><dd>{formatCategory(data.ticket.category)}</dd></div>
              <div><dt>Ustvarjeno</dt><dd>{formatDateTime(data.ticket.createdAt)}</dd></div>
              <div><dt>Posodobljeno</dt><dd>{formatDateTime(data.ticket.updatedAt)}</dd></div>
              {data.ticket.resolvedAt && <div><dt>Zaključeno</dt><dd>{formatDateTime(data.ticket.resolvedAt)}</dd></div>}
              <div><dt>Dodelitve</dt><dd>{data.ticket.assignedTechnicianIds.length || "Brez dodelitve"}</dd></div>
            </dl>
          </article>

        {session?.user.role === "admin" && (
          <section className="panel assignment-panel" aria-labelledby="assignment-title">
            <div className="panel-heading">
              <div><p className="eyebrow">Izvajalci</p><h2 id="assignment-title">Dodeljeni tehniki</h2></div>
            </div>
            {assignedTechnicians.length > 0 ? (
              <ul className="technician-list">
                {assignedTechnicians.map((technician) => (
                  <li key={technician.id}>
                    <strong>{technician.displayName}</strong>
                    <span>{technician.activeTicketCount} aktivnih prijav</span>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">Prijava še nima dodeljenega tehnika.</p>}
            {mayAssign && availableTechnicians.length > 0 && (
              <div className="assignment-form">
                <label htmlFor="assignment-technician">Tehnik za dodelitev</label>
                <div>
                  <select
                    id="assignment-technician"
                    value={selectedTechnicianId}
                    onChange={(event) => { setSelectedTechnicianId(event.target.value); setAssignmentError(null); }}
                  >
                    <option value="">Izberi aktivnega tehnika</option>
                    {availableTechnicians.map((technician) => (
                      <option key={technician.id} value={technician.id}>
                        {technician.displayName} · {technician.activeTicketCount} aktivnih
                      </option>
                    ))}
                  </select>
                  <button className="primary-button" type="button" disabled={assigning} onClick={assignTechnician}>
                    {assigning ? "Dodeljujem …" : "Dodeli tehnika"}
                  </button>
                </div>
                {assignmentError && <p className="form-error" role="alert">{assignmentError}</p>}
              </div>
            )}
            {mayAssign && availableTechnicians.length === 0 && <p className="muted assignment-complete">Vsi aktivni tehniki so že dodeljeni.</p>}
            {mayAssign && availableTechnicians.length > 0 && (
              <AssignmentAssistant key={`${session.user.id}:${data.ticket.id}:${data.ticket.updatedAt}`} ticketId={data.ticket.id} onAssigned={refreshAssignment} />
            )}
          </section>
        )}

          {session?.user.role === "technician" && data.ticket.assignedTechnicianIds.includes(session.user.id) && (
            <section className="panel status-flow-panel" aria-label="Potek obravnave">
              <h2>Potek obravnave</h2>
              <ol className="status-flow">
                {statusOrder.map((status, index) => (
                  <li className={index === statusIndex ? "current" : index < statusIndex ? "done" : ""} key={status}>
                    <span>{index < statusIndex ? "✓" : index + 1}</span>
                    {status === "OPEN" ? "Odprta" : status === "IN_PROGRESS" ? "V obravnavi" : "Rešena"}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>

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
