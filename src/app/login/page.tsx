"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { useAuth } from "@/components/auth-provider";

const DEMO_ACCOUNTS = [
  { label: "Skrbnik", email: "admin@fieldops.local", hint: "Upravljanje opreme in dodelitev" },
  { label: "Tehnik", email: "tech@fieldops.local", hint: "Prijave okvar in sprememba statusa" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState(DEMO_ACCOUNTS[1].email);
  const [password, setPassword] = useState("demo");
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
          <p className="eyebrow light">Vzdrževanje brez ugibanja</p>
          <h1>Od prijavljene okvare do jasne rešitve.</h1>
          <p>
            FieldOps poveže opremo, odgovorne tehnike in časovnico dela, da nobena prijava ne izgine med
            sporočili.
          </p>
        </div>
        <div className="story-metrics" aria-label="Prednosti sistema">
          <div>
            <strong>1</strong>
            <span>skupna evidenca</span>
          </div>
          <div>
            <strong>3</strong>
            <span>jasni statusi</span>
          </div>
          <div>
            <strong>100 %</strong>
            <span>sledljiva zgodovina</span>
          </div>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <div className="login-heading">
            <p className="eyebrow">Dobrodošli nazaj</p>
            <h2>Prijava v FieldOps</h2>
            <p>Za razvoj izberi enega od pogodbeno skladnih demo računov.</p>
          </div>

          <div className="demo-accounts">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                className={email === account.email ? "demo-account selected" : "demo-account"}
                type="button"
                key={account.email}
                onClick={() => chooseAccount(account.email)}
              >
                <span className="demo-avatar" aria-hidden="true">
                  {account.label[0]}
                </span>
                <span>
                  <strong>{account.label}</strong>
                  <small>{account.hint}</small>
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            <label>
              E-poštni naslov
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label>
              Geslo
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="primary-button full-width" type="submit" disabled={submitting}>
              {submitting ? "Prijavljam …" : "Prijava"}
            </button>
          </form>
          <p className="mock-disclaimer">
            Trenutno je priklopljen mock odjemalec. Geslo za oba računa je <code>demo</code>.
          </p>
        </div>
      </section>
    </main>
  );
}
