# FieldOps – upravljanje vzdrževanja opreme s podporo AI

FieldOps razvijamo pri predmetu **Informacijski sistemi, UL FRI, 2026/27**. V manjši delavnici ali laboratoriju želimo povezati prijavo okvare, dodelitev tehnikov in zgodovino obravnave.

Repozitorij: <https://github.com/is-fri-2026/fieldops-is>.

## Avtorja in razdelitev dela

| Član | Glavne odgovornosti |
|---|---|
| Luka Sveti ([@luka1222424](https://github.com/luka1222424)) | Podatkovni model, PostgreSQL, Prisma in migracije; backend in REST API; avtentikacija in avtorizacija; poslovna logika; integracijski testi API; Docker, oblak in CI/CD. |
| Amar Krasniqi ([@amarkrasniqi54321-ctrl](https://github.com/amarkrasniqi54321-ctrl)) | Spletni frontend; Android in QR-kode; integracija LLM; implementacija AI agenta; uporabniška potrditev dejanj agenta; odjemalski testi in testi AI. |

Cilj delitve je 50 : 50 po vloženem delu, ne po številu datotek ali zgodb. Oba sodelujeva pri arhitekturi, integraciji, dokumentaciji, pregledovanju kode in zagovoru. Ob tedenskem pregledu primerjava obremenitev in po potrebi prerazporediva naloge.

## Spletni vmesnik na integracijski veji

Veja `feature/amar-main-integration` povezuje spletni vmesnik z izvedenim API. Privzeto uporablja pravi API na istem izvoru. Lokalni `.env` potrebuje podatkovno bazo, JWT ključ in seed gesla, kot je opisano spodaj. Za ločene Playwright teste se mock vklopi z `NEXT_PUBLIC_USE_MOCK_API=true`; aplikacija v tem načinu pokaže demo računa. V pravem načinu se prijavimo s seed računom, na primer `admin@fieldops.test` ali `tehnik1@fieldops.test`, in geslom, nastavljenim v `.env`. Seje so trenutno v pomnilniku zavihka; po osvežitvi strani se je treba prijaviti znova.

`npm run test:e2e` zažene odjemalske scenarije z mockom. `npm run validate` zahteva testno PostgreSQL bazo. Lokalno preverjanje te veje je izvedlo TypeScript, ESLint, produkcijski build, 23 enotskih testov in 7 namiznih Playwright scenarijev; testi z dejansko bazo čakajo CI na PR.

## Stanje projekta na main pred integracijo

Profesor je predlog odobril v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12); nadaljnje usmeritve so v [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14). Predlog je združen in označen s tagom `proposal`. Phase 1 je vzpostavil Next.js, Prisma, ločeni lokalni bazi PostgreSQL, javni `GET /health`, teste in CI. Phase 2 je dodal petentitetni podatkovni model, začetno migracijo in ponovljiv lokalni seed. Phase 3 izvaja strežniški del M1: prijavo z JWT in preverjanje trenutnega uporabnika. Phase 4 dodaja strežniški Asset CRUD za M2, Phase 5 osnovni strežniški Ticket CRUD in pravila vidnosti za M3–M4, Phase 6 strežniško dodeljevanje tehnikov za M5, Phase 7 dovoljene prehode statusov in branje zgodovine za M3 ter M6–M7, Phase 8 pa povezan integracijski tok backenda in preverjanje transakcijske povrnitve. Uporabniški vmesnik, odjava, Android in AI še niso implementirani.

Najprej izvedemo osnovne uporabniške zgodbe **M1–M7**. Oblak in CI/CD pripravimo v **7. tednu**, vmesni zagovor s celotnim jedrom v **8. tednu**, Android in QR v **9.**, LLM v **10.**, agent in integracijske teste v **11.**, končno preverjanje in zagovor pa v **12. tednu**. Podrobnosti so v [načrtu](docs/proposal.md).

## Lokalni zagon

Potrebujemo Node.js 22, npm 10 in delujoča Docker Engine ter Docker Compose. Po kloniranju izvedemo:

```bash
npm ci
docker compose up -d --wait postgres-dev postgres-test
npm run prisma:generate
npx --no-install prisma migrate deploy
npm run db:seed
npm run dev
```

Razvojna baza `fieldops_dev` je na vratih 5432, testna `fieldops_test` pa na 5433. `.env.example` kopiramo v prezrto `.env`, vpišemo tri različna lokalna seed gesla z najmanj 12 znaki ter ustvarimo 32-bajtni ključ `JWT_SIGNING_KEY` z `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. `AUTH_TRUST_PROXY_HOPS=0` ohrani varno skupno prijavno omejitev, dokler dejanske Render ingress verige ne preverimo. Seed sprejme samo lokalni `fieldops_dev`, ob ponovitvi pa obstoječih fiksnih demo zapisov ali gesel ne prepisuje. Dosegljivost aplikacije in baze preverimo na <http://localhost:3000/health>.

V PowerShellu lahko razvojno okolje pripravimo tako:

```powershell
Copy-Item .env.example .env
Copy-Item .env.test.example .env.test
docker compose up -d --wait postgres-dev postgres-test
npm run prisma:generate
npx --no-install prisma migrate deploy
npm run db:seed
npm run dev
```

Vsebnike po delu varno ustavimo z `docker compose down`. Ukaz namenoma ne uporablja `-v`, zato razvojni podatki ostanejo v lokalnih volumnih.

## Preverjanje

Ob zagnani testni bazi izvedemo:

```powershell
$env:DATABASE_URL='postgresql://fieldops:fieldops_test@localhost:5433/fieldops_test?schema=public'
$env:DIRECT_URL=$env:DATABASE_URL
npx --no-install prisma migrate deploy
npm run validate
npm run build
git diff --check
```

Validacija preveri OpenAPI, Mermaid diagrame, lokalne povezave, TypeScript, ESLint ter enotske in integracijske teste. [CI](.github/workflows/ci.yml) uporablja ločeno PostgreSQL 17 storitev ter ob vsakem PR in spremembi `main` ponovi validacijo in produkcijski build.

## Načrtovana arhitektura

```mermaid
flowchart LR
    Web["Splet: Next.js in TypeScript"] -->|HTTPS in JWT| API["REST API: Next.js Route Handlers in Zod"]
    Mobile["Android: React Native in Expo"] -->|HTTPS in JWT| API
    Agent["Agent na strežniku"] -->|Orodja in uporabnikov JWT| API
    API --> DB[("PostgreSQL in Prisma")]
    API --> LLM["Groq API"]
    Agent --> LLM
```

Splet in API načrtujemo kot en proces v vsebniku na Render Free, podatkovno bazo na Neon Free, funkciji LLM in agenta pa prek Groq Free. Cilj je 0 EUR znotraj objavljenih kvot; sprejmemo hladni zagon in omejitve porabe. Odločitev, posledice in način dostave so v [ADR 0001](docs/decisions/0001-stack.md) in [preverbi brezplačne izvedbe](docs/free-tier-feasibility.md).

Ciljne glavne različice so Node.js 22 LTS, Next.js 16, React 19, TypeScript 5, PostgreSQL 17, Prisma 6, Zod 4 ter Expo SDK 54 z združljivim React Native. Točne nameščene različice spletnega temelja so zaklenjene v `package-lock.json`.

## Konfiguracija, zagon in namestitev

Izvedene strežniške spremenljivke so `DATABASE_URL`, `DIRECT_URL`, `JWT_SIGNING_KEY` in `AUTH_TRUST_PROXY_HOPS`; lokalni seed uporablja še `SEED_ADMIN_PASSWORD`, `SEED_TECH1_PASSWORD` in `SEED_TECH2_PASSWORD`. Načrtovane so `GROQ_API_KEY`, `LLM_MODEL`, `APP_ORIGIN` in `API_BASE_URL`. Skrivnosti ostanejo v prezrtem lokalnem ali strežniškem okolju.

Model, migracija, seed obeh vlog ter strežniška prijava in preverjanje uporabnika so pripravljeni. `POST /api/auth/login` sprejme največ 16 KiB JSON in omeji prijavo na pet poskusov na minuto: lokalno uporablja skupno omejitev, po preverbi proxy verige pa omejitev na odjemalca. `GET /api/auth/me` preveri podpis, veljavnost, trenutno vlogo in aktivnost računa. Strežniški `/api/assets` ter `/api/assets/{assetId}` izvajata Asset CRUD; obe vlogi bereta, piše samo `admin`. `/api/tickets` in `/api/tickets/{ticketId}` izvajata osnovni Ticket CRUD in vidnost. Admin lahko z `GET /api/technicians` pridobi aktivne tehnike z obremenitvijo ter jih z `POST /api/tickets/{ticketId}/assignments` dodeli prijavi s statusom `OPEN` ali `IN_PROGRESS`. Dodeljeni tehnik lahko prek `POST /api/tickets/{ticketId}/status-changes` izvede le `OPEN` → `IN_PROGRESS` → `RESOLVED`, dovoljeni uporabniki pa prek `GET /api/tickets/{ticketId}/events` berejo kronološko zgodovino. Dodelitve, prehodi in pripadajoči dogodki se zapisujejo transakcijsko; podvojene dodelitve in neveljavni prehodi so zavrnjeni. Uporabniški vmesnik še ni izveden. V 7. tednu sledijo vsebnik, oblak in CI/CD. Javna namestitev še ni na voljo.

## Dokumentacija

| Dokument | Vsebina |
|---|---|
| [Predlog](docs/proposal.md) | Problem, pravice, zgodbe, pogoji za sprejem, tedenski načrt in tveganja |
| [Podatkovni model](docs/data-model.md) | Pet entitet, ER, omejitve in transakcijska pravila |
| [Arhitektura](docs/architecture.md) | Plasti, varnost, oblak in CI/CD |
| [ADR 0001](docs/decisions/0001-stack.md) | Utemeljitev sklada, dve alternativi in posledice |
| [ADR 0002](docs/decisions/0002-auth.md) | Predlagana odločitev za avtentikacijo in avtorizacijo |
| [Brezplačna izvedba](docs/free-tier-feasibility.md) | Preverjene kvote in omejitve potrjenih ponudnikov |
| [OpenAPI](docs/api/openapi.yaml) | Načrtovana pogodba REST API |
| [Agent](docs/agent.md) | Orodja, izrecna potrditev in evalvacija |
| [Testni načrt](api-tests/README.md) | Načrtovane integracije API in testi AI |
| [Dnevnik uporabe AI](docs/ai-usage-log.md) | Evidenca uporabe in pregleda rezultatov |
| [Preverba predloga](docs/proposal-verification.md) | Pokritost zahtev in stanje preverjanj |
| [Stanje razvoja](docs/development-status.md) | Izvedene Phase 1–8, lastništvo ter naslednji koraki |
