# Preverjanje API in odjemalcev

Izvedljivi testi v `tests/` na ločeni bazi `fieldops_test` pokrivajo okolje in `/health`, avtentikacijo, Asset in Ticket CRUD, dodelitve, prehode statusov, zgodovino ter povezani backend tok. Preverjajo tudi povrnitev sprememb, ko PostgreSQL zavrne zapis dogodka. `npm run validate` preveri še dokumentacijo, OpenAPI, TypeScript in ESLint. Spletni odjemalec ima ločene teste v `src/` in brskalniške scenarije z mockom v `e2e/`; stanje preverjanj je v [pregledu razvoja](../docs/development-status.md).

## Jedro M1–M7: do vmesnega zagovora v 8. tednu

Luka vodi integracijske teste API na ločeni PostgreSQL bazi. Izvedeni sklopi so:

1. **Prijava in pravice:** aktiven račun dobi 30-minutni JWT; napačno geslo, neaktiven račun ali neveljaven JWT vrnejo 401; tehnik na skrbniški operaciji 403.
2. **Oprema:** CRUD vrne 201/200/200/204; enolična inventoryCode in izbris opreme s prijavami vrneta 409; manjkajoč vir 404, neveljaven DTO 422.
3. **Obravnava:** Ticket → Assignment → IN_PROGRESS → RESOLVED → zgodovina. Preverimo avtorja iz JWT, vidnost, upravičenega tehnika, dovoljene prehode ter dogodek ob vsakem uspehu.

Dodatno testi preverjajo filtriranje pred izračunom total, ostranjevanje, logični umik OPEN brez dodelitev, skrbnikov dostop do ohranjene zgodovine in povrnitev ob napaki dogodka. Dve sočasni dodelitvi istega para ustvarita le eno povezavo in en dogodek. Sočasna ponovitev istega prehoda uspe le enkrat; transakcija preveri aktualno stanje prijave. Phase 8 poveže dejanski Argon2id login in izdani JWT z vsemi izvedenimi handlerji ter z začasno testno CHECK omejitvijo potrdi atomsko povrnitev ustvarjanja, urejanja, dodelitve, zaključka in umika. Metapodatki v osnovi uporabljajo zadnji veljaven zapis, brez klientovega polja version.

Amar vodi teste spletnih potekov obeh vlog: prijava, CRUD, filtriranje, dodelitev, status in zgodovina. Docker, oblak, migracije in javni `/health` so pripravljeni; testi ne smejo uporabljati produkcijske baze.

## Android, LLM in agent

- **9. teden, Amar:** fizični Android, QR z UUID, ročni vnos, list/create/edit prek nameščenega API, SecureStore, 401/403/404/409/422, offline in brez samodejnega ponavljanja oddaje.
- **10. teden, Amar:** mock LLM za veljaven/napačen JSON, enum, timeout, kvoto in ročni nadomestni tok; predlog ne ustvari prijave.
- **11. teden, Amar in Luka pri integraciji:** agent res uporabi obe bralni orodji; brez klika ne piše, model nima pisalnega orodja; potrditev zahteva JWT in `confirmed: true`; ponovno preveri pravice ter trenutno prijavo/kandidata. Dvojni klik, podvojen par in neuspešen dogodek ne ustvarijo dodatnih zapisov.
- **12. teden, oba:** končno preverjanje integracije, namestitve, dokumentacije in zagovor.

Živo evalvacijo LLM izvedemo ločeno in zabeležimo model, datum ter dejanski rezultat. CI uporablja mock in ne potrebuje plačljivih klicev. Primeri zahtev uporabljajo okoljske žetone, ne poverilnic v Gitu.

## Poznejša zaščita

Optimistično zaklepanje z `version`, podpisani potrditveni žetoni, `nonce` in napredna idempotenca niso pogoji osnovnega MVP. Njihove teste dodamo skupaj z morebitno implementacijo, ne kot obvezne teste še neizvedene zaščite.
