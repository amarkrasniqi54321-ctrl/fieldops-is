# FieldOps – navodila za asistente

## Projekt in trenutna faza

Predlog pri IS, UL FRI 2026/27. FieldOps podpira prijavo okvare opreme, dodelitev tehnikov in zgodovino. Trenutno obstajata dokumentacija in njeno preverjanje; aplikacija še ni implementirana. Ne izmišljaj človeških pregledov, imen, javnih URL-jev ali rezultatov testov.

## Sklad

Načrtovane različice: Node.js 22 LTS, Next.js 16, React 19, TypeScript 5, PostgreSQL 17, Prisma 6, Zod 4, Expo SDK 54 z njegovim združljivim React Native. Točne različice in testni ogrodji Vitest/Playwright se zaklenejo ob implementaciji. LLM: Groq API prek strežniškega adapterja; model iz konfiguracije se ponovno preveri pred implementacijo. Trenutne točne različice dokumentacijskih orodij so v `package.json` in `package-lock.json`.

## Struktura in ukazi

- `src/`: rezervirano za splet, Route Handlers, storitve in dostop do podatkov.
- `mobile/`: rezervirano za Expo Android.
- `docs/`: predlog; `docs/api/openapi.yaml` je pogodba API.
- `docs/backlog.json`: kanonične zgodbe in dejanske povezave na GitHub.
- `api-tests/`: načrt preverjanja API; izvedljivi testi še ne obstajajo.
- `scripts/validate-docs.mjs`: struktura, lokalne povezave in Mermaid.
- Namestitev orodij: `npm ci`; preverjanje: `npm run validate`.
- Zagon/testi aplikacije: še niso na voljo; ne uporabljaj izmišljenih ukazov.

## Pravila izvedbe

- Natanko pet glavnih entitet: User, Asset, Ticket, Assignment, TicketEvent. M:N med User in Ticket gre prek Assignment.
- API uporablja DTO in Zod; nikoli ne vrača passwordHash ali dovoljuje mass assignment vlog/avtorstva.
- Poslovna pravila so v storitvah, ne v odjemalcu ali handlerju. Strežnik preveri vlogo, aktivnost in lastništvo/dodelitev pri vsaki zahtevi; ne zaupa samo JWT trditvi o vlogi.
- Prehoda statusa sta samo OPEN → IN_PROGRESS → RESOLVED; izvede ju dodeljeni tehnik.
- Sprememba Ticket/Assignment in TicketEvent sta ena transakcija; ponovno preveri trenutno stanje in uporabi UNIQUE za preprečevanje podvojenih dodelitev. Podrobnosti transakcije so v docs/data-model.md.
- OpenAPI popravi skupaj z API; shemo spreminjaj samo z migracijami.
- Skrivnosti so v strežniškem okolju; v logih ni JWT, gesel, API ključev ali celotnih opisov.
- Agent uporablja isti API z uporabnikovim JWT. Model ima samo bralni orodji; pisanje sproži ločeni handler po uporabnikovem kliku z JWT, ticketId, technicianId in confirmed: true. Handler ponovno preveri pravice in stanje.
- Aplikacijske vedenjske spremembe zahtevajo poslovne enotske in API integracijske teste. Testi LLM so brez zunanjih klicev.
- Pomembno uporabo UI zabeleži v `docs/ai-usage-log.md`. Ne simuliraj prispevka, commita ali pregleda drugega člana.
- Ne implementiraj nenačrtovanih funkcij. PR združi in tag ustvari samo ob izrecnem pooblastilu uporabnika ter po pregledu in uspešnem CI; ne uporabljaj force pusha ali prepisovanja prispevkov.

## Obseg, nosilci in časovnica

Najprej M1–M7. Optimistično zaklepanje z `version`, podpisani potrditveni žetoni, `nonce` in napredna idempotenca so poznejše nadgradnje, ne pogoji osnovnega MVP.

Luka Sveti (@luka1222424): model, PostgreSQL, Prisma/migracije, backend/REST, avtentikacija in avtorizacija, poslovna logika, integracijski testi API, Docker/oblak/CI-CD. Amar Krasniqi (@amarkrasniqi54321-ctrl): splet, Android/QR, LLM, agent, uporabniška potrditev, odjemalski testi in testi AI. Cilj je 50 : 50; arhitektura, integracija, dokumentacija, pregled in zagovor so skupni.

5. teden: model/baza/auth in zasnova spleta; 6.: CRUD/API/splet; 7.: Docker/oblak/CI-CD; 8.: vmesni zagovor M1–M7; 9.: Android/QR; 10.: LLM; 11.: agent, dodatna varovala in integracijski testi; 12.: končno testiranje in zagovor.

Potrjeni ponudniki so Render Free, Neon Free in Groq Free. Cilj 0 EUR velja samo znotraj objavljenih kvot; ne aktiviraj plačljivih paketov ali novih ponudnikov brez nove skupne odločitve. Omejitve in način dostave so v ADR 0001 ter `docs/free-tier-feasibility.md`.
