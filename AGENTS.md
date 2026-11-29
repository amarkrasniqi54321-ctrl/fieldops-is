# FieldOps – navodila za asistente

## Projekt in trenutna faza

Predlog pri IS, UL FRI 2026/27. Phase 1 vsebuje Next.js temelj, lokalni bazi, `GET /health`, teste in CI. Phase 2 vsebuje petentitetno Prisma shemo, začetno migracijo, lokalni seed in DB teste. Phase 3 vsebuje strežniško prijavo z JWT, preverjanje trenutnega uporabnika in API teste. Phase 4 vsebuje strežniški Asset CRUD za M2, Phase 5 osnovni strežniški Ticket CRUD in vidnost za M3–M4, Phase 6 strežniško dodeljevanje tehnikov za M5, Phase 7 strežniška prehoda statusov in branje zgodovine za M3 ter M6–M7, Phase 8 povezani backend in transakcijski rollback test, Phase 9 pa produkcijski Docker image, njegov CI smoke test in izključen CD za poznejšo namestitev. Integracijska veja dodaja prijavni UI, odjavo ter Asset in Ticket UI; brskalniški tok s pravim API-jem še ni preverjen. Android, AI in javna namestitev še niso implementirani. Ne izmišljaj človeških pregledov, imen, javnih URL-jev ali rezultatov testov.

## Sklad

Glavne različice: Node.js 22 LTS, Next.js 16, React 19, TypeScript 5, PostgreSQL 17, Prisma 6, Zod 4, Expo SDK 54 z njegovim združljivim React Native. Točne trenutno nameščene različice, vključno z Vitest in ESLint, so v `package.json` in `package-lock.json`. LLM: Groq API prek strežniškega adapterja; model iz konfiguracije se ponovno preveri pred implementacijo.

## Struktura in ukazi

- `src/app/`: Next.js App Router in Route Handlers; tehnični `/health` je izveden, Amar pa je nosilec prihodnjega spletnega vmesnika.
- `src/server/`: Lukov strežniški del; konfiguracija, Prisma, avtentikacija, izvedena storitev Asset in prihodnje poslovne storitve REST.
- `mobile/`: rezervirano za Expo Android.
- `docs/`: predlog; `docs/api/openapi.yaml` je pogodba API.
- `docs/backlog.json`: kanonične zgodbe in dejanske povezave na GitHub.
- `tests/`: izvedljivi enotski in integracijski testi; `api-tests/` povzema izvedeno pokritost in načrt odjemalskih preverjanj.
- `scripts/validate-docs.mjs`: struktura, lokalne povezave in Mermaid.
- `Dockerfile`: večstopenjski Next.js standalone image; `.github/workflows/cd.yml` ostane izključen do dejanske konfiguracije Render in Neon.
- `scripts/check-cloud-db.mjs` in `scripts/seed-cloud.mjs`: stroga preverba neposredne Neon povezave in ročna inicializacija prazne demo baze.
- Namestitev: `npm ci`; bazi: `docker compose up -d --wait postgres-dev postgres-test`; Prisma: `npm run prisma:generate` in `npx --no-install prisma migrate deploy`.
- Lokalni insert-only seed: izpolni prezrto `.env` in zaženi `npm run db:seed`; seed je dovoljen samo za lokalni `fieldops_dev`.
- Preverjanje uporablja oba URL-ja testne baze: migracija, `npm run validate`, `npm run build` in `git diff --check`; razvoj: `npm run dev`.
- Docker preverjanje: `docker build -t fieldops:local .` in HTTP smoke test `/health`, `/api/auth/login` ter `/api/auth/me` proti izključno testni ali lokalni bazi. Pri lokalnem TLS prestrezanju posreduj zaupanja vreden CA le kot BuildKit secret `npm_ca`; ne izklapljaj preverjanja TLS.

## Pravila izvedbe

- Natanko pet glavnih entitet: User, Asset, Ticket, Assignment, TicketEvent. M:N med User in Ticket gre prek Assignment.
- API uporablja DTO in Zod; nikoli ne vrača passwordHash ali dovoljuje mass assignment vlog/avtorstva.
- Poslovna pravila so v storitvah, ne v odjemalcu ali handlerju. Strežnik preveri vlogo, aktivnost in lastništvo/dodelitev pri vsaki zahtevi; ne zaupa samo JWT trditvi o vlogi.
- Prehoda statusa sta samo OPEN → IN_PROGRESS → RESOLVED; izvede ju dodeljeni tehnik.
- Sprememba Ticket/Assignment in TicketEvent sta ena transakcija; ponovno preveri trenutno stanje in uporabi UNIQUE za preprečevanje podvojenih dodelitev. Podrobnosti transakcije so v docs/data-model.md.
- OpenAPI popravi skupaj z API; shemo spreminjaj samo z migracijami.
- Skrivnosti so v strežniškem okolju; v logih ni JWT, gesel, API ključev ali celotnih opisov.
- CD ne aktiviraj in ne konfiguriraj zunanjih računov, dokler niso pripravljeni Render, Neon, njihove skrivnosti in izrecna odločitev ekipe. ADR 0003 do takrat ostane `proposed`.
- Agent uporablja isti API z uporabnikovim JWT. Model ima samo bralni orodji; pisanje sproži ločeni handler po uporabnikovem kliku z JWT, ticketId, technicianId in confirmed: true. Handler ponovno preveri pravice in stanje.
- Aplikacijske vedenjske spremembe zahtevajo poslovne enotske in API integracijske teste. Testi LLM so brez zunanjih klicev.
- Pomembno uporabo UI zabeleži v `docs/ai-usage-log.md`. Ne simuliraj prispevka, commita ali pregleda drugega člana.
- Ne implementiraj nenačrtovanih funkcij. Implementacijski PR lahko združiš po pregledu kode, uspešnem CI in izrecnem dovoljenju nosilca področja; formalna potrditev obeh članov ni potrebna, razen če jo zahtevajo pravila predmeta ali zaščita veje. Skupna potrditev ostaja obvezna za arhitekturne odločitve in spremembe skupne pogodbe API. Ne uporabljaj force pusha ali prepisovanja prispevkov in ne pripisuj neobstoječih človeških potrditev.
- Pred začetkom dela izvedi `git fetch origin --prune --tags`, preveri aktualni `main`, delovno drevo in odprte PR-je. Ne spreminjaj datotek drugega nosilca brez uskladitve.
- Luka je nosilec `prisma/`, `src/server/`, strežniških Route Handlerjev, `tests/api/`, `tests/db/`, `compose.yaml` in CI. Amar je nosilec spletnih komponent, `mobile/`, `src/server/ai/` ter odjemalskih in AI testov. Pri spremembah arhitekture, skupne pogodbe API ali vsebinskem posegu v delo drugega nosilca je potrebna skupna potrditev; običajni implementacijski PR ostane v pristojnosti nosilca področja.

## Obseg, nosilci in časovnica

Najprej M1–M7. Optimistično zaklepanje z `version`, podpisani potrditveni žetoni, `nonce` in napredna idempotenca so poznejše nadgradnje, ne pogoji osnovnega MVP.

Luka Sveti (@luka1222424): model, PostgreSQL, Prisma/migracije, backend/REST, avtentikacija in avtorizacija, poslovna logika, integracijski testi API, Docker/oblak/CI-CD. Amar Krasniqi (@amarkrasniqi54321-ctrl): splet, Android/QR, LLM, agent, uporabniška potrditev, odjemalski testi in testi AI. Cilj je 50 : 50; arhitektura, integracija, dokumentacija, pregled in zagovor so skupni.

5. teden: model/baza/auth in zasnova spleta; 6.: CRUD/API/splet; 7.: Docker/oblak/CI-CD; 8.: vmesni zagovor M1–M7; 9.: Android/QR; 10.: LLM; 11.: agent, dodatna varovala in integracijski testi; 12.: končno testiranje in zagovor.

Potrjeni ponudniki so Render Free, Neon Free in Groq Free. Cilj 0 EUR velja samo znotraj objavljenih kvot; ne aktiviraj plačljivih paketov ali novih ponudnikov brez nove skupne odločitve. Omejitve in način dostave so v ADR 0001 ter `docs/free-tier-feasibility.md`.
