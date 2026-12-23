# FieldOps – upravljanje vzdrževanja opreme

FieldOps razvijamo pri predmetu **Informacijski sistemi, UL FRI, 2026/27**. V manjši delavnici ali laboratoriju želimo povezati prijavo okvare, dodelitev tehnikov in zgodovino obravnave.

Spletna aplikacija in API: <https://fieldops-is.onrender.com>. Stanje javne različice in zadnja preverjanja so v [stanju razvoja](docs/development-status.md); koda v odprtih PR-jih še ni samodejno del javne različice.

Repozitorij: <https://github.com/is-fri-2026/fieldops-is>.

## Avtorja in razdelitev dela

| Član | Glavne odgovornosti |
|---|---|
| Luka Sveti ([@luka1222424](https://github.com/luka1222424)) | Podatkovni model, PostgreSQL, Prisma in migracije; backend in REST API; avtentikacija in avtorizacija; poslovna logika; integracijski testi API; Docker, oblak in CI/CD. |
| Amar Krasniqi ([@amarkrasniqi54321-ctrl](https://github.com/amarkrasniqi54321-ctrl)) | Spletni frontend; Android in QR-kode; integracija LLM; implementacija AI agenta; uporabniška potrditev dejanj agenta; odjemalski testi in testi AI. |

Cilj delitve je 50 : 50 po vloženem delu, ne po številu datotek ali zgodb. Oba sodelujeva pri arhitekturi, integraciji, dokumentaciji, pregledovanju kode in zagovoru. Ob tedenskem pregledu primerjava obremenitev in po potrebi prerazporediva naloge.

## Kaj aplikacija omogoča

- Skrbnik upravlja opremo in dodeljuje tehnike. Tehnik prijavi okvaro, uredi svojo odprto prijavo in kot dodeljeni tehnik spremeni status **Odprta → V delu → Zaključena**. Vsaka sprememba ima dogodek v zgodovini.
- Splet uporablja isti REST API kot Android aplikacija. Na spletu je JWT v pomnilniku zavihka; Android ga hrani v Expo SecureStore in po ponovnem zagonu preveri z `/api/auth/me`.
- Android prikaže opremo in dovoljene prijave, podpira prijavo ter urejanje okvare in prebere QR z UUID opreme. Ob nedosegljivem API-ju pokaže napako; negotovega pisanja ne ponovi samodejno.
- Predlog za naslov, kategorijo in prioriteto prijave pripravi strežniški Groq adapter. Uporabnik predlog pregleda, spremeni ali zavrže; predlog sam ne ustvari prijave.
- Agent skrbniku predlaga tehnika z branjem prijave in obremenitve prek istega API-ja. Zapis dodelitve sproži šele ločena uporabnikova potrditev; strežnik ponovno preveri pravice in stanje.

Podrobnosti in omejitve so v [OpenAPI](docs/api/openapi.yaml), [opisu mobilnega odjemalca](mobile/README.md), [predlogu prijave](docs/llm-ticket-suggestions.md) in [opisu agenta](docs/agent.md). Pri razvoju je pravi API privzet; `NEXT_PUBLIC_USE_MOCK_API=true` se uporablja samo v izoliranih odjemalskih testih. Dejanska objava novih funkcij je razvidna iz [stanja razvoja](docs/development-status.md).

## Lokalni zagon

Potrebujemo Node.js 22, npm 10 ter Docker Engine in Docker Compose. Najprej kopiramo `.env.example` v prezrto `.env` in `.env.test.example` v `.env.test`. V `.env` nastavimo `JWT_SIGNING_KEY` in tri različna lokalna seed gesla z najmanj 12 znaki. Ključ lahko ustvarimo z `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`. Ključ Groq potrebujemo samo za živi funkciji AI; ostane na strežniku. Nato izvedemo:

```powershell
npm ci
docker compose up -d --wait postgres-dev postgres-test
npm run prisma:generate
npx --no-install prisma migrate deploy
npm run db:seed
npm run dev
```

Razvojna baza `fieldops_dev` je na vratih 5432, testna `fieldops_test` na 5433. Seed deluje samo na lokalni razvojni bazi in ob ponovitvi ne prepiše obstoječih demo računov. `AUTH_TRUST_PROXY_HOPS=0` ohrani varno skupno prijavno omejitev. Aplikacija je dosegljiva na <http://localhost:3000>, stanje baze pa na <http://localhost:3000/health>.

Za Android glej [navodila v `mobile/`](mobile/README.md). Privzeto uporablja javni API; za lokalni API nastavi `EXPO_PUBLIC_API_BASE_URL` v prezrti `mobile/.env.local`.

Vsebnike po delu varno ustavimo z `docker compose down`. Ukaz namenoma ne uporablja `-v`, zato razvojni podatki ostanejo v lokalnih volumnih.

Za zagon celotnega lokalnega sklada uporabimo `docker compose up --build`: Compose zažene bazi, izvede migracije in zažene aplikacijo. Demo seed in varno čiščenje so opisani v [navodilih za vmesni zagovor](docs/midterm-defense.md).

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

## Arhitektura

```mermaid
flowchart LR
    Web["Splet: Next.js in TypeScript"] -->|HTTPS in JWT| API["REST API: Next.js Route Handlers in Zod"]
    Mobile["Android: React Native in Expo"] -->|HTTPS in JWT| API
    Agent["Agent na strežniku"] -->|Orodja in uporabnikov JWT| API
    API --> DB[("PostgreSQL in Prisma")]
    API --> LLM["Groq API"]
    Agent --> LLM
```

Splet in API tečeta kot en proces v vsebniku na Render Free, podatkovna baza je Neon PostgreSQL. Strežniška adapterja za predlog in agenta uporabljata Groq; ključ ni v spletni ali mobilni aplikaciji. Cilj 0 EUR velja znotraj objavljenih kvot. Odločitev in omejitve so v [ADR 0001](docs/decisions/0001-stack.md) ter [preverbi brezplačne izvedbe](docs/free-tier-feasibility.md).

Ciljne glavne različice so Node.js 22 LTS, Next.js 16, React 19, TypeScript 5, PostgreSQL 17, Prisma 6, Zod 4 ter Expo SDK 54 z združljivim React Native. Točne nameščene različice spletnega temelja so zaklenjene v `package-lock.json`.

## Konfiguracija in API

Strežnik uporablja `DATABASE_URL`, `DIRECT_URL`, `JWT_SIGNING_KEY` in `AUTH_TRUST_PROXY_HOPS`. Lokalni seed potrebuje še `SEED_ADMIN_PASSWORD`, `SEED_TECH1_PASSWORD` in `SEED_TECH2_PASSWORD`; funkciji AI uporabljata strežniška `GROQ_API_KEY` in `GROQ_MODEL`. `.env.example` navaja lokalne nastavitve brez skrivnosti. Nobenega gesla, JWT ali Groq ključa ne zapisujemo v repozitorij, spletni paket ali Android aplikacijo.

`POST /api/auth/login` in `GET /api/auth/me` izvajata prijavo in preverjanje aktualne vloge. Asset in Ticket imata REST CRUD; skrbnik dodeli tehnika, dodeljeni tehnik pa izvede statusna prehoda. Dodelitev, prehod in pripadajoči dogodek so transakcijski. `POST /api/ai/ticket-suggestions` vrne preverjen predlog brez zapisa prijave. `POST /api/agent/assignment-recommendations` vrne priporočilo brez zapisa, `POST /api/agent/assignment-confirmations` pa po izrecni potrditvi ponovno preveri pravice in opravi dodelitev. Celotna pogodba, statusi in omejitve so v [OpenAPI](docs/api/openapi.yaml).

## Dokumentacija

| Dokument | Vsebina |
|---|---|
| [Predlog](docs/proposal.md) | Problem, pravice, zgodbe, pogoji za sprejem, tedenski načrt in tveganja |
| [Podatkovni model](docs/data-model.md) | Pet entitet, ER, omejitve in transakcijska pravila |
| [Arhitektura](docs/architecture.md) | Plasti, varnost, oblak in CI/CD |
| [Končni zagovor](docs/final-defense.md) | Prikaz, preverbe pred oddajo in vprašanja |
| [ADR 0001](docs/decisions/0001-stack.md) | Utemeljitev sklada, dve alternativi in posledice |
| [ADR 0002](docs/decisions/0002-auth.md) | Avtentikacija in avtorizacija; status odločitve je zapisan v ADR |
| [ADR 0003](docs/decisions/0003-deployment.md) | Docker, migracije in CD; status odločitve je zapisan v ADR |
| [ADR 0004](docs/decisions/0004-mobile-client.md) | Mobilni odjemalec, shramba žetona in QR |
| [Brezplačna izvedba](docs/free-tier-feasibility.md) | Preverjene kvote in omejitve potrjenih ponudnikov |
| [OpenAPI](docs/api/openapi.yaml) | Pogodba REST API |
| [Predlog prijave](docs/llm-ticket-suggestions.md) | Strukturiran izhod, varovala in preverjanje S2 |
| [Agent](docs/agent.md) | Orodja, izrecna potrditev in evalvacija |
| [Testni načrt](api-tests/README.md) | API in odjemalski preizkusi |
| [Dnevnik uporabe AI](docs/ai-usage-log.md) | Evidenca uporabe in pregleda rezultatov |
| [Preverba predloga](docs/proposal-verification.md) | Pokritost zahtev in stanje preverjanj |
| [Stanje razvoja](docs/development-status.md) | Zadnji rezultati, odprti PR-ji in omejitve |
| [Končni zagovor](docs/final-defense.md) | Prikaz, preverba objave in razlaga spremembe v živo |
