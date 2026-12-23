# FieldOps – priprava na končni zagovor

Ta dokument je scenarij in kontrolni seznam. Lokalni skupni predogled ni dokaz produkcijske objave. Dejanske rezultate po združitvi zapisujemo v [stanje razvoja](development-status.md).

## Pred oddajo

1. Splet, Android, S2 in S3 so združeni v `main`. Starejša odprta PR #26 in #30 primerjajta z aktualnim `main`; podvojenega dela ne združujta.
2. Pred oddajo še enkrat preverita CI, produkcijski build, mobilni typecheck in teste na aktualnem `main`, nato CD za isti commit in javni `/health`. Zadnji potrjeni produkcijski rezultati so v [stanju razvoja](development-status.md).
3. Ročno preverita prijavo obeh vlog, opremo, prijave, dodelitev, statusna prehoda in zgodovino. Prek javnega API-ja preverita Android. S2 in S3 preizkusita z veljavnim strežniškim Groq ključem, brez izpisovanja ključa, JWT ali gesel. Pri S3 pred klikom Potrdi preverita, da dodelitve ni, po kliku pa je natanko ena.
4. Potrdita, da [README](../README.md) vsebuje javni URL, diagram, lokalni zagon in mobilna navodila; v `docs/decisions/` so štirje vsebinski ADR in [dnevnik uporabe AI](ai-usage-log.md) je ažuren. ADR 0002 in 0003 lahko označita `accepted` šele po dejanski potrditvi obeh članov.
5. Po uspešni objavi in preverbi nastavita tag `final` na točen commit `main`; preverita, da je javni repozitorij dostopen. Taga ne nastavljajta na lokalni predogled.

## Šestminutni prikaz

| Čas | Pokažem | Kaj razložim |
|---|---|
| 0:00–0:40 | Javni URL, `/health`, prijava | Render poganja aplikacijo, Neon hrani podatke; pravice se preverjajo na strežniku. |
| 0:40–1:40 | Skrbnikov pregled opreme in prijav | API vrne samo javne DTO; vloga določa dovoljene operacije. |
| 1:40–2:35 | Tehnikov pogled in eno prijavo | Tehnik vidi svoje ali dodeljene prijave; spremembe imajo zgodovino. |
| 2:35–3:20 | Android: prijava, seznam, QR ali ročni UUID | Aplikacija uporablja javni API in SecureStore. Ob izgubi povezave pokaže napako; pisanja ne ponovi samodejno. |
| 3:20–4:15 | S2: predlog iz opisa, uporaba ali zavrnitev | Model vrne samo preverjen naslov, kategorijo in prioriteto. Prijavo še vedno odda uporabnik. |
| 4:15–5:30 | S3: predlagaj tehnika, zavrni ali potrdi | Model ima le bralni orodji. Strežnik preveri kandidata; šele potrditev zapiše dodelitev in dogodek. |
| 5:30–6:00 | GitHub CI/CD in kratka omejitev | Pokažem preverjeni commit, objavo ter pojasnim, da ob izpadu Groqa ostaneta ročni vnos in ročna dodelitev. |

Za prikaz pripravi že obstoječo odprto prijavo in primeren aktivni tehniški račun. Pred zagovorom preveri javni URL in pripravi nadomestni ročni potek, če je Groq ali Render začasno nedosegljiv.

## Sprememba v živo in individualna vprašanja

Profesor lahko zahteva poljubno spremembo. Pred zagovorom vsak član enkrat sam poišče pot od spletnega obrazca ali Android zaslona do HTTP odjemalca, Route Handlerja, storitve, Prisma modela in testa. Pri spremembi najprej povej, kateri DTO, OpenAPI, pravica, UI in test se morajo spremeniti; nato naredi najmanjši delujoč popravek, zaženi povezane teste in pokaži CI oziroma začetek objave.

Vsak član mora znati razložiti tudi naključno datoteko, ki je ni napisal. Posebej ponovi: JWT in aktualna vloga v bazi; `401` proti `403` proti `409`; transakcija Assignment + TicketEvent; migracije in ločeni povezavi Neon; varen mobilni žeton in negotov izid pisanja; validacija izhoda LLM; dve agentovi bralni orodji in ločena potrditev. Vprašanja lahko pridejo iz katerega koli tedna.

Uradni [kriteriji končnega zagovora](https://is-professor.github.io/is-labs/project/rubrics/final/) zahtevajo šest minut prikaza, osem minut spremembe v živo in šest minut individualnih vprašanj za ekipo.
