# Dnevnik uporabe UI

| Datum | Kdo je naročil | Orodje | Naročilo in dejanska uporaba | Obravnava rezultata |
|---|---|---|---|---|
| 2026-11-06 | Nosilec računa @luka1222424 | Codex, aktivna seja | Iz briefa in uradne predloge pripraviti predlog FieldOps, pet entitet, zgodbe, arhitekturo, ADR, OpenAPI, issueje, milestones in PR; uporabnik poda sočlanov račun @amarkrasniqi54321-ctrl. | Besedilo pripravljeno z UI; sprejeto v predlog za pregled, ne predstavljeno kot študentski samostojni pregled. Člana ga morata še razumeti, preveriti in po potrebi spremeniti. |
| 2026-11-06 | Ista seja | Codex in deterministični validatorji | Primerjati brief z uradnimi zahtevami; odkrita zahteva CRUD dveh virov, mobilni list/create/edit, Docker, testi/CI in štirje ADR do final. | Vključeno v zgodbe in načrt; ločena notranja prioriteta Should od obveznosti predmeta. Zavržene možnosti dodatnih domen/servisov. |
| 2026-11-06 | Ista seja | Codex, GitHub CLI | Preverjanje repozitorija in računov, objava 11 zgodb in 2 mejnikov, priprava PR, lokalna preverba pogodb/diagramov. | Številke issuejev so vrnjene iz GitHub, ne izmišljene. Podatki o človeškem pregledu in Moodle se ne sklepajo iz uspeha avtomatizacije. |
| 2026-11-06 | Na zahtevo @amarkrasniqi54321-ctrl | Codex | Primerjava predloga z rubriko, zgodbo S1 in pogodbo API; priprava mobilnih pogojev za sprejem ter popravek povezav na skupni repozitorij. | Scenariji so načrt za končni mejnik. Prispevek je pripravljen s pomočjo UI; človeški pregled in preizkus na telefonu še čakata. |

## Uskladitev po profesorjevem pregledu

| Datum | Naročnik | Orodje | Uporaba | Pregled in omejitve |
|---|---|---|---|---|
| 2026-11-28 | Luka Sveti (@luka1222424) | Codex in GitHub CLI | Pregled PR #12, Issue #14 in celotnega repozitorija; uskladitev slovenskega besedila, razdelitve dela, osnovnega modela/API, agentove potrditve, časovnice in Issues; preverba uradnih brezplačnih kvot. | Codex opravi tehnično samopreverbo s pogodbenimi validatorji in pregledom razlik. To ni nov človeški pregled drugega člana ali dokaz delovanja aplikacije. Status ADR ostane proposed brez potrditve obeh članov. |
| 2026-11-28 | Luka Sveti (@luka1222424) | Codex in GitHub CLI | Po zaključenih potrditvenih merilih v Issue #15 uskladiti aktivne reference na Render, Neon in Groq ter ADR 0001 označiti kot accepted. | Preverjena so bila označena merila v Issue #15; ločenih komentarjev članov ni bilo. Codex je spremenil dokumentacijo in preveril njen diff, ne pa delovanja še neimplementiranih storitev. |
| 2026-11-28 | Amar Krasniqi (@amarkrasniqi54321-ctrl) | Codex | Priprava začetne spletne lupine na veji `feature/amar-web-shell`: Next.js konfiguracija, prijava, navigacija, pregledi opreme in prijav, pogodbeno skladen mock odjemalec ter odjemalski testi. | Splet je namenoma ločen od še neimplementiranega backenda. Tipi so ročno preverjeni proti OpenAPI; mock ni predstavljen kot delujoč API. Pred združitvijo so zahtevani build, testi in pregled drugega člana. |
| 2026-11-28 | Amar Krasniqi (@amarkrasniqi54321-ctrl) | Codex in Playwright | Preverjanje uporabniškega toka spletne lupine v namiznem in mobilnem profilu ter vizualni pregled posnetkov zaslona. | Štirje brskalniški testi so uspeli lokalno v Microsoft Edge; preverjen je demo tok in napaka prijave, ne pa integracija s pravim API-jem. |
| 2026-11-28 | Amar Krasniqi (@amarkrasniqi54321-ctrl) | Codex | Priprava tipiziranega HTTP-odjemalca po obstoječi OpenAPI pogodbi, preklopa mock/API in testov upravljanja Bearer žetona ter Problem Details. | Osem testov Vitest, štirje testi Playwright in produkcijski build so uspeli. HTTP-odjemalec ostaja neaktiven do Lukovega backenda; živi API ni bil preizkušen. |
| 2026-11-28 | Amar Krasniqi (@amarkrasniqi54321-ctrl) | Codex in Playwright | Izvedba Asset CRUD uporabniškega vmesnika, validacije, mock mutacij in pogodbenih HTTP metod; pregled namiznega in mobilnega prikaza. | Deset testov Vitest in osem testov Playwright je uspelo. E2E je odkril deljeno referenco mock seznama; popravljeno je kopiranje DTO-jev. Strežniške pravice, baza in konflikti še niso preverjeni brez Lukovega API-ja. |
| 2026-11-29 | Amar Krasniqi (@amarkrasniqi54321-ctrl) | Codex in Playwright | Izvedba Ticket create/edit/delete uporabniškega vmesnika, pogodbenih HTTP metod, mock dogodkov in prehoda med tehniško ter skrbniško vlogo. | Dvanajst testov Vitest in deset testov Playwright je uspelo v stabilizirani konfiguraciji z dvema delavcema. Vizualno sta pregledana oba profila. Reporter, pravice, logični umik in dogodki še zahtevajo Lukov backend ter API integracijske teste. |
| 2026-11-29 | Amar Krasniqi (@amarkrasniqi54321-ctrl) | Codex in Playwright | Izvedba M5 odjemalskega toka: seznam aktivnih tehnikov z obremenitvijo, skrbniška dodelitev, pogodbeni HTTP metodi in prikaz ASSIGNED dogodka. | Štirinajst testov Vitest in dvanajst testov Playwright je uspelo; prikaz je vizualno pregledan v obeh profilih. Mock preverja vlogo, stanje in podvojeni par, vendar ne dokazuje strežniške avtorizacije, enolične omejitve ali transakcije. |

Ohranili smo prvotne zapise uporabe AI in dejanske prispevke v zgodovini Git. Datumi in obseg preteklih zapisov opisujejo takratno stanje; današnjo odobritev predloga izkazujeta PR #12 in Issue #14.

## Preverjanje rezultatov

Rezultate orodij preverimo z lokalno validacijo in GitHub CI ter zabeležimo dejanske izide v PR. Aplikacijski testi, živi klici LLM in fizični Android preizkus v tej dokumentacijski reviziji niso izvedeni. Človeških potrditev in prispevkov ne pripisujemo brez dejanskega dokaza.

Viri zahtev in rubrike so navedeni v [predlogu](proposal.md); uradni viri ponudnikov so v [preverbi brezplačnega sklada](free-tier-feasibility.md).
