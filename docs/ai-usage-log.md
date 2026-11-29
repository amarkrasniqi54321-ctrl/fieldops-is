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
| 2026-11-28 | Luka Sveti (@luka1222424) | Codex, GitHub CLI in lokalna razvojna orodja | Združiti potrjeni predlog, označiti merge commit in začeti Phase 1: Next.js temelj, dve lokalni bazi, Prisma, `GET /health`, testi in CI. | Uporabnik je naročil izvedbo. RED/GREEN teste, obe povezavi `SELECT 1`, odgovora 200/503, validacijo in build je izvedel Codex; to ni človeški pregled drugega člana niti dokaz še neizvedenih funkcij M1–M7. |
| 2026-11-29 | Luka Sveti (@luka1222424) | Codex in lokalna razvojna orodja | Integrirati priloženi Phase 2 arhiv: Prisma shemo, seed, DB test, začetno migracijo, minimalni CI in dokumentacijo. | Codex je prenesel priloženo kodo, ustvaril in uporabil migracijo, izvedel lokalni seed ter obstoječe teste. Odpravljena je bila samo lokalna napaka pri razčlenjevanju seed gesla; auth, CRUD in M1–M7 niso predstavljeni kot izvedeni. |
| 2026-11-29 | Luka Sveti (@luka1222424) | ChatGPT in Codex z lokalnimi razvojnimi orodji | Pripraviti in integrirati priloženi Phase 3 strežniški auth: JWT, prijavo, preverjanje uporabnika, limiter, API test, ADR in dokumentacijo. | Pripravljeno kodo je ustvaril ChatGPT, Codex pa jo je prenesel brez ponovne generacije, minimalno konfiguriral in lokalno preveril. To ni človeška potrditev ADR 0002 ali dokaz še neizvedenega uporabniškega vmesnika. |
| 2026-11-29 | Luka Sveti (@luka1222424) | ChatGPT in Codex z lokalnimi razvojnimi orodji | Pripraviti in integrirati priloženi Phase 4 strežniški Asset CRUD, skupni parser zahtev in integracijske teste. | Pripravljeno kodo je ustvaril ChatGPT, Codex pa jo je prenesel brez ponovne generacije ter preveril lokalno in v CI. Popravek parserja je bilo zaradi neusklajene prazne vrstice treba uporabiti vsebinsko; auth vedenje ni bilo namenoma spremenjeno. To ni dokaz Asset UI ali zaključene M2. |

Ohranili smo prvotne zapise uporabe AI in dejanske prispevke v zgodovini Git. Datumi in obseg preteklih zapisov opisujejo takratno stanje; današnjo odobritev predloga izkazujeta PR #12 in Issue #14.

## Preverjanje rezultatov

Rezultate orodij preverimo z lokalno validacijo in GitHub CI ter zabeležimo dejanske izide v PR. Izvedeni so tehnični, podatkovni, auth in Asset API testi Phase 1–4; živi klici LLM in fizični Android preizkus niso izvedeni. Človeških potrditev in prispevkov ne pripisujemo brez dejanskega dokaza.

Viri zahtev in rubrike so navedeni v [predlogu](proposal.md); uradni viri ponudnikov so v [preverbi brezplačnega sklada](free-tier-feasibility.md).
