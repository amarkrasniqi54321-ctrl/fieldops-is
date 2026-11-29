# FieldOps – vmesni zagovor (8. teden)

## Obseg in dokazila

Obseg: podatkovni model, migracije, demo podatki, REST API, splet M1–M7, strežniška varnost, testi, CI in lokalni Docker. Android, QR, LLM in agent niso pogoj vmesnega zagovora. Vmesni zagovor je pass/fail za vsakega člana; oba morava izpolniti individualni del.

Spodnja matrika povzema preverjanje končne lokalne integracije na veji `midterm`. Formalni PR in njegov CI sta navedena po objavi veje; posamezni predhodni PR-ji sami niso dokaz končne integracije.

| Kriterij | Dokaz za STRONG | Dejanski rezultat |
| --- | --- | --- |
| Data & migrations | Ustvarjanje sheme iz prazne baze z migracijami, demo seed, FK, UNIQUE, CHECK; skladnost z [modelom](data-model.md). | **STRONG:** sveža izolirana PostgreSQL 17 volumna sta se inicializirala, `prisma migrate deploy` je uspel, seed pa je preveril tri uporabnike, tri naprave in tri prijave. Omejitve FK, UNIQUE in CHECK pokrivajo integracijski testi. |
| REST API | Asset in Ticket CRUD, 201 + Location, 200, 204, napake 401/403/404/409/422; validacija, Problem Details, paginacija; [OpenAPI](api/openapi.yaml). | **STRONG:** 52 testov in resnični M1–M7 tok preverijo CRUD, filtre, paginacijo, Problem Details in pričakovane odgovore 401/403/404/409; OpenAPI validator je uspešen. |
| Web app | Obe vlogi, vseh sedem zgodb M1–M7, nalaganje, prazno stanje, razumljive napake. | **STRONG:** pripravljeni Playwright smoke je v Microsoft Edge brez mock routov uspešno izvedel prijavo obeh vlog in M1–M7 proti lokalnemu API-ju ter PostgreSQL. Odjemalski testi dodatno preverjajo nalaganje, prazna stanja in napake. |
| Security | Prijava in vloge/lastništvo na strežniku; neposredni API preizkusi 401 in 403; tuja prijava vrne 404; brez skrivnosti v git. | **STRONG:** lokalni tok je preveril obe vlogi, 401, 403, skrivanje tuje prijave z 404 in zavrnitev podvojene dodelitve z 409. Naključna gesla ter JWT niso bili izpisani ali dodani v git. |
| Tests & CI | Enotski in najmanj 3 integracijski testi, tudi avtorizacija; CI na PR in main zelen. | **STRONG:** `npm run validate` je lokalno in v formalnem PR uspešno izvedel 52 testov v 14 datotekah, vključno z integracijskimi in avtorizacijskimi testi. [CI run 46317574252](https://github.com/is-fri-2026/fieldops-is/actions/runs/46317574252) je zelen. |
| Docker | Svež clone; `docker compose up --build` zažene backend in PostgreSQL. | **STRONG:** svež izolirani projekt je zgradil aplikacijski in migracijski image, inicializiral obe bazi, zaključil migracijski vsebnik z exit code 0 ter zagnal zdrav app z odgovorom 200 na `/health`. |

Predhodni dokazili: [backend CI](https://github.com/is-fri-2026/fieldops-is/actions/runs/46305375103), [integracijski CI](https://github.com/is-fri-2026/fieldops-is/actions/runs/46306111054), [oblačni CD](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837). Oblak ni nadomestilo lokalnega zagona.

## Lokalni zagon iz svežega klona

Predpogoj je Docker Engine z Docker Compose v2. Node.js 22 in npm sta potrebna na gostitelju samo za lokalne razvojne ukaze in brskalniški preizkus; za zagon vsebnikov in seed ju ne potrebujemo. Vse povezave Compose so fiksno usmerjene v lokalni `postgres-dev`. Objavljena vrata poslušajo samo na loopback naslovu. Običajni razvojni bazi sta še vedno na 5432 in 5433; splet privzeto na 3000.

```bash
docker compose up --build
```

Compose najprej počaka na zdravo razvojno bazo, v ločenem enkratnem vsebniku izvede `prisma migrate deploy` in šele po uspehu zažene produkcijski aplikacijski image. Testna baza je ločena in se ne uporablja za splet. Aplikacija pri vsakem zagonu lokalnega vsebnika ustvari naključni JWT ključ v pomnilniku; ponovni zagon zato prekliče lokalne seje. Render še vedno uporablja originalni Dockerfile in lastne skrivnosti. Nobene oblačne povezave ne posredujemo Compose storitvam.

V drugem terminalu preverimo `docker compose ps -a` in `http://127.0.0.1:3000/health`. Storitev `migrate` mora biti končana z exit code 0; `app` mora biti healthy in vrniti HTTP 200 z `status: ok`. Prazna baza po migraciji ne vsebuje demo računov, zato pred demonstracijo izrecno izvedemo seed. Seed ni samodejen v rednem zagonu in ne prepisuje obstoječih računov ali gesel.

### Demo podatki in resnični brskalniški preizkus (PowerShell)

Za preverjanje iz prazne baze uporabimo ločen Compose project in ločena vrata, da ne posežemo v razvojne volumne ali oblak. Naslednji ukazi so namenjeni svežemu, unikatnemu projektu, izvedeni iz korena integriranega repozitorija. Pred zagonom preverimo, da izbrana vrata niso zasedena. Če smo projekt že uporabljali, izberemo novo ime. Ne brišemo običajnih razvojnih volumnov.

```powershell
$project = "fieldops-midterm-" + ([guid]::NewGuid().ToString('N').Substring(0,8))
$env:FIELDOPS_WEB_PORT = '3100'
$env:FIELDOPS_DEV_DB_PORT = '15432'
$env:FIELDOPS_TEST_DB_PORT = '15433'
docker compose -p $project up -d --build
if ($LASTEXITCODE -ne 0) { throw 'Compose start failed' }
docker compose -p $project ps -a
```

Počakamo na uspešen healthcheck in preverimo, da se je migracija končala brez napake. Prijavna gesla ustvarimo lokalno in jih ne izpisujemo. Potrebujemo tri različne vrednosti, dolge 12–128 znakov. Za demonstracijo lahko namesto generiranja varno uporabimo že izbrana lokalna gesla; ne uporabimo Neon gesel ali produkcijskih demo poverilnic.

```powershell
$env:SEED_ADMIN_PASSWORD = [guid]::NewGuid().ToString('N')
$env:SEED_TECH1_PASSWORD = [guid]::NewGuid().ToString('N')
$env:SEED_TECH2_PASSWORD = [guid]::NewGuid().ToString('N')
docker compose -p $project run --rm --no-deps `
  -e SEED_ADMIN_PASSWORD -e SEED_TECH1_PASSWORD -e SEED_TECH2_PASSWORD `
  migrate node --experimental-strip-types scripts/seed-compose.mjs
if ($LASTEXITCODE -ne 0) { throw 'Local seed failed' }
Invoke-RestMethod "http://127.0.0.1:$env:FIELDOPS_WEB_PORT/health"
```

Seed uporablja obstoječo poslovno funkcijo `seedDatabase`, preveri obe povezavi in zavrne vse razen točno določene Compose baze. Tri lokalne identitete: `admin@fieldops.test`, `tehnik1@fieldops.test`, `tehnik2@fieldops.test`. Če baza že vsebuje demo zapise, ponovitev seeda ne rotira njihovih gesel.

Po združitvi Amarjevega UI (oziroma v integracijskem worktreeju) uporabimo obstoječo Playwright odvisnost in že nameščeni brskalnik. Če Chromium še ni nameščen, uporabimo `npx --no-install playwright install chromium` ali nastavitev `PLAYWRIGHT_CHANNEL=msedge` za nameščen Edge. Izvedemo resnični brskalniški tok z istim lokalnim okoljem in gesli:

```powershell
npm ci --no-fund
$env:FIELDOPS_MIDTERM_SMOKE = 'isolated-local'
node scripts/check-midterm-web.mjs
if ($LASTEXITCODE -ne 0) { throw 'Real web smoke failed' }
```

Skripta ne uporablja mock routov, odpira tri ločene brskalniške kontekste, preveri resnične HTTP odgovore in trajno zgodovino. Login limiter dopušča pet poskusov na minuto; smoke opravi tri prijave. Ob ponovitvi po neuspehu počakamo na konec okna ali ponovno zaženemo izključno izoliran lokalni app. Smoke namerno ustvarja demonstracijske zapise; ne teče proti običajni razvojni ali produkcijski bazi. Skripta ne izpisuje JWT, gesel, response bodyjev ali sledi prijave.

Če lokalni Avast prestreza TLS pri npm namestitvi, uporabimo že podprti BuildKit secret `npm_ca` za oba build targeta. Po potrebi pripravimo lokalno, necommitano Compose override datoteko z build secretom; preverjanja TLS nikoli ne izklopimo. Obstoječi Dockerfile se ne spreminja.

Preverimo še `npm run validate` z URL-jema **izolirane testne baze** in izvedeno migracijo. Za testni proces uporabimo začasno okolje, ne obstoječe produkcijske ali razvojne konfiguracije; `DATABASE_URL` in `DIRECT_URL` morata biti enaka lokalni `fieldops_test` povezavi. Ob koncu odstranimo samo izolirani projekt in njegove volumne:

```powershell
docker compose -p $project down -v
Remove-Item Env:SEED_ADMIN_PASSWORD,Env:SEED_TECH1_PASSWORD,Env:SEED_TECH2_PASSWORD,Env:FIELDOPS_MIDTERM_SMOKE,Env:FIELDOPS_WEB_PORT,Env:FIELDOPS_DEV_DB_PORT,Env:FIELDOPS_TEST_DB_PORT -ErrorAction SilentlyContinue
```

Ukaz `down -v` je dovoljen samo, ko je potrjeno, da `$project` označuje svež izoliran projekt, ne obstoječega projekta z uporabnimi podatki. Za zagovor predhodno pripravimo lokalno seedano okolje, ne brišemo ga med predstavitvijo.

## Petminutna demonstracija

Oba študenta naj sodelujeta. Pred začetkom naj bo lokalni app healthy, demo baza pripravljena, odprta dva ločena brskalniška konteksta in terminal za varnostni preizkus. Ne izgubljava časa z gradnjo imagea med petminutno demonstracijo; pokaževa ukaz, status vsebnikov in dokaz svežega zagona.

| Čas | Kdo | Kaj pokaževa |
| --- | --- | --- |
| 0:00–0:35 | Luka | Problem, petentitetni model, migracija, Compose status app + DB ter `/health`. |
| 0:35–1:20 | Amar | Prijava skrbnika, ogled/ustvarjanje/urejanje/brisanje začasne naprave brez prijav. |
| 1:20–2:05 | Amar | Tehnik prijavi okvaro obstoječe naprave, popravi naslov, pokaže svoj seznam. |
| 2:05–3:00 | Oba | Skrbnik vidi prijave, filtrira po statusu in dodeli tehnika. Tehnik vidi dodeljeno prijavo, začne in zaključi popravilo. |
| 3:00–3:45 | Amar | Časovnica ustvarjanja, spremembe, dodelitve in dveh statusnih prehodov; odjava. |
| 3:45–4:30 | Luka | Neposredni klic API brez JWT → 401, tehnikov PATCH opreme → 403, tuja nedodeljena prijava GET → 404. Prikaževa statuse brez JWT ali gesel. |
| 4:30–5:00 | Luka | OpenAPI, paginacija, test avtorizacije, integracijski tok/rollback in zeleni CI na aktualnem commitu. |

Za CRUD prijav pokaževa še umik druge OPEN nedodeljene prijave, če čas dopušča; sicer je dejanje prikazano v opravljenem lokalnem brskalniškem smoke testu. Ne poskušava izbrisati prijave z dodelitvijo ali statusom RESOLVED.

## Končna oddaja in individualni del

Pred zagovorom: odprt PR `midterm` → `main`, dodeljen uporabniku `is-professor`, s končno integracijo, dokazili in zelenim CI. Po uspešnem zagovoru ga združiva in označiva potrjeni merge commit s tagom `midterm`. Pred uspešnim zagovorom ne ustvarjamo taga in ne združujemo formalnega PR-ja.

Vsak študent mora znati razložiti tudi datoteko iz področja drugega člana. Priprava: podatkovni model in kardinalnosti, FK/UNIQUE/CHECK, migracija proti seed, REST/HTTP metode/statusi, OpenAPI in DTO, avtentikacija proti avtorizaciji, JWT proti cookie seji, Argon2id, transakcije/rollback/sočasnost, enotski proti integracijskemu testu, Docker image proti containerju/volumnu, CI proti CD ter odjemalsko stanje in napake. Za vsako temo pripraviva primer iz lastne kode in eno smiselno alternativo.

## Rezultati končne integracije

Končna lokalna integracija je bila izvedena 29. novembra 2026 na veji `midterm`. Na svežih izoliranih volumnih so uspeli Docker build, inicializacija PostgreSQL, migracija, seed in `/health`; `npm run validate` je izvedel 52 uspešnih testov v 14 datotekah, produkcijski build ter `git diff --check` pa sta uspela. Playwright je v Microsoft Edge brez mockov uspešno preveril obe vlogi in M1–M7, vključno s CRUD, umikom z ohranjeno zgodovino, dodelitvijo, zaporednima statusnima prehodoma in petimi kronološkimi dogodki. Formalni [PR #29](https://github.com/is-fri-2026/fieldops-is/pull/29) je dodeljen uporabniku `is-professor`, njegov [CI run 46317574252](https://github.com/is-fri-2026/fieldops-is/actions/runs/46317574252) pa je uspešen. Pred zagovorom PR ostane odprt in taga `midterm` ne ustvarimo. Lokalna gesla, JWT in začasni TLS override niso del repozitorija.
