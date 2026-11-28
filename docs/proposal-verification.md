# Preverba predloga FieldOps

Profesor je predlog odobril v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12) 16. novembra 2026. [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14) določa nadaljnje popravke dokumentacije, poenostavitev in časovnice. Amarjev prispevek k mobilnim pogojem za sprejem je v združenem [PR #13](https://github.com/is-fri-2026/fieldops-is/pull/13).

Nadaljevanje spremljamo ločeno: [dokumentacija in odločitve #15](https://github.com/is-fri-2026/fieldops-is/issues/15), [poenostavitev #16](https://github.com/is-fri-2026/fieldops-is/issues/16) ter [časovnica #17](https://github.com/is-fri-2026/fieldops-is/issues/17). Zgodbe izvedbe ostajajo odprte; popravljen predlog ni dokaz izvedenih funkcij.

## Pokritost zahtev

| Zahteva | Dokaz |
|---|---|
| Problem, uporabniki in razlog za rešitev | [Predlog](proposal.md), ena manjša delavnica ali laboratorij |
| Dve vlogi in pravice | Matrika admin/technician in preverjanje na strežniku |
| Uporabniške zgodbe | Sedem Must M1–M7 in štiri Should S1–S4 z merljivimi pogoji v [backlogu](backlog.json) in GitHub Issues |
| Relacijski model | [Pet entitet](data-model.md), 1:N in M:N prek Assignment; omejitve in transakcijska zgodovina |
| Arhitektura in alternative | [Arhitektura](architecture.md), [ADR 0001](decisions/0001-stack.md), dve alternativi |
| Mobilni del | Android: QR, seznam, ustvarjanje in urejanje prek istega API |
| LLM in agent | Ločen predlog ter [agent](agent.md) z izrecno potrditvijo pred pisanjem |
| Razdelitev dela | Luka: podatki, backend, varnost in infrastruktura; Amar: splet, Android in AI; skupna integracija in pregled |
| Časovnica | Oblak 7., vmesni zagovor M1–M7 8., Android 9., LLM 10., agent 11., končni zagovor 12. teden |
| Stroški | Potrjeni Render Free, Neon Free in Groq Free; [kvote in omejitve](free-tier-feasibility.md); novi ponudniki samo po novi skupni odločitvi |

## Preverjanje dokumentacije

`npm ci` namesti zaklenjena dokumentacijska orodja. `npm run validate` preveri OpenAPI 3.1 z Redocly, sintakso vseh Mermaid diagramov, lokalne povezave, pet entitet, enajst zgodb in strukturo pogodb. `git diff --check` preveri oblikovanje sprememb. Rezultati posamezne revizije so v [GitHub CI](https://github.com/is-fri-2026/fieldops-is/actions).

Validacija pogodbe ne pomeni, da so domenske operacije API že izvedene. V Phase 1 je izveden samo javni `GET /health`, ki s Prisma preveri povezavo do PostgreSQL in ob nedosegljivi bazi vrne saniran odgovor 503. Enotski in integracijski testi tega vedenja se izvajajo v `npm run validate`; podatkovni model, avtentikacija in M1–M7 ostajajo načrtovani v [testnem načrtu](../api-tests/README.md). ADR 0001 je `accepted` po potrditvi obeh članov v [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15).
