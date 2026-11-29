# Načrt preverjanja API in odjemalcev

Izvedljivi testi v `tests/` trenutno pokrivajo validacijo okolja, poizvedbo `SELECT 1` ter odgovora 200/503 javnega `/health` z ločeno testno bazo. `npm run validate` poleg njih preveri dokumentacijo, OpenAPI, TypeScript in ESLint. Spodaj je načrt dodatnih testov za še neizvedene zgodbe M1–M7 in poznejše odjemalce.

## Jedro M1–M7: do vmesnega zagovora v 8. tednu

Luka vodi integracijske teste API na ločeni PostgreSQL bazi. Najmanj trije sklopi so:

1. **Prijava in pravice:** aktiven račun dobi 30-minutni JWT; napačno geslo, neaktiven račun ali neveljaven JWT vrnejo 401; tehnik na skrbniški operaciji 403.
2. **Oprema:** CRUD vrne 201/200/200/204; enolična inventoryCode in izbris opreme s prijavami vrneta 409; manjkajoč vir 404, neveljaven DTO 422.
3. **Obravnava:** Ticket → Assignment → IN_PROGRESS → RESOLVED → zgodovina. Preverimo avtorja iz JWT, vidnost, upravičenega tehnika, dovoljene prehode ter dogodek ob vsakem uspehu.

Dodatno preverimo filtriranje pred izračunom total, ostranjevanje, logični umik OPEN brez dodelitev, skrbnikov dostop do ohranjene zgodovine in povrnitev ob napaki dogodka. Dve sočasni dodelitvi istega para smeta ustvariti le eno povezavo in en dogodek. Sočasna ponovitev istega prehoda sme uspeti le enkrat; transakcija preveri aktualno stanje prijave. Metapodatki v osnovi uporabljajo zadnji veljaven zapis, brez klientovega polja version.

Amar vodi teste spletnih potekov obeh vlog: prijava, CRUD, filtriranje, dodelitev, status in zgodovina. Docker, oblak, migracije in preverjanje javnega `/health` pripravimo že v 7. tednu; testi ne smejo uporabljati produkcijske baze.

## Android, LLM in agent

- **9. teden, Amar:** fizični Android, QR z UUID, ročni vnos, list/create/edit prek nameščenega API, SecureStore, 401/403/404/409/422, offline in brez samodejnega ponavljanja oddaje.
- **10. teden, Amar:** mock LLM za veljaven/napačen JSON, enum, timeout, kvoto in ročni nadomestni tok; predlog ne ustvari prijave.
- **11. teden, Amar in Luka pri integraciji:** agent res uporabi obe bralni orodji; brez klika ne piše, model nima pisalnega orodja; potrditev zahteva JWT in `confirmed: true`; ponovno preveri pravice ter trenutno prijavo/kandidata. Dvojni klik, podvojen par in neuspešen dogodek ne ustvarijo dodatnih zapisov.
- **12. teden, oba:** končno preverjanje integracije, namestitve, dokumentacije in zagovor.

Živo evalvacijo LLM izvedemo ločeno in zabeležimo model, datum ter dejanski rezultat. CI uporablja mock in ne potrebuje plačljivih klicev. Primeri zahtev uporabljajo okoljske žetone, ne poverilnic v Gitu.

## Poznejša zaščita

Optimistično zaklepanje z `version`, podpisani potrditveni žetoni, `nonce` in napredna idempotenca niso pogoji osnovnega MVP. Njihove teste dodamo skupaj z morebitno implementacijo, ne kot obvezne teste še neizvedene zaščite.
