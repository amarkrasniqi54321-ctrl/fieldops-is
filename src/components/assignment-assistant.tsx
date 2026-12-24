"use client";

import { useEffect, useRef, useState } from "react";
import { fieldOpsClient, type AssignmentRecommendation } from "@/lib/api";

export function AssignmentAssistant({ ticketId, onAssigned }: {
  ticketId: string;
  onAssigned: () => Promise<void>;
}) {
  const [recommendation, setRecommendation] = useState<AssignmentRecommendation | null>(null);
  const [busy, setBusy] = useState<"recommend" | "confirm" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const busyRef = useRef(false);

  useEffect(() => () => { generation.current += 1; }, []);

  const recommend = async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    const current = ++generation.current;
    setRecommendation(null);
    setError(null);
    setBusy("recommend");
    try {
      const result = await fieldOpsClient.recommendAssignment(ticketId);
      if (current !== generation.current) return;
      if (result.ticketId !== ticketId) throw new Error("Predlog se ne ujema s prijavo. Osveži stran.");
      setRecommendation(result);
    } catch (cause) {
      if (current === generation.current) setError(cause instanceof Error ? cause.message : "Predloga ni bilo mogoče pridobiti.");
    } finally {
      if (current === generation.current) { busyRef.current = false; setBusy(null); }
    }
  };

  const reject = () => {
    if (busyRef.current) return;
    generation.current += 1;
    setRecommendation(null);
    setError(null);
  };

  const confirm = async () => {
    const selected = recommendation;
    if (busyRef.current || !selected || selected.ticketId !== ticketId) return;
    busyRef.current = true;
    const current = ++generation.current;
    setError(null);
    setBusy("confirm");
    try {
      await fieldOpsClient.confirmAssignment(selected.ticketId, selected.technician.id);
      if (current !== generation.current) return;
      setRecommendation(null);
      await onAssigned();
    } catch (cause) {
      if (current === generation.current) {
        setRecommendation(null);
        setError(`${cause instanceof Error ? cause.message : "Dodelitev ni uspela."} Osveži prijavo pred novim poskusom.`);
      }
    } finally {
      if (current === generation.current) { busyRef.current = false; setBusy(null); }
    }
  };

  return (
    <div className="assignment-assistant">
      <h3>Predlog tehnika</h3>
      <p className="muted">Preglej predlog. Dodelitev nastane šele po tvoji potrditvi.</p>
      <button className="secondary-button" type="button" disabled={busy !== null} onClick={recommend}>
        {busy === "recommend" ? "Pripravljam predlog …" : "Predlagaj tehnika"}
      </button>
      {recommendation && (
        <div className="notice" role="group" aria-label="Predlog za potrditev">
          <strong>{recommendation.technician.displayName}</strong>
          <p>{recommendation.reason}</p>
          <div className="heading-action-cluster">
            <button className="primary-button" type="button" disabled={busy !== null} onClick={confirm}>
              {busy === "confirm" ? "Potrjujem …" : "Potrdi dodelitev"}
            </button>
            <button className="secondary-button" type="button" disabled={busy !== null} onClick={reject}>Zavrni</button>
          </div>
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}
