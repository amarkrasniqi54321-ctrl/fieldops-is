# FieldOps – upravljanje vzdrževanja opreme s podporo AI

FieldOps razvijamo pri predmetu **Informacijski sistemi, UL FRI, 2026/27**. V manjši delavnici ali laboratoriju želimo povezati prijavo okvare, dodelitev tehnikov in zgodovino obravnave.

Repozitorij: <https://github.com/is-fri-2026/fieldops-is>.

## Avtorja in razdelitev dela

| Član | Glavne odgovornosti |
|---|---|
| Luka Sveti ([@luka1222424](https://github.com/luka1222424)) | Podatkovni model, PostgreSQL, Prisma in migracije; backend in REST API; avtentikacija in avtorizacija; poslovna logika; integracijski testi API; Docker, oblak in CI/CD. |
| Amar Krasniqi ([@amarkrasniqi54321-ctrl](https://github.com/amarkrasniqi54321-ctrl)) | Spletni frontend; Android in QR-kode; integracija LLM; implementacija AI agenta; uporabniška potrditev dejanj agenta; odjemalski testi in testi AI. |

Cilj delitve je 50 : 50 po vloženem delu, ne po številu datotek ali zgodb. Oba sodelujeva pri arhitekturi, integraciji, dokumentaciji, pregledovanju kode in zagovoru. Ob tedenskem pregledu primerjava obremenitev in po potrebi prerazporediva naloge.

## Spletni vmesnik in vmesna integracija

Veja `midterm` povezuje spletni vmesnik z izvedenim API. Privzeto uporablja pravi API na istem izvoru. Lokalni `.env` potrebuje podatkovno bazo, JWT ključ in seed gesla, kot je opisano spodaj. Za ločene Playwright teste se mock vklopi z `NEXT_PUBLIC_USE_MOCK_API=true`; aplikacija v tem načinu pokaže demo računa. V pravem načinu se prijavimo s seed računom, na primer `admin@fieldops.test` ali `tehnik1@fieldops.test`, in geslom, nastavljenim v `.env`. Seje so trenutno v pomnilniku zavihka; po osvežitvi strani se je treba prijaviti znova.

`npm run test:e2e` zažene odjemalske scenarije z mockom. `npm run validate` zahteva testno PostgreSQL bazo. Končna lokalna integracija je uspešno izvedla 52 testov s PostgreSQL in produkcijski build. Ločen Playwright smoke test v Microsoft Edge je brez mockov prek lokalnega Docker Compose okolja preveril obe vlogi in celoten tok M1–M7.

## Stanje integracije za vmesni zagovor

Profesor je predlog odobril v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12); nadaljnje usmeritve so v [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14). Predlog je združen in označen s tagom `proposal`. Phase 1–8 izvajajo temelj, petentitetni model, avtentikacijo, Asset in Ticket API, dodeljevanje, prehode statusov, zgodovino ter povezane integracijske teste. Phase 9 je dodal produkcijski Docker image in nadzorovan CD. V Phase 10 smo povezali Neon in Render, izvedli migracijo ter demo inicializacijo in javni backend preverili na <https://fieldops-is.onrender.com>. Veja `midterm` dodaja uporabniški vmesnik in odjavo ter je lokalno preverjena za M1–M7; Android, QR, LLM in agent še niso implementirani.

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

Razvojna baza `fieldops_dev` je na vratih 5432, testna `fieldops_test` pa na 5433. `.env.example` kopiramo v prezrto `.env`, vpišemo tri različna lokalna seed gesla z najmanj 12 znaki ter ustvarimo 32-bajtni ključ `JWT_SIGNING_KEY` z `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. `AUTH_TRUST_PROXY_HOPS=0` ohrani varno skupno prijavno omejitev. Javni preizkus je potrdil, da spreminjanje odjemalčevega `X-Forwarded-For` omejitve ne obide; brez neodvisno dokumentirane Render ingress verige ne zaupamo nobenemu posredovanemu naslovu. Seed sprejme samo lokalni `fieldops_dev`, ob ponovitvi pa obstoječih fiksnih demo zapisov ali gesel ne prepisuje. Dosegljivost aplikacije in baze preverimo na <http://localhost:3000/health>.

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

Za ponovljiv vmesni zagon celotnega lokalnega sklada uporabimo `docker compose up --build`: Compose zažene obe bazi, na prazni razvojni bazi izvede migracije in nato zažene zdrav aplikacijski vsebnik. Demo seed, izolirani brskalniški preizkus in varno čiščenje so opisani v [navodilih za vmesni zagovor](docs/midterm-defense.md).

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

Oblačna namestitev sledi [ADR 0003](docs/decisions/0003-deployment.md):

1. Na Neon Free ustvarimo namensko prazno bazo `fieldops` ter pridobimo neposredno in združeno TLS povezavo brez objave poverilnic.
2. Prek prezrte `.env.cloud` najprej zaženemo `scripts/check-cloud-db.mjs`, nato `prisma migrate deploy` in enkratni `scripts/seed-cloud.mjs`; seed zahteva tri različna demo gesla in `FIELDOPS_CLOUD_SEED=initialize-demo`.
3. Na Render Free ustvarimo Docker Web Service iz `main`, nastavimo `/health`, izklopimo auto-deploy ter dodamo pooled runtime URL, direct URL, naključni JWT ključ in `AUTH_TRUST_PROXY_HOPS=0`.
4. GitHub secrets `NEON_DIRECT_URL` in `RENDER_DEPLOY_HOOK` ter spremenljivka `FIELDOPS_DEPLOY_ENABLED` omogočijo CD šele po preverbi trenutnega `main` in njegovega uspešnega CI.

Ti koraki so bili izvedeni 29. novembra 2026. Ročno sproženi [CD run](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837) je za commit `46dc6fe` uspešno izvedel Neon migracijo in sprožil Render deploy. Javni `GET /health`, prijava vlog `admin` in `technician`, `/api/auth/me`, branje Asset in Ticket API ter zavrnitvi 401 in 403 so bili nato dejansko preverjeni na <https://fieldops-is.onrender.com>. Pet poskusov na minuto velja v pomnilniku ene instance; preizkus je vrnil 429 z `Retry-After`, ponarejeni `X-Forwarded-For` pa omejitve ni obšel.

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

Izvedene strežniške spremenljivke so `DATABASE_URL`, `DIRECT_URL`, `JWT_SIGNING_KEY` in `AUTH_TRUST_PROXY_HOPS`; lokalni seed uporablja še `SEED_ADMIN_PASSWORD`, `SEED_TECH1_PASSWORD` in `SEED_TECH2_PASSWORD`. Za S2 sta načrtovani `GROQ_API_KEY` in `GROQ_MODEL`; načrtovana sta tudi `APP_ORIGIN` in `API_BASE_URL`. Skrivnosti ostanejo v prezrtem lokalnem ali strežniškem okolju.

Model, migracija, seed obeh vlog ter strežniška prijava in preverjanje uporabnika so nameščeni tudi v javnem okolju. `POST /api/auth/login` sprejme največ 16 KiB JSON in omeji prijavo na pet poskusov na minuto; brez dokumentirane proxy verige uporablja varno skupno omejitev. `GET /api/auth/me` preveri podpis, veljavnost, trenutno vlogo in aktivnost računa. Strežniški `/api/assets` ter `/api/assets/{assetId}` izvajata Asset CRUD; obe vlogi bereta, piše samo `admin`. `/api/tickets` in `/api/tickets/{ticketId}` izvajata Ticket CRUD in pravila vidnosti. Admin lahko z `GET /api/technicians` pridobi aktivne tehnike z obremenitvijo ter jih z `POST /api/tickets/{ticketId}/assignments` dodeli prijavi s statusom `OPEN` ali `IN_PROGRESS`. Dodeljeni tehnik lahko prek `POST /api/tickets/{ticketId}/status-changes` izvede le `OPEN` → `IN_PROGRESS` → `RESOLVED`, dovoljeni uporabniki pa prek `GET /api/tickets/{ticketId}/events` berejo kronološko zgodovino. Dodelitve, prehodi in pripadajoči dogodki se zapisujejo transakcijsko; podvojene dodelitve in neveljavni prehodi so zavrnjeni. Spletni vmesnik za te poteke je pripravljen na integracijski veji. Produkcijski Docker image je nameščen na Render, aplikacija uporablja Neon prek združene povezave, CD pa migracije izvaja prek neposredne povezave pred sprožitvijo namestitve.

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
| [Stanje razvoja](docs/development-status.md) | Izvedene Phase 1–10, lastništvo ter naslednji koraki |
