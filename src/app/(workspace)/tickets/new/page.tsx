"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { PageHeading } from "@/components/page-heading";
import { ErrorState, LoadingState } from "@/components/state-panel";
import { TicketForm, type TicketFormValues } from "@/components/ticket-form";
import { fieldOpsClient, type Asset } from "@/lib/api";
import { loadAllPages } from "@/lib/api/load-all-pages";

export default function NewTicketPage() {
  const { session } = useAuth();
  const router = useRouter();
  const [assets, setAssets] = useState<Asset[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    loadAllPages((page) => fieldOpsClient.listAssets({ page, pageSize: 100 }))
      .then((items) => active && setAssets(items))
      .catch((cause) => active && setError(cause instanceof Error ? cause.message : "Nalaganje ni uspelo."));
    return () => { active = false; };
  }, []);

  if (session?.user.role !== "technician") {
    return <ErrorState message="Samo tehnik lahko prijavi novo okvaro." action={<Link href="/tickets">← Nazaj na prijave</Link>} />;
  }
  if (error && !assets) {
    return <ErrorState message={error} action={<Link href="/tickets">← Nazaj na prijave</Link>} />;
  }
  if (!assets) return <LoadingState label="Nalagam naprave …" />;
  if (assets.length === 0) return <ErrorState message="Pred prijavo okvare mora obstajati naprava." />;

  const submit = async (values: TicketFormValues) => {
    setSubmitting(true);
    setError(null);
    try {
      const ticket = await fieldOpsClient.createTicket(values);
      router.push(`/tickets/${ticket.id}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Prijave ni bilo mogoče oddati.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Link className="back-link" href="/tickets">← Nazaj na prijave</Link>
      <PageHeading eyebrow="Nova okvara" title="Prijavi težavo" description="Izberi napravo in jasno opiši opaženo težavo." />
      <section className="panel entity-editor">
        <TicketForm assets={assets} submitting={submitting} error={error} onCancel={() => router.push("/tickets")} onSubmit={submit} onSuggest={(description) => fieldOpsClient.suggestTicket(description)} />
      </section>
    </>
  );
}
