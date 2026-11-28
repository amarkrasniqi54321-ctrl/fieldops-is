# Stanje razvoja

Zadnja posodobitev: 28. november 2026.

## Stabilni main

- Predlog je združen in označen s tagom `proposal`.
- Potrjeni sklad je Next.js, React, TypeScript, Prisma/PostgreSQL, Render, Neon, Groq, Expo, Docker in GitHub Actions.
- Aplikacijski backend, baza in javna namestitev še niso implementirani.

## Aktivno delo

| Veja | Nosilec | Obseg | Stanje |
|---|---|---|---|
| `feature/amar-web-shell` | Amar | Next.js spletna lupina, login, navigacija, Asset/Ticket prikazi, mock odjemalec ter komponentni in brskalniški testi | Lokalno zaključeno in preverjeno; še ni na `main` |

## Integracijske meje

- Splet trenutno uporablja mock odjemalec v `src/lib/api/mock-client.ts`.
- Tipi v `src/lib/api/types.ts` sledijo `docs/api/openapi.yaml`.
- Preklop na pravi backend se izvede v `src/lib/api/index.ts`, ko so ustrezne Lukove poti združene.
- Mock podatki niso dokaz implementiranega backenda, avtentikacije ali avtorizacije.

## Izvedena preverjanja

- `npm run check`: OpenAPI, dokumentacija, ESLint, 5 testov Vitest in produkcijski Next.js build uspejo.
- `PLAYWRIGHT_CHANNEL=msedge npm run test:e2e`: 4 testi uspejo v namiznem in mobilnem profilu.
- Preverjena sta uspešna prijava in ogled časovnice ter razumljiva napaka ob napačnem geslu.
- Vizualno sta pregledana namizni in mobilni prikaz nadzorne plošče.

## Naslednje odvisnosti od backenda

1. `POST /api/auth/login` in `GET /api/auth/me`.
2. `GET /api/assets`.
3. `GET /api/tickets` in `GET /api/tickets/{ticketId}`.
4. `GET /api/tickets/{ticketId}/events`.

Za spremembo pogodbe se odpre Issue; splet ne dodaja vzporednega backenda.
