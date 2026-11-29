# Stanje razvoja FieldOps

## Phase 2: podatkovna osnova

Predlog je združen v `main`, združitveni commit je označen s tagom `proposal`, ADR 0001 pa je po potrditvi obeh članov v Issue #15 sprejet. Potrjeni ponudniki za poznejšo brezplačno namestitev so Render, Neon in Groq; lokalni temelj ne potrebuje nobene zunanje storitve.

Phase 1 je združen v `main`. Na veji `feature/backend-database` je poleg njegovega temelja izvedeno:

- Next.js App Router s strogim TypeScriptom in ESLintom;
- validacija strežniškega `DATABASE_URL` z Zod;
- Prisma 6 shema za User, Asset, Ticket, Assignment in TicketEvent;
- začetna migracija z indeksi, tujimi ključi, enoličnostjo dodelitev in CHECK za `resolvedAt`;
- ponovljiv insert-only seed z lokalnimi gesli in fiksnimi demo UUID;
- ločena PostgreSQL 17 vsebnika `fieldops_dev` in `fieldops_test`;
- javni `GET /health`, ki preveri bazo z `SELECT 1`;
- saniran odgovor `application/problem+json` s statusom 503 ob nedosegljivi bazi;
- enotski in integracijski testi ter GitHub Actions s PostgreSQL storitvijo.

Phase 2 zagotavlja samo obstojnost. JWT, avtorizacija, normalizacija vhodov, storitvena poslovna pravila, CRUD in tokovi M1–M7 še niso izvedeni. Enako velja za spletni uporabniški vmesnik, Android, QR, LLM in agenta. Zunanji Render, Neon in Groq v tej fazi niso bili uporabljeni ali fizično preverjeni.

## Lastništvo in sodelovanje

Luka je nosilec `prisma/`, `src/server/`, strežniških Route Handlerjev, integracijskih testov API, `compose.yaml` in CI. Njegove naslednje naloge so avtentikacija, avtorizacija in strežniška pravila M1–M7.

Amar je nosilec spletnih komponent, `mobile/`, prihodnjega `src/server/ai/` ter odjemalskih in AI testov. Njegova naslednja naloga v 5. tednu je zasnova spletnega vmesnika brez poseganja v še nedokončano domensko pogodbo.

Oba sodelujeva pri arhitekturi, integraciji, skupnih datotekah v `src/app/`, dokumentaciji, pregledovanju kode in zagovoru. Pred spremembo skupne pogodbe ali datoteke drugega nosilca najprej preveriva odprte PR-je in uskladiva prekrivanje.

## Sledenje

- [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14): profesorjeve usmeritve.
- [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15): dokumentacija in potrjene arhitekturne odločitve.
- [Issue #16](https://github.com/is-fri-2026/fieldops-is/issues/16): poenostavitev osnovnega sistema.
- [Issue #17](https://github.com/is-fri-2026/fieldops-is/issues/17): časovnica in mejniki.

Aktualni rezultati avtomatskih preverjanj so vidni v [GitHub Actions](https://github.com/is-fri-2026/fieldops-is/actions). Uspešen CI potrjuje ponovljiv build in teste v svojem okolju, ne pa produkcijske namestitve ali še neizvedenih funkcionalnosti.
