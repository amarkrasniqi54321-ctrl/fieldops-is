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

`npm run test:e2e` zažene odjemalske scenarije z mockom. `npm run validate` zahteva testno PostgreSQL bazo. Lokalno preverjanje je izvedlo TypeScript, ESLint, produkcijski build, 23 enotskih testov in 7 namiznih Playwright scenarijev; CI na PR #26 je uspešno izvedel 51 testov s PostgreSQL. Brskalniški potek s pravim API-jem in bazo še ni preverjen.

## Stanje projekta na main pred integracijo

Profesor je predlog odobril v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12); nadaljnje usmeritve so v [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14). Predlog je združen in označen s tagom `proposal`. Phase 1 je vzpostavil Next.js, Prisma, ločeni lokalni bazi PostgreSQL, javni `GET /health`, teste in CI. Phase 2 je dodal petentitetni podatkovni model, začetno migracijo in ponovljiv lokalni seed. Phase 3 izvaja strežniški del M1: prijavo z JWT in preverjanje trenutnega uporabnika. Phase 4 dodaja strežniški Asset CRUD za M2, Phase 5 osnovni strežniški Ticket CRUD in pravila vidnosti za M3–M4, Phase 6 strežniško dodeljevanje tehnikov za M5, Phase 7 dovoljene prehode statusov in branje zgodovine za M3 ter M6–M7, Phase 8 pa povezan integracijski tok backenda in preverjanje transakcijske povrnitve. Phase 9 pripravlja produkcijski Docker image, njegov HTTP smoke test in izključen CD za poznejšo namestitev na Render in Neon. Uporabniški vmesnik, odjava, Android in AI še niso implementirani; javna namestitev še ni izvedena.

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

## Produkcijski Docker image

Image z Next.js standalone izhodom zgradimo in lokalno povežemo z razvojno bazo:

```powershell
docker build -t fieldops:local .
docker run --rm -p 3000:3000 --env-file .env `
  -e "DATABASE_URL=postgresql://fieldops:fieldops_dev@host.docker.internal:5432/fieldops_dev?schema=public" `
  -e "DIRECT_URL=postgresql://fieldops:fieldops_dev@host.docker.internal:5432/fieldops_dev?schema=public" `
  fieldops:local
```

Če lokalni TLS pregled uporablja zasebni korenski certifikat, ga posredujemo samo koraku namestitve odvisnosti z `docker build --secret id=npm_ca,src=C:\pot\do\root-ca.pem -t fieldops:local .`. Build secret se ne shrani v image. V javnem okolju ostanejo `DATABASE_URL`, `JWT_SIGNING_KEY` in druge skrivnosti izključno v okolju izvajanja.

Prvo oblačno namestitev izvedemo šele po potrditvi [ADR 0003](docs/decisions/0003-deployment.md):

1. Na Neon Free ustvarimo namensko prazno bazo `fieldops` ter pridobimo neposredno in združeno TLS povezavo brez objave poverilnic.
2. Prek prezrte `.env.cloud` najprej zaženemo `scripts/check-cloud-db.mjs`, nato `prisma migrate deploy` in enkratni `scripts/seed-cloud.mjs`; seed zahteva tri različna demo gesla in `FIELDOPS_CLOUD_SEED=initialize-demo`.
3. Na Render Free ustvarimo Docker Web Service iz `main`, nastavimo `/health`, izklopimo auto-deploy ter dodamo pooled runtime URL, direct URL, naključni JWT ključ in `AUTH_TRUST_PROXY_HOPS=0`.
4. Šele po ročni preverbi dodamo GitHub secrets `NEON_DIRECT_URL` in `RENDER_DEPLOY_HOOK` ter nastavimo `FIELDOPS_DEPLOY_ENABLED=true`. Na javnem HTTPS URL-ju preverimo health, prijavo, trenutnega uporabnika in 401 brez JWT.

Do teh korakov ostane CD izključen; trenutno niso konfigurirani zunanji računi, skrivnosti ali javni URL.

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

Validacija preveri OpenAPI, Mermaid diagrame, lokalne povezave, TypeScript, ESLint ter enotske in integracijske teste. [CI](.github/workflows/ci.yml) uporablja ločeno PostgreSQL 17 storitev ter ob vsakem PR in spremembi `main` ponovi validacijo, produkcijski build, Docker build in HTTP smoke test vsebnika.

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

Model, migracija, seed obeh vlog ter strežniška prijava in preverjanje uporabnika so pripravljeni. `POST /api/auth/login` sprejme največ 16 KiB JSON in omeji prijavo na pet poskusov na minuto. `GET /api/auth/me` preveri podpis, veljavnost, trenutno vlogo in aktivnost računa. Strežniški `/api/assets` ter `/api/assets/{assetId}` izvajata Asset CRUD; obe vlogi bereta, piše samo `admin`. `/api/tickets` in `/api/tickets/{ticketId}` izvajata Ticket CRUD in pravila vidnosti. Admin lahko pridobi aktivne tehnike ter jih dodeli prijavi, dodeljeni tehnik pa izvede `OPEN` → `IN_PROGRESS` → `RESOLVED`. Dogodki dodelitev in sprememb se zapisujejo transakcijsko ter so dostopni v časovnici. Spletni vmesnik za te poteke je pripravljen na tej veji; njegovo delovanje s pravo bazo še ni ročno potrjeno. Produkcijski Docker image je pripravljen in preverjen v CI. CD ostaja izključen do konfiguracije Renderja in Neona; javne namestitve še ni.

## Dokumentacija

| Dokument | Vsebina |
|---|---|
| [Predlog](docs/proposal.md) | Problem, pravice, zgodbe, pogoji za sprejem, tedenski načrt in tveganja |
| [Podatkovni model](docs/data-model.md) | Pet entitet, ER, omejitve in transakcijska pravila |
| [Arhitektura](docs/architecture.md) | Plasti, varnost, oblak in CI/CD |
| [ADR 0001](docs/decisions/0001-stack.md) | Utemeljitev sklada, dve alternativi in posledice |
| [ADR 0002](docs/decisions/0002-auth.md) | Predlagana odločitev za avtentikacijo in avtorizacijo |
| [ADR 0003](docs/decisions/0003-deployment.md) | Predlagani način Docker dostave, migracij in aktivacije CD |
| [Brezplačna izvedba](docs/free-tier-feasibility.md) | Preverjene kvote in omejitve potrjenih ponudnikov |
| [OpenAPI](docs/api/openapi.yaml) | Načrtovana pogodba REST API |
| [Agent](docs/agent.md) | Orodja, izrecna potrditev in evalvacija |
| [Testni načrt](api-tests/README.md) | Načrtovane integracije API in testi AI |
| [Dnevnik uporabe AI](docs/ai-usage-log.md) | Evidenca uporabe in pregleda rezultatov |
| [Preverba predloga](docs/proposal-verification.md) | Pokritost zahtev in stanje preverjanj |
| [Stanje razvoja](docs/development-status.md) | Izvedene Phase 1–9, lastništvo ter naslednji koraki |
