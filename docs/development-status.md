# Stanje razvoja

Zadnja posodobitev: 29. november 2026.

## Stabilni main

- Predlog je združen in označen s tagom `proposal`.
- Potrjeni sklad je Next.js, React, TypeScript, Prisma/PostgreSQL, Render, Neon, Groq, Expo, Docker in GitHub Actions.
- Aplikacijski backend, baza in javna namestitev še niso implementirani.

## Aktivno delo

| Veja | Nosilec | Obseg | Stanje |
|---|---|---|---|
| `feature/amar-web-shell` | Amar | Next.js spletna lupina, login, navigacija, Asset/Ticket CRUD UI, dodelitev tehnika, prehodi statusa, mock/HTTP odjemalec ter odjemalski testi | Objavljeno v Amarjevem forku in preverjeno; še ni na `main` |

## Integracijske meje

- Splet trenutno uporablja mock odjemalec v `src/lib/api/mock-client.ts`.
- Tipi v `src/lib/api/types.ts` sledijo `docs/api/openapi.yaml`.
- Preklop na pravi backend se izvede v `src/lib/api/index.ts`, ko so ustrezne Lukove poti združene.
- `src/lib/api/http-client.ts` je pripravljen za pogodbeno dogovorjene poti prijave, Asset/Ticket branja in mutacij, seznama tehnikov, dodelitve ter prehodov statusa; privzeto še ni aktiven.
- Mock podatki niso dokaz implementiranega backenda, avtentikacije ali avtorizacije.

## Izvedena preverjanja

- `npm run check`: OpenAPI, dokumentacija, ESLint, 16 testov Vitest in produkcijski Next.js build uspejo.
- `npm run test:e2e`: 14 testov uspe v namiznem in mobilnem profilu.
- Preverjena sta uspešna prijava in ogled časovnice ter razumljiva napaka ob napačnem geslu.
- Vizualno sta pregledana namizni in mobilni prikaz nadzorne plošče.
- HTTP-odjemalec ima teste za prijavo, Bearer glavo, odjavo in Problem Details; živi backend še ni bil klican.
- Asset CRUD UI ima validacijo, potrditve uspeha/napake in skrbniške kontrole; mock preverja podvojeno oznako in prepreči brisanje naprave s prijavami.
- Skritje kontrol tehniku je preverjeno kot uporabniška izkušnja, ne kot dokaz strežniške avtorizacije.
- Ticket CRUD UI tehniku omogoča prijavo in urejanje odprte prijave, skrbniku pa umik odprte prijave brez dodelitev; mock zapiše prikazane CREATED, UPDATED in DELETED dogodke.
- M5 UI skrbniku prikaže aktivne tehnike in obremenitev, prepreči podvojeno dodelitev ter doda ASSIGNED dogodek; to še ni dokaz strežniške transakcije ali avtorizacije.
- M6 UI samo dodeljenemu tehniku ponudi `OPEN → IN_PROGRESS → RESOLVED`, osveži časovnico in nastavi prikaz `resolvedAt`; mock zavrača admina in nedovoljene prehode, ne dokazuje pa strežniške transakcije ali sočasnosti.
- Brskalniški test izvede prehod med vlogama, vendar ne dokazuje strežniške določitve reporterja ali transakcijskega zapisa dogodka.

## Naslednje odvisnosti od backenda

1. `POST /api/auth/login` in `GET /api/auth/me`.
2. `GET /api/assets`.
3. `GET /api/tickets` in `GET /api/tickets/{ticketId}`.
4. `GET /api/tickets/{ticketId}/events`.
5. `GET /api/technicians` in `POST /api/tickets/{ticketId}/assignments`.
6. `POST /api/tickets/{ticketId}/status-changes`.

Za spremembo pogodbe se odpre Issue; splet ne dodaja vzporednega backenda.
