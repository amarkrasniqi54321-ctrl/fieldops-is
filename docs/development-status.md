# Stanje razvoja FieldOps

Razdelki so zapisani po datumih; starejši odstavki opisujejo stanje ob svojem preverjanju.

## Produkcijska preverba (29. december 2026)

Na javnem Render naslovu teče združeni `main` `6fa122d`; GitHub CI 51588539163 in CD 51588881541 sta uspešna za ta commit. `/health` vrne 200 in status ok. Prijava vseh treh demo vlog, JWT, `/api/auth/me`, oprema, prijave, dodelitev ter statusna prehoda so bili preverjeni proti javnemu API-ju. Androidov živi API test je uspel 2/2. Ponovni ročni preizkus emulatorja 29. decembra je potrdil prijavo Tehnika 1 in Skrbnika, pregled opreme in prijav, podrobnosti, skrbniške možnosti dodelitve, odjavo, obnovitev seje po ponovnem zagonu, kamero in iskanje z ročnim UUID. Dejanski zajem QR je uporabnik ponovno uspešno preveril 29. decembra: aplikacija je prikazala pravilno napravo Elektromotor.

Po nastavitvi Groq/Render 29. decembra sta živa S2 in S3 zahtevka vrnila 200. S2 je vrnil preverjen naslov in oznake; javni spletni obrazec je predlog prikazal in ga uporabil brez oddaje prijave. S3 je vrnil kandidata z razlogom brez spremembe prijave ali dogodkov; javni spletni vmesnik je prikazal predlog in zavrnitev. Na namenski demo prijavi je izrecna API potrditev ustvarila eno dodelitev in en dogodek ASSIGNED, ponovitev pa je vrnila 409 brez novega dogodka. Dodeljeni tehnik je prijavo premaknil OPEN → IN_PROGRESS → RESOLVED. Gesla, JWT in Groq ključ niso v repozitoriju ali dnevniku. Prejšnji produkcijski 503 je zgodovinski izid pred popravljeno konfiguracijo.

PR #26 in #30 sta starejša odprta PR-ja; pred morebitno združitvijo ju je treba primerjati z aktualnim `main`. Pred končno oddajo ostaneta pregled dokumentacije obeh članov in tag `final` na preverjenem commitu `main`.

## Ponovna skupna validacija S3 (23. december 2026)

Na lokalni veji `feature/luka-agent-assignment-api` smo združili dosedanji vrh PR #39 (`84a7664`) s PR #37 (`be66182`), brez posega v `main` ali prepisovanja zgodovine. Konflikt v `docs/ai-usage-log.md` je rešen z ohranitvijo zapisov obeh članov. Na sveži izolirani PostgreSQL 17 bazi je uspela migracija in vseh 10 S3 API testov; celotni `npm run validate`: 111 uspešnih, dva namensko preskočena živa evala (S2 in S3), produkcijski build in `git diff --check` uspešni. Ločeno je na commitu PR #32 (`1dc8cdc`) uspel TypeScript in 22 mobilnih testov, dva živa testa preskočena. Amarjev živi Qwen preizkus (trije uspešni tokovi) je dokumentiran spodaj; v tem ponovnem preverjanju ni bil ponovljen. CI novega skupnega commita in združitev v `main` sta še naslednji korak.

## Živi lokalni preizkus S3 (23. december 2026)

V izoliranem predogledu sta bila združena Lukov osnutek PR #39 (`84a7664`) in Amarjev popravek PR #37 (`790d9e6`), brez spremembe produkcije ali obeh PR-jev. Prvi živi klic izbranega modela `qwen/qwen3.8-27b` je vrnil Markdown namesto čistega JSON, zato je priporočilo pravilno končalo s 503 brez zapisa. Amarjev Groq adapter zdaj po obeh uspešnih branjih onemogoči nadaljnje orodne klice in zahteva JSON način; strežnik še vedno preveri shemo in kandidata. Živi potek z Qwen je nato trikrat uspel proti lokalni bazi `fieldops_test`: pred potrditvijo ni bilo dodelitve ali dogodka, po potrditvi je nastal natanko en par in en dogodek ASSIGNED. Enkrat je uspel tudi diagnostični preizkus z `openai/gpt-oss-120b`. Dodan je izrecno vklopljen sintetični eval test; v CI ostaja preskočen. Deset Lukovih API testov v istem lokalnem predogledu je uspešnih. V času tega preizkusa PR #39 še ni vseboval novega adapterja; stanje po posodobitvi je povzeto na vrhu dokumenta.

## Dodaten popravek PR #37 (23. december 2026)

Po Lukovem pregledu agent vrne 409 takoj, ko obe bralni orodji potrdita, da ni primernega tehnika. Izid ni več odvisen od tega, ali model nato vrne veljaven zaključni JSON. Dodana sta testa za prazen seznam in za vse že dodeljene tehnike v obrnjenem vrstnem redu orodij; 13 usmerjenih testov, TypeScript in ESLint so uspešni. Lukov S3 backend je v ločenem osnutku PR #39 in še ni združen; integracijski Groq preizkus je tedaj ostal naslednji korak.

## 11. teden: agent za dodelitev (osnutek PR #37)

Amarjeva veja vsebuje omejeno bralno zanko za `getTicket` in `listTechnicians`, Groq adapter ter spletni prikaz predloga z ločenima gumboma Potrdi in Zavrni. Zanka preveri argumente, največ 6 orodnih in 4 modelske klice, 30-sekundni rok, popolnost seznama, status prijave in izbiro še nedodeljenega tehnika z najmanj aktivnimi prijavami. Model nima pisalnega orodja. Splet pokliče ločeno potrditveno pot šele po kliku in ob negotovem izidu zahteva osvežitev stanja. Ročna dodelitev ostaja na voljo.

Usmerjeni testi za agentovo jedro, Groq adapter, spletni predogled in HTTP odjemalca: 28 uspešnih. Po namestitvi Dockerja je 22. decembra na lokalni izolirani bazi `fieldops_test` uspela Prisma migracija in celoten `npm run validate`: 90 testov uspešnih, 1 namerno preskočen, TypeScript, ESLint, OpenAPI in dokumentacija uspešni. Produkcijski build in GitHub CI PR #37 sta prav tako uspešna. Strežniška handlerja S3, omejitev 5 zahtev/minuto/skrbnika, JWT povezava bralnih orodij, transakcijska ponovna preverba in živi preizkus še niso del Amarjeve veje; Luka jih obravnava v Issue #38. S3 tedaj še ni bil integriran; preverjanje v produkciji je bilo tedaj še odprto.

### Integracija S3 API (Issue #38, 23. december 2026)

Lukova lokalna integracijska veja združuje vrhova PR #37 (`8763268`) in PR #36 (`842164b`) ter dodaja `POST /api/agent/assignment-recommendations` in `POST /api/agent/assignment-confirmations`. Pravice se preverjajo iz trenutne baze, bralni orodji in potrditvena zahteva kličejo obstoječe REST handlerje z istim JWT znotraj strežniškega procesa (brez self-fetch ali zaupanja glavi Host). Priporočilo ima ločeno pomnilniško omejitev petih zahtev/minuto/skrbnika; potrditev ne kliče LLM in uporabi obstoječo transakcijo Assignment + ASSIGNED. OpenAPI, model baze, Amarjeve datoteke in CD ostanejo nespremenjeni.

Deset novih API integracijskih testov uporablja migrirano lokalno PostgreSQL 17 bazo in lažni Groq: bralni tok brez zapisov, izrecna potrditev, podvojena potrditev, pravice, stroga validacija, spremenjeno stanje, kvota, nedovoljena orodja, zavrnjen JWT med zanko in 30-sekundni timeout. Celotni lokalni validator: 108 uspešnih, 1 preskočen živi S2 eval. Živi S3 Groq, fizični Android, pregled na GitHubu, skupna potrditev in produkcijska integracija še niso potrjeni.

## 10. teden: predlog prijave z LLM (Amarjev del)

V [PR #34](https://github.com/is-fri-2026/fieldops-is/pull/34) je adapter za enkraten predlog `{ title, priority, category }` iz opisa okvare. Uporablja strogi JSON schema način, Zod validacijo, 15-sekundni timeout tudi med branjem odgovora in omejitev 800 izhodnih žetonov. Omejevalnik dopušča pet zahtev na minuto na uporabnika. Na zasebnem lokalnem okolju je bil izveden živi eval desetih primerov: `gpt-oss-20b` je dosegel 4/10, `gpt-oss-120b` 8/10 in nato 7/10, izbrani `qwen/qwen3.8-27b` pa je prestal eval test in pri ponovitvi dosegel 10/10. Trinajst lokalnih testov adapterja in omejevalnika je uspešnih; živi eval ostane privzeto preskočen v CI. Ključ ni del repozitorija. Podrobnosti so v [opisu funkcije](llm-ticket-suggestions.md).

V [osnutku PR #35](https://github.com/is-fri-2026/fieldops-is/pull/35), ki vključuje tudi odprti PR #31, je spletni obrazec. Tehnik lahko pošlje opis na `POST /api/ai/ticket-suggestions`, ločeno pregleda predlog in ga uporabi ali zavrže. Predlog sam ne odda prijave; ob napaki ostane ročni obrazec uporaben. Zastarel odgovor po spremembi opisa se ne uporabi. Uspelo je 23 odjemalskih testov, 16 brskalniških scenarijev v namiznem in mobilnem profilu, TypeScript, ESLint, OpenAPI, dokumentacijski validator in produkcijski build. PostgreSQL integracijo je preveril CI PR #35 s testno bazo.

PR #35 vsebuje tudi adapter iz PR #34. Lukov Route Handler, avtentikacija, dnevnik porabe in API integracijski testi so pripravljeni v [osnutku PR #36](https://github.com/is-fri-2026/fieldops-is/pull/36), povezanem z [Issue #33](https://github.com/is-fri-2026/fieldops-is/issues/33). V ločenem lokalnem predogledu je 18. decembra uspela migracija na izolirani PostgreSQL 17 bazi in vseh 8 novih API integracijskih testov. V brskalniku je tehnik proti lokalnemu API-ju in ponarejenemu ponudniku pregledal predlog, ga uporabil in oddal prijavo z dogodkom CREATED. Ob ponarejenem izpadu ponudnika (503) je ročna oddaja uspela. Dodaten lokalni preizkus na ločeni PostgreSQL bazi in dejanskem Groqu je potrdil prijavo tehnika, `GET /api/auth/me`, predlog `HIGH/ELECTRICAL`, nespremenjeno število prijav ter zavrnitev skrbnika s 403. Samodejni brskalniški potek je potrdil, da predlog pred klikom ne spremeni naslova in da se uporabi šele po potrditvi. Amar je nato v vidnem lokalnem brskalniku z dejanskim Groqom preveril prikaz predloga in uporabo: naslov, kategorija Električna in prioriteta Visoka so se prenesli v obrazec. Prijave pri tem ni oddal. Pri hitrem ponovnem poskusu je ponudnik vrnil 503, obrazec pa je ostal uporaben. Luka je PR #36 na commitu `842164b` uskladil z adapterjem iz PR #34; PR-ji ostajajo odprti za skupni pregled in dogovor o vrstnem redu združevanja.

## Dodaten popravek PR #32 (23. december 2026)

Po Lukovem ponovnem pregledu je mobilna odjava dobila trajno oznako nedokončanega brisanja žetona. Ob zagonu aplikacija stare seje ne obnovi, dokler oznake in žetona ne odstrani; pri napaki SecureStore ponudi ponovni poskus odjave. Regresijski testi vključujejo ponovni zagon po neuspelem brisanju ter nadaljnjo napako brisanja. Lokalno so uspešni TypeScript in 22 testov; 2 živa testa ostajata privzeto preskočena. Ponovni ročni preizkus tega robnega primera v emulatorju še ni izveden.

## Mobilni popravki po drugem pregledu (18. december 2026)

Na odprtem PR #32 commit `40a64ac` ohrani zaklep aktivne pisalne zahteve tudi po odhodu z obrazca. Osvežitev seznama ali prijave pred zaključkom zahteve je blokirana, zato prehiter GET ne odklene ponovne oddaje. Odgovor 5xx pri pisanju šteje kot negotov izid. Če SecureStore ne more odstraniti žetona, prijava ostane blokirana in zaslon ponudi ponovni poskus odjave. Mobilni TypeScript in 19 lokalnih testov so uspešni; 2 živa testa sta privzeto preskočena. [CI za commit `40a64ac`](https://github.com/is-fri-2026/fieldops-is/actions/runs/50178727807) je zelen, vključno z mobilnim jobom, PostgreSQL, buildom in Docker smoke testom. Ročnega preizkusa novih tekmovalnih primerov v emulatorju še ni bilo; Luka mora pregledati popravke pred združitvijo.

## Popravki po pregledu mobilnega PR #32 (14. december 2026)

Luka je potrdil izbiro Expo SDK 54 in React Native v ADR 0004 ter pred združitvijo zahteval izolacijo sej, zaščito QR iskanja, časovno omejitev do konca odgovora in mobilne CI preverbe. Mobilni odjemalec zdaj uporablja generacije sej in zahtev, zato pozni odgovor ali 401 stare seje ne spremeni nove. Odjava odstrani tudi prikazano napravo, prijavo, sezname in vnosni obrazec. Novo iskanje UUID takoj skrije prejšnjo napravo; stale GET je prezrt, ponovni zajem iste QR kode pa zaklenjen.

Časovna omejitev velja skozi branje telesa odgovora. Po negotovem pisalnem izidu je ponovni poskus blokiran do osvežitve dejanskega seznama ali prijave. [CI za commit `ee3ca6a`](https://github.com/is-fri-2026/fieldops-is/actions/runs/49390221873) je uspešno izvedel ločeni mobilni job (`npm ci`, TypeScript, lokalni testi) in skupno validacijo s PostgreSQL ter Dockerjem; živi testi se ne zaženejo privzeto. Uporabnik je v emulatorju po popravkih preveril menjavo računa po neshranjenem osnutku, izginotje prejšnje naprave ob spremembi UUID in ponovni zajem QR. Hitri asinhroni preklop sej in dvojni dogodek kamere sta preverjena z avtomatiziranimi testi; ročno ostajata nepreverjena. Lukov ponovni pregled PR #32 in spremembe CI sta še potrebna pred združitvijo. Podrobni statusi so v [poročilu](mobile-live-verification.md).

## 9. teden: Android odjemalec (veja `feature/amar-mobile-s1`)

Po združitvi vmesnega PR #29 v `main` je Amar v `mobile/` dodal Expo SDK 54 aplikacijo. Uporablja objavljeni REST API, prijavo in preverjanje JWT, SecureStore, sezname opreme in dovoljenih prijav, QR branje UUID z ročnim vnosom, ustvarjanje in urejanje prijav, skrbniško dodeljevanje tehnika ter statusna prehoda dodeljenega tehnika. Ob napakah pokaže sporočilo; ob 401 odstrani žeton. Po negotovem omrežnem izidu pisanja zahteve samodejno ne ponovi in omogoči osvežitev trenutne prijave. Ob odjavi izbriše tudi vnosni polji prijave.

Na Android emulatorju so se v aplikacijo uspešno prijavili skrbnik in oba tehnika. Seja se je po ponovnem zagonu emulatorja obnovila; odjava je vrnila prijavni obrazec. Uporabnik je v Androidu ročno ustvaril in uredil prijavo, preveril napako za neveljaven UUID, kot skrbnik dodelil tehnika 2 in kot ta tehnik izvedel oba statusna prehoda. Končni `RESOLVED` in vseh pet dogodkov je potrdil javni API. Uporabnik je nato s kamero prebral QR v virtualni sceni emulatorja; aplikacija je odprla pravilno napravo Elektromotor z možnostjo prijave okvare. Živi integracijski preizkus mobilnega API-odjemalca je proti javnemu Render API-ju preveril JWT, vloge, vidnost, zavrnitve pravic in ločen povezani potek. Uspeli so TypeScript, 15 lokalnih testov, dva živa testa, Android export in mobilni ter skupni CI. Ob odvzetem dovoljenju kamere je aplikacija ponudila ročni vnos; ob nedosegljivem API-ju je pokazala napako in po obnovitvi povezave uspešno ponovila branje. Zgodba S1 je funkcionalno preverjena v emulatorju, PR #32 pa čaka na Lukov ponovni pregled. Hladen zagon Renderja, fizična naprava in izpad med pisanjem niso bili preizkušeni. Natančni statusi in omejitve so v [poročilu](mobile-live-verification.md). ADR 0004 je sprejet po potrditvi obeh članov. Podrobnosti zagona so v [mobile/README.md](../mobile/README.md).

## Integracija za vmesni zagovor

Predlog je združen v `main`, združitveni commit je označen s tagom `proposal`, ADR 0001 pa je po potrditvi obeh članov v Issue #15 sprejet. Potrjeni ponudniki za poznejšo brezplačno namestitev so Render, Neon in Groq; lokalni temelj ne potrebuje nobene zunanje storitve.

Phase 1–9 so združene v `main`. Phase 10 je dodal javno namestitev, integracijska veja pa Amarjev spletni vmesnik za M1–M7. Splet privzeto uporablja dejanski `/api` na istem izvoru; `NEXT_PUBLIC_USE_MOCK_API=true` je namenjen samo izoliranim odjemalskim testom. Dodani so prijava in odjava, pregledi opreme in prijav, ustvarjanje in urejanje, administratorsko dodeljevanje, statusna prehoda ter časovnica. Strežniške pravice in transakcije ostajajo v backendu. Poleg tega je izvedeno:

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

- večstopenjski Dockerfile z Node.js 22, Next.js standalone izhodom ter runtime podporo za Prisma in Argon2id;
- opcijski BuildKit CA secret za varno lokalno gradnjo za TLS-prestrezajočim proxyjem brez izklopa preverjanja certifikatov;
- lokalni Docker build in dejanski HTTP preizkus `GET /health`, `POST /api/auth/login` ter `GET /api/auth/me` proti razvojni PostgreSQL;
- CI Docker build in smoke test proti izključno testni PostgreSQL;
- stroga skripta za preverjanje neposredne Neon povezave in varovana ročna inicializacija prazne demo baze;
- CD workflow, ki lahko po uspešnem CI aktualnega `main` izvede migracijo in sproži točno preverjeni Render deploy;
- predlagani ADR 0003 za dostavo, migracije in omejitve brezplačnih storitev.

Phase 10 je dodal in dejansko preveril:

- Neon projekt z vejo `production`, namensko bazo `fieldops`, aktualno začetno migracijo in enkratno inicializacijo treh demo uporabnikov, treh sredstev ter treh prijav;
- Render Docker Web Service na <https://fieldops-is.onrender.com> s pooled aplikacijsko povezavo in javnim `GET /health`;
- GitHub secrets `NEON_DIRECT_URL` in `RENDER_DEPLOY_HOOK` ter omogočeno spremenljivko `FIELDOPS_DEPLOY_ENABLED`, preverjene samo po prisotnosti oziroma stanju brez izpisa vrednosti;
- ročno sprožen [CD run](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837) za `main` commit `46dc6fe`, ki je uspešno izvedel `prisma migrate deploy` in Renderju predal zahtevo za ta commit;
- javno prijavo vlog `admin` in `technician`, `/api/auth/me`, tri sredstva, tri administratorske prijave in dve tehniku vidni prijavi;
- zavrnitev zahteve brez JWT z 401 ter tehnikovega pisanja opreme s 403;
- prijavno omejitev z odgovorom 429 in glavo `Retry-After`; spreminjanje ponarejenega `X-Forwarded-For` omejitve ni obšlo, zato brez dokumentirane ingress verige ohranjamo varno skupno vedro in ne povečujemo `AUTH_TRUST_PROXY_HOPS`;
- rotacijo treh močnih demo gesel; shranjena so samo v lokalni, z Windows DPAPI zaščiteni datoteki zunaj repozitorija in niso bila izpisana v dokumentacijo ali dnevnike.

Phase 4 izvaja backend M2, Phase 5 backend CRUD in vidnost za M3–M4, Phase 6 strežniško dodeljevanje za M5, Phase 7 backend zgodovine in prehodov za M3 ter M6–M7, Phase 8 povezano backend in rollback preverjanje, Phase 9 pripravo vsebnika, Phase 10 pa javno podatkovno in aplikacijsko namestitev. Veja `midterm` združuje spletne odjemalske tokove M1–M7 z backendom. Na praznem izoliranem Compose projektu so uspeli migracija, insert-only seed, healthcheck in dejanski Playwright preizkus v Microsoft Edge brez mockov; preverjene so bile obe vlogi, M1–M7 ter pričakovane zavrnitve 401, 403, 404 in 409. ADR 0002 in ADR 0003 na tej veji ostajata predlagana do potrditve obeh članov. Ob vmesnem zagovoru Groq še ni bil konfiguriran. Renderjeve natančne interne ingress verige javni API ne razkriva, zato produkcija ne zaupa odjemalčevemu `X-Forwarded-For` in uporablja varno skupno omejitev.

## Amarjev spletni vmesnik

Veja `feature/amar-figma-ui` izhaja iz `midterm`. Spletni zasloni uporabljajo postavitev in barve iz izvoza Figma Make: prijavo, navigacijo, pregled, opremo, prijave, obrazce in podrobnosti. Preneseni so samo potrebni elementi v obstoječi Next.js aplikaciji; vzorčni podatki in projektne datoteke Figma Make niso del implementacije. Pregled prikazuje dejanske vsote in aktivne prijave, seznami pa preberejo vse strani obstoječega API-ja. Pravila dostopa in strežniški tokovi se niso spremenili.

Lokalno so uspeli TypeScript, ESLint, produkcijski build, 18 odjemalskih testov in 14 Playwright tokov z mock odjemalcem na namiznem in mobilnem zaslonu. Dodatno je v lokalni PostgreSQL 17 testni bazi uspelo vseh 53 testov, vključno z integracijskimi testi. Prenovljeni spletni vmesnik je bil v brskalniku preverjen brez mocka: prijava skrbnika in obeh tehnikov, ustvarjanje opreme in prijave, dodelitev, oba statusna prehoda ter časovnica so delovali prek dejanskega REST API-ja. Preizkus je bil lokalen; novi vmesnik še ni preverjen na javni namestitvi ali objavljen na Renderju.

## Lastništvo in sodelovanje

Luka je nosilec `prisma/`, `src/server/`, strežniških Route Handlerjev, integracijskih testov API, `compose.yaml`, Dockerja in CI/CD. Render, Neon, migracija, demo podatki ter javni backend so konfigurirani in preverjeni. ADR 0003 na `main` ostaja predlog.

Amar je nosilec spletnih komponent, `mobile/`, prihodnjega `src/server/ai/` ter odjemalskih in AI testov. Spletni vmesnik za M1–M7 je bil preverjen z lokalnim API-jem in PostgreSQL ter združen prek PR #29. Mobilni del je opisan na začetku tega dokumenta.

Oba sodelujeva pri arhitekturi, integraciji, skupnih datotekah v `src/app/`, dokumentaciji, pregledovanju kode in zagovoru. Pred spremembo skupne pogodbe ali datoteke drugega nosilca najprej preveriva odprte PR-je in uskladiva prekrivanje.

## 10. teden: strežniška pot S2 (Lukov del)

Na veji `feature/luka-ticket-suggestions-api` v [draft PR #36](https://github.com/is-fri-2026/fieldops-is/pull/36), zdaj usklajeni s commitom `f22d366` odprtega PR #34, je izvedena pot `POST /api/ai/ticket-suggestions` iz [Issue #33](https://github.com/is-fri-2026/fieldops-is/issues/33). Uporablja obstoječi `requireUser`, strežniško preverbo aktivnega tehnika, omejeni JSON parser, strogo validacijo opisa in Amarjev omejevalnik pred LLM klicem. Odgovor vsebuje samo preverjen predlog in `Cache-Control: no-store`; pot ne piše v Ticket, Assignment ali TicketEvent. Beleži samo ID uporabnika, izid, konfigurirani model in števce žetonov.

Omejitev 5 zahtev v drseči minuti na uporabnika je v pomnilniku posamezne instance in se pri ponovnem zagonu ponastavi; odgovor 429 vključuje konservativni `Retry-After: 60`. Konfiguracija Groq ostaja izključno strežniška; manjkajoč ključ ali model in napake ponudnika vrnejo 503. Pogodba API, baza in produkcijske nastavitve niso spremenjene.

Po uskladitvi s `f22d366` so lokalno preverjeni OpenAPI, dokumentacija, TypeScript, ESLint, 37 testov Vitest brez baze (1 živi eval preskočen) ter v začasni združeni kopiji s PR #35 (`c024e48`) še 43 testov Vitest brez baze (1 živi eval preskočen), produkcijski build in 16 Playwright Edge E2E scenarijev z mock odjemalcem; lokalna PostgreSQL storitev ob tem ni tekla, zato PostgreSQL migracijo in integracijske teste preverja GitHub CI v [PR #36](https://github.com/is-fri-2026/fieldops-is/pull/36). PR #34, #35 in #36 ostajajo odprti do skupnega pregleda in določitve vrstnega reda združevanja.

## Sledenje

- [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14): profesorjeve usmeritve.
- [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15): dokumentacija in potrjene arhitekturne odločitve.
- [Issue #16](https://github.com/is-fri-2026/fieldops-is/issues/16): poenostavitev osnovnega sistema.
- [Issue #17](https://github.com/is-fri-2026/fieldops-is/issues/17): časovnica in mejniki.

Formalni [PR #29](https://github.com/is-fri-2026/fieldops-is/pull/29) je bil združen v `main` kot commit `90dbbcc`, na katerega kaže tag `midterm`. Lokalna končna integracija je potrdila 52 testov, produkcijski build, Docker Compose ter dejanski brskalniški tok M1–M7. Ločeni javni HTTP preizkus Phase 10 je potrdil opisane backend poti. Mobilni del iz 9. tedna je v delu; LLM in agent še nista izvedena.
