# FieldOps – upravljanje vzdrževanja opreme s podporo AI

FieldOps razvijamo pri predmetu **Informacijski sistemi, UL FRI, 2026/27**. V manjši delavnici ali laboratoriju želimo povezati prijavo okvare, dodelitev tehnikov in zgodovino obravnave.

Repozitorij: <https://github.com/is-fri-2026/fieldops-is>.

## Avtorja in razdelitev dela

| Član | Glavne odgovornosti |
|---|---|
| Luka Sveti ([@luka1222424](https://github.com/luka1222424)) | Podatkovni model, PostgreSQL, Prisma in migracije; backend in REST API; avtentikacija in avtorizacija; poslovna logika; integracijski testi API; Docker, oblak in CI/CD. |
| Amar Krasniqi ([@amarkrasniqi54321-ctrl](https://github.com/amarkrasniqi54321-ctrl)) | Spletni frontend; Android in QR-kode; integracija LLM; implementacija AI agenta; uporabniška potrditev dejanj agenta; odjemalski testi in testi AI. |

Cilj delitve je 50 : 50 po vloženem delu, ne po številu datotek ali zgodb. Oba sodelujeva pri arhitekturi, integraciji, dokumentaciji, pregledovanju kode in zagovoru. Ob tedenskem pregledu primerjava obremenitev in po potrebi prerazporediva naloge.

## Stanje projekta

Profesor je predlog odobril v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12); nadaljnje usmeritve so v [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14). Predlog je združen in označen s tagom `proposal`. Na veji Phase 1 so vzpostavljeni Next.js, Prisma, ločeni lokalni bazi PostgreSQL, javni `GET /health`, testi in CI. Podatkovni model, avtentikacija, CRUD, uporabniški vmesniki, Android in AI še niso implementirani.

Najprej izvedemo osnovne uporabniške zgodbe **M1–M7**. Oblak in CI/CD pripravimo v **7. tednu**, vmesni zagovor s celotnim jedrom v **8. tednu**, Android in QR v **9.**, LLM v **10.**, agent in integracijske teste v **11.**, končno preverjanje in zagovor pa v **12. tednu**. Podrobnosti so v [načrtu](docs/proposal.md).

## Lokalni zagon

Potrebujemo Node.js 22, npm 10 in delujoča Docker Engine ter Docker Compose. Po kloniranju izvedemo:

```bash
npm ci
npm run prisma:generate
docker compose up -d --wait postgres-dev postgres-test
npm run dev
```

Razvojna baza `fieldops_dev` je na vratih 5432, testna `fieldops_test` pa na 5433. Privzete lokalne vrednosti so v `.env.example` in `.env.test.example`; po potrebi ju kopiramo v prezrti datoteki `.env` in `.env.test`. Strežnik uporablja `DATABASE_URL`, zato jo moramo pred zagonom nastaviti ali zagotoviti z `.env`. Dosegljivost aplikacije in baze preverimo na <http://localhost:3000/health>.

V PowerShellu lahko razvojno okolje pripravimo tako:

```powershell
Copy-Item .env.example .env
Copy-Item .env.test.example .env.test
docker compose up -d --wait postgres-dev postgres-test
npm run prisma:generate
npm run dev
```

Vsebnike po delu varno ustavimo z `docker compose down`. Ukaz namenoma ne uporablja `-v`, zato razvojni podatki ostanejo v lokalnih volumnih.

## Preverjanje

Ob zagnani testni bazi izvedemo:

```bash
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

Trenutno sta izvedeni strežniški spremenljivki `DATABASE_URL` in `DIRECT_URL`. Načrtovane so še `JWT_SIGNING_KEY`, `GROQ_API_KEY`, `LLM_MODEL`, `APP_ORIGIN` in `API_BASE_URL`. Skrivnosti ostanejo na strežniku. Android bo uporabljal javni `EXPO_PUBLIC_API_BASE_URL` in JWT v SecureStore; splet bo JWT hranil v pomnilniku.

V 5. tednu pripravimo model, migracije, seed obeh vlog in avtentikacijo; v 6. CRUD in splet; v 7. vsebnik, oblak in CI/CD. Lokalni `/health` je že izveden, javna namestitev pa še ni na voljo. Android APK in navodila za telefon dodamo v 9. tednu.

## Dokumentacija

| Dokument | Vsebina |
|---|---|
| [Predlog](docs/proposal.md) | Problem, pravice, zgodbe, pogoji za sprejem, tedenski načrt in tveganja |
| [Podatkovni model](docs/data-model.md) | Pet entitet, ER, omejitve in transakcijska pravila |
| [Arhitektura](docs/architecture.md) | Plasti, varnost, oblak in CI/CD |
| [ADR 0001](docs/decisions/0001-stack.md) | Utemeljitev sklada, dve alternativi in posledice |
| [Brezplačna izvedba](docs/free-tier-feasibility.md) | Preverjene kvote in omejitve potrjenih ponudnikov |
| [OpenAPI](docs/api/openapi.yaml) | Načrtovana pogodba REST API |
| [Agent](docs/agent.md) | Orodja, izrecna potrditev in evalvacija |
| [Testni načrt](api-tests/README.md) | Načrtovane integracije API in testi AI |
| [Dnevnik uporabe AI](docs/ai-usage-log.md) | Evidenca uporabe in pregleda rezultatov |
| [Preverba predloga](docs/proposal-verification.md) | Pokritost zahtev in stanje preverjanj |
| [Stanje razvoja](docs/development-status.md) | Izvedeni temelj Phase 1, lastništvo in naslednji koraki |
