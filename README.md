# FieldOps – upravljanje vzdrževanja opreme s podporo UI

FieldOps razvijamo pri predmetu **Informacijski sistemi, UL FRI, 2026/27**. V manjši delavnici ali laboratoriju želimo povezati prijavo okvare, dodelitev tehnikov in zgodovino obravnave.

Repozitorij: <https://github.com/is-fri-2026/fieldops-is>.

## Avtorja in razdelitev dela

| Član | Glavne odgovornosti |
|---|---|
| Luka Sveti ([@luka1222424](https://github.com/luka1222424)) | Podatkovni model, PostgreSQL, Prisma in migracije; backend in REST API; avtentikacija in avtorizacija; poslovna logika; integracijski testi API; Docker, oblak in CI/CD. |
| Amar Krasniqi ([@amarkrasniqi54321-ctrl](https://github.com/amarkrasniqi54321-ctrl)) | Spletni frontend; Android in QR-kode; integracija LLM; implementacija AI agenta; uporabniška potrditev dejanj agenta; odjemalski testi in testi AI. |

Cilj delitve je 50 : 50 po vloženem delu, ne po številu datotek ali zgodb. Oba sodelujeva pri arhitekturi, integraciji, dokumentaciji, pregledovanju kode in zagovoru. Ob tedenskem pregledu primerjava obremenitev in po potrebi prerazporediva naloge.

## Stanje projekta

Profesor je predlog odobril v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12); nadaljnje usmeritve so v [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14). Na veji `feature/amar-web-shell` je pripravljena spletna lupina z demo prijavo, nadzorno ploščo, Asset/Ticket CRUD, dodelitvijo tehnika, statusnima prehodoma in časovnico. Uporablja pogodbeno skladen mock odjemalec, zato še ni dokaz delujočega backenda. Baza, pravi API, Android in AI še niso implementirani.

Najprej izvedemo osnovne uporabniške zgodbe **M1–M7**. Oblak in CI/CD pripravimo v **7. tednu**, vmesni zagovor s celotnim jedrom v **8. tednu**, Android in QR v **9.**, LLM v **10.**, agent in integracijske teste v **11.**, končno preverjanje in zagovor pa v **12. tednu**. Podrobnosti so v [načrtu](docs/proposal.md).

## Lokalni zagon spletne lupine

Potrebujemo Node.js ≥22.13 in npm ≥10.9.2:

```bash
npm ci
npm run dev
```

Splet je nato na <http://localhost:3000>. Demo računa sta `admin@fieldops.local` in `tech@fieldops.local`; geslo za oba je `demo`. Podatki so lokalni mock podatki iz `src/lib/api/mock-client.ts`. Skrbniški demo podpira Asset CRUD, umik dovoljene prijave in dodelitev aktivnega tehnika, tehniški pa prijavo, urejanje odprte okvare ter kot dodeljeni izvajalec prehoda `OPEN → IN_PROGRESS → RESOLVED`; spremembe trajajo samo do osvežitve strani.

Mock je privzet. Ko bo backend pripravljen, kopiramo `.env.example` v `.env.local`, nastavimo `NEXT_PUBLIC_USE_MOCK_API=false` in po potrebi `NEXT_PUBLIC_API_BASE_URL`. HTTP-odjemalec v `src/lib/api/http-client.ts` že podpira prijavo, opremo, prijave, dogodke, seznam tehnikov, dodelitev in statusne prehode po trenutni OpenAPI pogodbi.

## Preverjanje

Celoten statični pregled, dokumentacija, odjemalski testi in produkcijski build:

```bash
npm run check
git diff --check
```

Brskalniški tok lahko lokalno preverimo z nameščenim Playwright brskalnikom ali kanalom Edge:

```powershell
$env:PLAYWRIGHT_CHANNEL="msedge"
npm run test:e2e
```

Validacija preveri OpenAPI, sintakso Mermaid diagramov, lokalne povezave in skladnost specifikacije. [CI](.github/workflows/ci.yml) trenutno izvede dokumentacijska preverjanja ob vsakem PR in spremembi `main`; njegovo razširitev za aplikacijske teste uskladimo z nosilcem CI/CD.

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

Ciljne različice so Node.js 22 LTS, Next.js 16, React 19, TypeScript 5, PostgreSQL 17, Prisma 6, Zod 4 ter Expo SDK 54 z združljivim React Native. Aplikacijske odvisnosti zaklenemo ob uvedbi.

## Konfiguracija, zagon in namestitev

Načrtovane strežniške spremenljivke so `DATABASE_URL`, `DIRECT_URL`, `JWT_SIGNING_KEY`, `GROQ_API_KEY`, `LLM_MODEL`, `APP_ORIGIN` in `API_BASE_URL`. Skrivnosti ostanejo na strežniku. Android uporablja javni `EXPO_PUBLIC_API_BASE_URL` in JWT v SecureStore; splet hrani JWT v pomnilniku.

V 5. tednu pripravimo migracije, seed obeh vlog in lokalno bazo; v 6. CRUD in splet; v 7. Docker, oblak in CI/CD. Takrat dodamo dejanske ukaze za zagon in javne HTTPS povezave do spleta, API dokumentacije in `/health`. Android APK in navodila za telefon dodamo v 9. tednu. Javna namestitev še ni na voljo.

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
