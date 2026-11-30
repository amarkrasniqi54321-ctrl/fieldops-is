"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/components/auth-provider";
import { useMockApi } from "@/lib/api";

const DEMO_ACCOUNTS = [
  { label: "Tehnik", email: "tech@fieldops.local" },
  { label: "Skrbnik", email: "admin@fieldops.local" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedDemoEmail, setSelectedDemoEmail] = useState(DEMO_ACCOUNTS[0]!.email);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login({ email, password });
      router.push("/dashboard");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Prijava ni uspela.");
    } finally {
      setSubmitting(false);
    }
  };

  const chooseAccount = (accountEmail: string) => {
    setSelectedDemoEmail(accountEmail);
    setEmail(accountEmail);
    setPassword("demo");
    setError(null);
  };

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Predstavitev sistema">
        <BrandMark />
        <div className="story-copy">
          <p className="story-label"><span className="story-label-dot" /> FieldOps</p>
          <h1>Vzdrževanje<br />opreme</h1>
          <p>Prijave okvar, dodelitve in zgodovina posegov na enem mestu.</p>
        </div>
        <p className="story-footer">Prijava okvare · Dodelitev tehnika · Sledljiv zaključek</p>
      </section>

      <section className="login-panel">
        {useMockApi && <p className="preview-note"><span /> Predogled · vzorčni podatki</p>}
        <div className="login-card">
          <div className="login-heading">
            <h2>Prijava v FieldOps</h2>
          </div>

          <form onSubmit={handleSubmit}>
            <label><span>E-poštni naslov <span className="required-mark" aria-hidden="true">*</span></span>
              <input type="email" autoComplete="username" placeholder="ime@organizacija.si" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <div className="login-field">
              <label htmlFor="login-password">Geslo <span className="required-mark" aria-hidden="true">*</span></label>
              <span className="password-control">
                <input id="login-password" aria-label="Geslo" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Vnesite geslo" value={password} onChange={(event) => setPassword(event.target.value)} required />
                <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Skrij geslo" : "Prikaži geslo"}>
                  {showPassword ? "Skrij" : "Prikaži"}
                </button>
              </span>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-button full-width" type="submit" disabled={submitting}>
              {submitting ? "Prijavljam …" : "Prijava"}
            </button>
          </form>
          {useMockApi && <div className="demo-picker">
            <p>Izberite demo račun</p>
            <div className="demo-accounts">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  className={selectedDemoEmail === account.email ? "demo-account selected" : "demo-account"}
                  type="button"
                  key={account.email}
                  onClick={() => chooseAccount(account.email)}
                >
                  <span className="demo-icon" aria-hidden="true">
                    {account.label === "Tehnik" ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20.2 7.4a5.2 5.2 0 0 1-6.7 6.7l-6.3 6.3a2.1 2.1 0 0 1-3-3l6.3-6.3a5.2 5.2 0 0 1 6.7-6.7l-3.1 3.1 2.9 2.9 3.2-3Z" /></svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="3" /><path d="M5.5 20a6.5 6.5 0 0 1 13 0" /></svg>
                    )}
                  </span>
                  {account.label}
                </button>
              ))}
            </div>
          </div>}
        </div>
      </section>
    </main>
  );
}
