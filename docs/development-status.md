# Stanje razvoja FieldOps

## Phase 3: strežniška prijava

Predlog je združen v `main`, združitveni commit je označen s tagom `proposal`, ADR 0001 pa je po potrditvi obeh članov v Issue #15 sprejet. Potrjeni ponudniki za poznejšo brezplačno namestitev so Render, Neon in Groq; lokalni temelj ne potrebuje nobene zunanje storitve.

Phase 1 in Phase 2 sta združeni v `main`. Na veji `feature/backend-auth` je poleg njunega temelja izvedeno:

- Next.js App Router s strogim TypeScriptom in ESLintom;
- validacija strežniškega `DATABASE_URL` z Zod;
- Prisma 6 shema za User, Asset, Ticket, Assignment in TicketEvent;
- začetna migracija z indeksi, tujimi ključi, enoličnostjo dodelitev in CHECK za `resolvedAt`;
- ponovljiv insert-only seed z lokalnimi gesli in fiksnimi demo UUID;
- ločena PostgreSQL 17 vsebnika `fieldops_dev` in `fieldops_test`;
- javni `GET /health`, ki preveri bazo z `SELECT 1`;
- saniran odgovor `application/problem+json` s statusom 503 ob nedosegljivi bazi;
- enotski in integracijski testi ter GitHub Actions s PostgreSQL storitvijo.

- `POST /api/auth/login` z Argon2id preverjanjem, JWT veljavnosti 30 minut in javnim uporabniškim DTO;
- `GET /api/auth/me` s preverjanjem podpisa ter aktualne aktivnosti in vloge v bazi;
- generične napake 400/401/403/422/429, omejitev telesa 16 KiB in prijavni limiter v pomnilniku;
- varna skupna lokalna omejitev brez zaupanja poljubnemu `X-Forwarded-For`;
- integracijski auth testi na ločeni testni bazi.

Phase 3 izvaja strežniški del M1, ne pa Amarjevega prijavnega vmesnika ali odjave. Avtorizacija na ravni vlog je pripravljena kot pomočnik, pravice nad konkretnimi viri, CRUD in preostali tokovi M1–M7 pa še niso izvedeni. Enako velja za Android, QR, LLM in agenta. Zunanji Render, Neon in Groq v tej fazi niso bili uporabljeni ali fizično preverjeni; proxy veriga zato še ni potrjena in `AUTH_TRUST_PROXY_HOPS` ostaja 0.

## Lastništvo in sodelovanje

Luka je nosilec `prisma/`, `src/server/`, strežniških Route Handlerjev, integracijskih testov API, `compose.yaml` in CI. Njegova naslednja naloga so strežniška pravila in CRUD za M1–M7.

Amar je nosilec spletnih komponent, `mobile/`, prihodnjega `src/server/ai/` ter odjemalskih in AI testov. Njegovi naslednji nalogi sta prijavni vmesnik in odjava na odjemalcu.

Oba sodelujeva pri arhitekturi, integraciji, skupnih datotekah v `src/app/`, dokumentaciji, pregledovanju kode in zagovoru. Pred spremembo skupne pogodbe ali datoteke drugega nosilca najprej preveriva odprte PR-je in uskladiva prekrivanje.

## Sledenje

- [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14): profesorjeve usmeritve.
- [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15): dokumentacija in potrjene arhitekturne odločitve.
- [Issue #16](https://github.com/is-fri-2026/fieldops-is/issues/16): poenostavitev osnovnega sistema.
- [Issue #17](https://github.com/is-fri-2026/fieldops-is/issues/17): časovnica in mejniki.

Aktualni rezultati avtomatskih preverjanj so vidni v [GitHub Actions](https://github.com/is-fri-2026/fieldops-is/actions). Uspešen CI potrjuje ponovljiv build in teste v svojem okolju, ne pa produkcijske namestitve ali še neizvedenih funkcionalnosti.
