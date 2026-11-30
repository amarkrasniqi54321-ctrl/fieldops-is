"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/components/auth-provider";
import { useMockApi } from "@/lib/api";

const DEMO_ACCOUNTS = [
  { label: "Skrbnik", email: "admin@fieldops.local", hint: "Upravljanje opreme in dodelitev" },
  { label: "Tehnik", email: "tech@fieldops.local", hint: "Prijave okvar in sprememba statusa" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState(useMockApi ? DEMO_ACCOUNTS[1]!.email : "");
  const [password, setPassword] = useState(useMockApi ? "demo" : "");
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
    setEmail(accountEmail);
    setPassword("demo");
    setError(null);
  };

  return (
    <main className="login-page">
      <section className="login-story" aria-label="Predstavitev sistema">
        <BrandMark />
        <div className="story-copy">
          <p className="eyebrow light">Oprema · prijave · obravnava</p>
          <h1>Vsaka okvara ima svoj potek.</h1>
          <p>Prijave, dodelitve in zgodovina dela z opremo na enem mestu.</p>
        </div>
        <p className="story-footer">FieldOps / delovni prostor</p>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-heading">
            <p className="eyebrow">Delovni prostor</p>
            <h2>Prijava v FieldOps</h2>
            <p>{useMockApi ? "Za razvoj izberi demo račun." : "Prijavi se s svojim uporabniškim računom."}</p>
          </div>

          {useMockApi && <div className="demo-accounts">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                className={email === account.email ? "demo-account selected" : "demo-account"}
                type="button"
                key={account.email}
                onClick={() => chooseAccount(account.email)}
              >
                <span className="demo-avatar" aria-hidden="true">{account.label[0]}</span>
                <span><strong>{account.label}</strong><small>{account.hint}</small></span>
              </button>
            ))}
          </div>}

          <form onSubmit={handleSubmit}>
            <label>E-poštni naslov
              <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </label>
            <label>Geslo
              <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button full-width" type="submit" disabled={submitting}>
              {submitting ? "Prijavljam …" : "Prijava"}
            </button>
          </form>
          {useMockApi && <p className="mock-disclaimer">
            Trenutno je priklopljen mock odjemalec. Geslo za oba računa je <code>demo</code>.
          </p>}
        </div>
      </section>
    </main>
  );
}
