# Stanje razvoja FieldOps

## Integracijska veja Amarjevega spletnega vmesnika (29. 11. 2026)

Veja `feature/amar-main-integration` združuje Lukov backend M1–M7 iz `main` z Amarjevim spletnim vmesnikom. Splet zdaj privzeto uporablja dejanski `/api` na istem izvoru; `NEXT_PUBLIC_USE_MOCK_API=true` je namenjen samo izoliranim odjemalskim testom. Prijavni obrazec v pravem načinu ne ponuja demo gesel. Dodani so prijava in odjava, pregledi opreme in prijav, ustvarjanje in urejanje, administratorsko dodeljevanje, statusna prehoda ter časovnica. Strežniške pravice in transakcije ostajajo v Lukovem backendu.

Lokalno so uspeli TypeScript, ESLint, produkcijski build, 23 enotskih testov in 7 namiznih Playwright scenarijev z mockom. Osem PostgreSQL integracijskih testnih datotek ni bilo mogoče zagnati, ker na tem računalniku ni Dockerja ali testne baze; zato dejanski brskalniški tok z bazo še ni potrjen. CI na PR zažene integracijske teste s PostgreSQL. Android, AI in javna namestitev še niso izvedeni.

Spodnji zapis Phase 8 opisuje stanje `main` pred tem integracijskim PR.

## Phase 8: integracijsko preverjanje backenda

Predlog je združen v `main`, združitveni commit je označen s tagom `proposal`, ADR 0001 pa je po potrditvi obeh članov v Issue #15 sprejet. Potrjeni ponudniki za poznejšo brezplačno namestitev so Render, Neon in Groq; lokalni temelj ne potrebuje nobene zunanje storitve.

Phase 1–7 so združene v `main`. Na veji `feature/backend-integration` je poleg njihovega temelja izvedeno:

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

- pet strežniških operacij Asset CRUD na `/api/assets` in `/api/assets/{assetId}`;
- branje za obe vlogi ter ustvarjanje, sprememba in brisanje samo za `admin`;
- strogi DTO, normalizacija inventarne oznake, največ 16 KiB JSON in preverjena paginacija;
- preslikava konfliktov UNIQUE/FK ter manjkajočih zapisov v 409/404;
- enoten parser zahtev brez spremembe auth vedenja in izolirani integracijski testi Asset CRUD.

- `GET` in `POST /api/tickets` ter `GET`, `PATCH` in `DELETE /api/tickets/{ticketId}`;
- strogi Ticket DTO, paginacija ter filtra po statusu in opremi;
- vidnost vseh neumaknjenih prijav za `admin` ter lastnih in dodeljenih prijav za `technician`;
- ustvarjanje prijave za tehnika, urejanje odprte prijave za njenega avtorja ali administratorja in logični umik odprte nedodeljene prijave za administratorja;
- zaklep vrstice in ponovna preverba uporabnika ter stanja znotraj transakcije;
- atomski dogodki CREATED, UPDATED in DELETED ter integracijski testi Ticket CRUD.

- `GET /api/technicians` za administratorjev seznam aktivnih tehnikov z obremenitvijo;
- `POST /api/tickets/{ticketId}/assignments` za administratorsko dodelitev tehnika;
- preverjanje aktivne vloge kandidata, stanja prijave in podvojenih dodelitev;
- skupni zaklep vrstice Ticket ter ponovna preverba administratorja znotraj transakcije;
- atomski zapis dodelitve in dogodka ASSIGNED ter integracijski testi dodeljevanja.

- `POST /api/tickets/{ticketId}/status-changes` za prehoda `OPEN` → `IN_PROGRESS` → `RESOLVED`;
- dovoljenje samo aktivnemu dodeljenemu tehniku ter zavrnitev ponovljenih ali nedovoljenih prehodov;
- zaklep vrstice, ponovna preverba stanja in atomski zapis statusa, `resolvedAt` ter dogodka STATUS_CHANGED;
- `GET /api/tickets/{ticketId}/events` s paginacijo in kronološkim vrstnim redom za administratorja ter dovoljene tehnike;
- integracijski testi prehodov, sočasnih zahtev, pravic in zgodovine.

- povezan integracijski tok z dejanskim Argon2id loginom, JWT in vsemi izvedenimi backend handlerji;
- preverjanje Asset in Ticket toka od ustvarjanja do zaključka, zgodovine, obremenitve in konflikta tujega ključa;
- testna PostgreSQL CHECK napaka pri zapisu dogodka ter preverjanje povrnitve ustvarjanja, urejanja, dodelitve, zaključka in umika;
- odstranitev začasne omejitve in vseh Phase 8 fixture podatkov po testu.

Phase 4 izvaja backend M2, Phase 5 backend CRUD in vidnost za M3–M4, Phase 6 strežniško dodeljevanje za M5, Phase 7 backend zgodovine in prehodov za M3 ter M6–M7, Phase 8 pa povezano backend in rollback preverjanje. Uporabniški vmesniki zato še niso končani od začetka do konca; enako velja za preostale odjemalske tokove M1–M7, Android, QR, LLM in agenta. ADR 0002 ostaja predlagan do potrditve obeh članov. Zunanji Render, Neon in Groq niso bili fizično preverjeni; proxy veriga zato še ni potrjena in `AUTH_TRUST_PROXY_HOPS` ostaja 0.

## Lastništvo in sodelovanje

Luka je nosilec `prisma/`, `src/server/`, strežniških Route Handlerjev, integracijskih testov API, `compose.yaml` in CI. Po izvedenem življenjskem ciklu prijave so njegove naslednje naloge Docker, namestitev in širše integracijsko preverjanje.

Amar je nosilec spletnih komponent, `mobile/`, prihodnjega `src/server/ai/` ter odjemalskih in AI testov. Na tej veji je spletni vmesnik za M1–M7 dodan; naslednje preverjanje je dejanski brskalniški tok z bazo ter pregled integracijskega PR.

Oba sodelujeva pri arhitekturi, integraciji, skupnih datotekah v `src/app/`, dokumentaciji, pregledovanju kode in zagovoru. Pred spremembo skupne pogodbe ali datoteke drugega nosilca najprej preveriva odprte PR-je in uskladiva prekrivanje.

## Sledenje

- [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14): profesorjeve usmeritve.
- [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15): dokumentacija in potrjene arhitekturne odločitve.
- [Issue #16](https://github.com/is-fri-2026/fieldops-is/issues/16): poenostavitev osnovnega sistema.
- [Issue #17](https://github.com/is-fri-2026/fieldops-is/issues/17): časovnica in mejniki.

Aktualni rezultati avtomatskih preverjanj so vidni v [GitHub Actions](https://github.com/is-fri-2026/fieldops-is/actions). Uspešen CI potrjuje ponovljiv build in teste v svojem okolju, ne pa produkcijske namestitve ali še neizvedenih funkcionalnosti.
