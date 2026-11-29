# Predlog projekta: FieldOps

**Informacijski sistemi, UL FRI, 2026/27 · predlog odobren v PR #12.** Po [profesorjevih povratnih informacijah](https://github.com/is-fri-2026/fieldops-is/issues/14) najprej izvedemo M1–M7. Dokument opisuje načrtovane funkcije; trenutno je izveden samo tehnični temelj Phase 1 z javnim `/health`, stanje pa vodimo v [pregledu razvoja](development-status.md).

## Problem in ciljni uporabniki

V majhni delavnici ali laboratoriju se okvare pogosto prijavijo ustno, po sporočilih ali v preglednici. Tehnik ob napravi težko ugotovi, ali je okvara že prijavljena; vodja ne vidi zanesljivo, kdo jo obravnava, spremembe pa nimajo povezane zgodovine. FieldOps poveže napravo, prijavo, odgovorne tehnike in časovnico, da vsaka okvara dobi sledljivo obravnavo od OPEN do RESOLVED.

Ciljamo na eno manjšo ekipo z nekaj deset napravami in nekaj tehniki, ne na več podjetij. Preglednica pomaga pri inventarju, vendar sama ne uveljavlja pravic, dovoljenih prehodov ali transakcijske zgodovine; sporočila teh povezav ne ohranijo. Obsežen CMMS bi za ta študentski primer dodal nepotrebne urnike, nabavo in integracije. Opisani scenarij je naša projektna predpostavka; uporabniških intervjujev še nismo izvedli.

## Uporabniki, vloge in pravice

| Dejanje | admin – vodja vzdrževanja | technician – izvajalec |
|---|---|---|
| Prijava, ogled opreme | Da | Da |
| Ustvari/uredi/izbriši opremo | Da; izbris brez prijav | Ne |
| Ustvari prijavo okvare | Ne v MVP; upravlja že ustvarjene | Da, avtor iz JWT |
| Seznam in podrobnosti prijav | Vse neumaknjene | Lastne ustvarjene ali dodeljene |
| Uredi naslov/opis/prioriteto/kategorijo | Odprte prijave | Lastne odprte prijave |
| Umakni prijavo (DELETE) | Samo OPEN brez dodelitev | Ne |
| Dodeli tehnika | Aktivni technician; prijava OPEN/IN_PROGRESS | Ne |
| Spremeni status | Ne; admin ni obvoz tega pravila | Samo dodeljene: OPEN → IN_PROGRESS → RESOLVED |
| Zgodovina | Vse, tudi umaknjene | Samo dovoljene neumaknjene prijave |
| Strukturirani LLM predlog | Ne | Da, vedno ročno preveri |
| Agentovo priporočilo/potrditev | Da | Ne |

En račun ima eno vlogo. Pravila veljajo na API pri vsakem klicu in niso odvisna od skritih gumbov. Tuji Ticket GET se skrije z 404; prepovedan znan zapis vrne 403. Računi so pripravljeni s seed; samoregistracija ni del MVP.

## Uporabniške zgodbe in MoSCoW

Vsaka zgodba ima dejanski issue, prioriteto in mejnik. [Kanonični backlog](backlog.json) vsebuje iste zgodbe in podrobne kriterije kot GitHub. Must označuje osnovne uporabniške poteke M1–M7; Should dodatne funkcionalnosti in podporno infrastrukturo. **S4 izvedemo že v 7. tednu**, Android v 9., LLM v 10. in agenta v 11. tednu. Vse zgodbe ostajajo del končnega obsega.

| ID | Uporabniška zgodba | MoSCoW | Mejnik | Issue |
|---|---|---|---|---|
| M1 | Kot tehnik ali skrbnik se želim varno prijaviti in odpreti svoje delovno okolje, da dostopam samo do dovoljenih podatkov in dejanj. | Must | midterm | [#1](https://github.com/is-fri-2026/fieldops-is/issues/1) |
| M2 | Kot skrbnik želim ustvariti, pregledati, urediti in izbrisati opremo, da tehniki prijavljajo okvare na pravilni napravi. | Must | midterm | [#2](https://github.com/is-fri-2026/fieldops-is/issues/2) |
| M3 | Kot tehnik želim prijaviti okvaro opreme in popraviti njeno odprto prijavo, da ekipa prejme uporaben opis težave. | Must | midterm | [#3](https://github.com/is-fri-2026/fieldops-is/issues/3) |
| M4 | Kot skrbnik želim pregledati vse prijave, kot tehnik pa svoje ustvarjene ali dodeljene prijave, da vem, katere okvare zahtevajo obravnavo. | Must | midterm | [#4](https://github.com/is-fri-2026/fieldops-is/issues/4) |
| M5 | Kot skrbnik želim prijavi dodeliti enega ali več aktivnih tehnikov, da je jasno, kdo je odgovoren za popravilo. | Must | midterm | [#5](https://github.com/is-fri-2026/fieldops-is/issues/5) |
| M6 | Kot dodeljeni tehnik želim označiti začetek in zaključek popravila, da ekipa pozna dejansko stanje okvare. | Must | midterm | [#6](https://github.com/is-fri-2026/fieldops-is/issues/6) |
| M7 | Kot skrbnik ali upravičeni tehnik želim videti časovno zgodovino prijave, da razumem, kdo je kaj spremenil in kdaj. | Must | midterm | [#7](https://github.com/is-fri-2026/fieldops-is/issues/7) |
| S1 | Kot tehnik želim ob napravi skenirati QR-kodo, pregledati opremo, prijaviti okvaro in urediti svojo odprto prijavo, da ne prepisujem oznake naprave. | Should | final | [#8](https://github.com/is-fri-2026/fieldops-is/issues/8) |
| S2 | Kot tehnik želim iz opisa okvare dobiti predlog naslova, prioritete in kategorije, da pripravim bolj jasno prijavo, ki jo pred oddajo sam preverim. | Should | final | [#9](https://github.com/is-fri-2026/fieldops-is/issues/9) |
| S3 | Kot skrbnik želim, da agent preveri prijavo in obremenitve tehnikov ter po moji izrecni potrditvi izvede dodelitev, da manj časa porabim za razporejanje. | Should | final | [#10](https://github.com/is-fri-2026/fieldops-is/issues/10) |
| S4 | Kot član ekipe želim iz main samodejno namestiti preverjeno različico na javni HTTPS naslov z upravljano bazo, da jo lahko uporabniki in ocenjevalec zanesljivo preizkusijo. | Should | cloud, 7. teden | [#11](https://github.com/is-fri-2026/fieldops-is/issues/11) |

**Could:** dodatna polirava prikaza filtrov/časovnice, samo če ostane čas; ne nova entiteta ali funkcionalni podsistem. **Won't:** IoT, napovedovanje okvar, chat, plačila, GPS, push, fotografije, zahtevni urniki, rezervni deli, nabava, integracije, več organizacij, samoregistracija, ponastavitev gesla, prerazporejanje in ponovno odpiranje RESOLVED. Ne dodajamo šestega domenskega objekta.

## Pogoji za sprejem vseh Must zgodb

Pogoji so načrt testov, ne rezultati. Napake uporabljajo `application/problem+json` po RFC 9457: neveljaven JSON 400, kršitev sheme 422.

### M1 – Varna prijava in dostop glede na vlogo

- **Given** aktiven uporabnik in pravilno geslo, **When** se prijavi, **Then** API vrne kratkoživi JWT in uporabnikov javni DTO brez passwordHash; splet odpre ustrezno delovno okolje.
- **Given** napačno geslo ali neaktiven račun, **When** uporabnik zahteva prijavo, **Then** prejme enoten 401 brez razkritja obstoja računa; ponavljajoči poskusi so omejeni s 429.
- **Given** manjka veljaven žeton oziroma tehnik kliče skrbniško operacijo, **When** API preveri zahtevo, **Then** vrne 401 oziroma 403 in podatkov ne spremeni.
- **Given** veljavna seja, **When** uporabnik izbere odjavo, **Then** odjemalec odstrani žeton; JWT sicer poteče po 30 minutah in nima refresh toka v MVP.

### M2 – Upravljanje evidence opreme s celotnim CRUD

- **Given** skrbnik in veljavni podatki z novo inventoryCode, **When** ustvari opremo, **Then** prejme 201 z Location; oprema je vidna na seznamu in na podrobnostih tudi tehniku.
- **Given** obstoječa oprema, **When** skrbnik popravi ime ali lokacijo, **Then** prejme 200 s posodobljenim DTO; seznam podpira page in pageSize do 100.
- **Given** oprema brez povezanih prijav, **When** jo skrbnik izbriše, **Then** prejme 204 in ponovni GET vrne 404.
- **Given** podvojena inventoryCode ali oprema s prijavami, **When** skrbnik zahteva vnos oziroma izbris, **Then** prejme 409; neveljaven vhod vrne 422, tehnikov poskus pisanja 403.

### M3 – Prijava, popravek in umik okvare s CRUD prijav

- **Given** prijavljen tehnik in obstoječa oprema, **When** pošlje naslov in opis, **Then** nastane Ticket v OPEN, reporterId iz žetona, priority MEDIUM in category OTHER, če nista podana; odgovor je 201 z Location in nastane CREATED dogodek.
- **Given** odprta prijava, **When** avtor ali skrbnik popravi naslov, opis, priority ali category, **Then** prejme 200 in nastane UPDATED dogodek; assetId, reporterId in status se tako ne spreminjajo.
- **Given** odprta prijava brez dodelitev, **When** skrbnik izvede DELETE, **Then** se prijava logično umakne (204), nastane DELETED dogodek, redni GET vrne 404, skrbnik pa še lahko bere zgodovino.
- **Given** neobstoječa oprema, prazen opis, tuja prijava ali poskus brisanja dodeljene oziroma začete prijave, **When** uporabnik zahteva spremembo, **Then** prejme 404, 422, 403 oziroma 409; ni delnega zapisa.

### M4 – Pregled in filtriranje dovoljenih prijav

- **Given** skrbnik oziroma tehnik, **When** odpre seznam, **Then** vidi vse neumaknjene prijave oziroma samo tiste, katerih avtor ali dodeljeni tehnik je.
- **Given** več prijav, **When** uporabi status, assetId, page in pageSize, **Then** API vrne ustrezen filtriran seznam, total in stabilen vrstni red createdAt DESC, id ASC.
- **Given** prijava zunaj tehnikovega dostopa ali umaknjena prijava, **When** zahteva podrobnosti, **Then** API vrne 404; neveljaven pageSize ali status vrne 422, manjkajoča prijava 401.
- **Given** prazni rezultati oziroma napaka API, **When** splet prikaže seznam, **Then** jasno loči prazno stanje, nalaganje in napako.

### M5 – Dodelitev enega ali več tehnikov prijavi

- **Given** prijava OPEN ali IN_PROGRESS in aktiven tehnik, **When** skrbnik potrdi dodelitev, **Then** nastane Assignment s technicianId, assignedById in assignedAt ter ASSIGNED dogodek v isti transakciji; odgovor je 201.
- **Given** že dodeljen tehnik, **When** skrbnik ponovi isti par ticketId in technicianId, **Then** prejme 409; različni tehniki so dovoljeni na isti prijavi.
- **Given** tehnik kot klicatelj, neaktiven uporabnik, račun admin ali RESOLVED prijava, **When** se zahteva dodelitev, **Then** API vrne 403 oziroma 409 in ne ustvari dodelitve.
- **Given** dve sočasni zahtevi za isti par, **When** obe dosežeta bazo, **Then** UNIQUE(ticketId, technicianId) prepreči dvojni zapis.

### M6 – Nadzorovani prehodi statusa dodeljene prijave

- **Given** aktivni dodeljeni tehnik in OPEN prijava, **When** pošlje IN_PROGRESS, **Then** prejme 200 in nastane STATUS_CHANGED dogodek.
- **Given** isti tehnik in IN_PROGRESS prijava, **When** pošlje RESOLVED, **Then** se zapišeta resolvedAt in dogodek v isti transakciji.
- **Given** nedodeljen tehnik ali admin, **When** zahteva prehod, **Then** prejme 403; preskok OPEN v RESOLVED, ponovni isti status in povratek iz RESOLVED vrnejo 409.
- **Given** dve sočasni zahtevi za isti prehod, **When** storitev v transakciji preveri in spremeni trenutno stanje, **Then** uspe največ ena, druga prejme 409; nastane samo en dogodek.

### M7 – Nespremenljiva zgodovina obravnave prijave

- **Given** ustvarjanje, urejanje, dodelitev ali prehod statusa, **When** transakcija uspe, **Then** nastane natanko en ustrezen TicketEvent s časom, actorId in dovoljenimi starimi/novimi vrednostmi.
- **Given** dovoljen dostop do prijave, **When** uporabnik odpre zgodovino, **Then** dobi ostranjene dogodke po createdAt ASC, id ASC; skrbnik lahko bere tudi dogodke logično umaknjene prijave.
- **Given** zavrnjena sprememba ali napaka zapisa dogodka, **When** se transakcija konča, **Then** ni niti spremembe podatkov niti uspešnega dogodka.
- **Given** uporabnik brez dostopa, **When** bere zgodovino, **Then** prejme 404; API ne ponuja spreminjanja ali brisanja dogodkov in ne vrača gesel ali žetonov.

## Mobilni primer uporabe

Tehnik stoji ob centrifugi/laboratorijski napravi. Na telefonu se prijavi, skenira QR z Asset UUID, dobi podrobnosti naprave in odda opis okvare. Telefon je smiseln zaradi kamere in neposredne uporabe ob napravi. V isti aplikaciji vidi seznam svojih/dodeljenih prijav, podrobnosti ter popravi lastno OPEN prijavo oziroma kot dodeljeni tehnik posodobi status. S tem mobilni del prek **nameščenega API izpiše, ustvari in ureja Ticket**, ne ostane pri skeniranju.

JWT je v SecureStore. Nalaganje, napačen QR, nedovoljena kamera, potek seje in offline imajo jasna stanja; ročni UUID je fallback. Offline ne ustvarjamo skrite čakalne vrste ali prikazujemo lažnega uspeha. QR vsebuje samo UUID, ne poljubnega URL-ja, gesla ali osebnih podatkov.

### S1 – pogoji za sprejem na Androidu

V 9. tednu na telefonu z Androidom preverimo naslednje scenarije prek nameščenega API; pri končnem zagovoru ponovimo preverjanje integracije:

- **Izbira naprave.** Ko tehnik skenira UUID znane naprave, telefon pokaže njeno inventarno oznako in ime, da ju lahko primerja z nalepko. Če zavrne dostop do kamere, lahko isto napravo izbere z ročnim vnosom UUID. QR s spletnim naslovom se zavrne brez odpiranja povezave; pri neznanem UUID (404) oddaja za to napravo ni na voljo.
- **Oddaja in seznam.** Ko tehnik na izbrani napravi odda veljaven naslov in opis, se potrditev prikaže šele po odgovoru 201. Po ponovnem odprtju seznama vidi ustvarjeno prijavo v stanju OPEN in v podrobnostih isto napravo ter opis. Dodeljena prijava drugega avtorja je prav tako vidna, tuja nedodeljena prijava pa je izključena.
- **Urejanje.** Ko avtor popravi opis lastne OPEN prijave, po odgovoru 200 in osvežitvi vidi novi opis. Če prijava ni več odprta, API vrne 409 in telefon ponudi osvežitev. Pri sočasnem urejanju dovoljenih metapodatkov v osnovi velja zadnji veljaven zapis; optimističnega zaklepanja še ne zahtevamo.
- **Izguba povezave ali seje.** Če je telefon brez povezave pred oddajo, obrazec ohrani vnos in pokaže napako. Po vrnitvi povezave se zahteva pošlje šele ob ponovnem dotiku gumba za oddajo. Če API vrne 401 zaradi poteklega JWT, aplikacija odstrani žeton iz SecureStore in zahteva ponovno prijavo.

## Ločeni funkciji LLM in agenta

**S2 – en klic modela:** opis → `{ title, priority, category }`, priority LOW/MEDIUM/HIGH, category MECHANICAL/ELECTRICAL/SOFTWARE/OTHER. Rezultat se preveri z Zod, uporabnik ga pregleda. Ni orodij ali samodejnega Ticket zapisa; napačen JSON/timeout vrne 503, ročni vnos deluje.

**S3 – več korakov in potrditev:** agent prek getTicket in listTechnicians prebere prijavo ter obremenitve. Strežnik preveri priporočilo najmanj obremenjenega aktivnega, še nedodeljenega tehnika. Vmesnik pokaže točen par in razlog; šele uporabnikov klik pošlje `{ticketId, technicianId, confirmed: true}` ločenemu potrditvenemu handlerju. Ta ponovno preveri pravice in trenutno stanje ter prek istega API ustvari dodelitev in dogodek. Model nima pisalnega orodja. Največ 6 orodnih/4 modelskih klicev in 30 s za priporočilo. Podrobnosti in načrt testov so v [specifikaciji agenta](agent.md).

## Načrt in razdelitev dela

| Teden | Rezultat | Nosilci |
|---|---|---|
| 5. | Podatkovni model, PostgreSQL, Prisma, migracije/seed in avtentikacija; zasnova spletnega vmesnika. | Luka: podatki in varnost; Amar: zasnova spleta. |
| 6. | CRUD, REST API in spletne funkcionalnosti M1–M7; začetni testi. | Luka: API in poslovna logika; Amar: splet. |
| 7. | Docker, javna namestitev z upravljano bazo in CI/CD; S4, [mejnik cloud](https://github.com/is-fri-2026/fieldops-is/milestone/3). | Luka; oba preveriva integracijo. |
| 8. | [Vmesni zagovor](https://github.com/is-fri-2026/fieldops-is/milestone/1): M1–M7, pravice, zgodovina in najmanj trije integracijski sklopi API. | Oba. |
| 9. | Android aplikacija, QR, seznam, ustvarjanje in urejanje prek nameščenega API; S1. | Amar. |
| 10. | Strukturirani predlog LLM, preverjanje izhoda in ročni nadomestni tok; S2. | Amar. |
| 11. | AI agent, uporabniška potrditev, dodatna osnovna varovala in integracijski testi; S3. Napredna zaščita le po delujočem jedru in ločeni odločitvi. | Amar: AI in odjemalci; Luka: integracija API. |
| 12. | [Končno testiranje in zagovor](https://github.com/is-fri-2026/fieldops-is/milestone/2): celoten potek, namestitev, dokumentacija in najmanj štirje vsebinski ADR. | Oba. |

| Član | Glavne odgovornosti |
|---|---|
| Luka Sveti ([@luka1222424](https://github.com/luka1222424)) | Podatkovni model, PostgreSQL, Prisma in migracije; backend in REST API; avtentikacija in avtorizacija; poslovna logika; integracijski testi API; Docker, oblak in CI/CD. |
| Amar Krasniqi ([@amarkrasniqi54321-ctrl](https://github.com/amarkrasniqi54321-ctrl)) | Spletni frontend; Android in QR-kode; integracija LLM; implementacija AI agenta; uporabniška potrditev dejanj agenta; odjemalski testi in testi AI. |

Cilj delitve je 50 : 50 po vloženem delu, ne po številu datotek ali zgodb. Oba sodelujeva pri arhitekturi, integraciji, dokumentaciji, pregledovanju kode in zagovoru. Ob tedenskem pregledu primerjava obremenitev in po potrebi prerazporediva naloge.

Napredek spremljava po pogojih za sprejem in vloženih urah; nerazrešene funkcije ostanejo odprte. Razdelitev podrobnih nalog ne pomeni, da katerikoli del razume le en član.

### Postopna uvedba zaščite

Osnovni MVP ne zahteva optimističnega zaklepanja z `version`, podpisanih potrditvenih žetonov, `nonce` ali napredne idempotence. Ohranimo JWT, preverjanje pravic, podatkovne omejitve, transakcije in zgodovino. Urejanje metapodatkov uporablja zadnji veljaven zapis; dodelitve varuje UNIQUE, prehode pa preverjanje trenutnega stanja v transakciji. Napredno zaščito ocenimo po M1–M7 in jo uvedemo le z usklajenim ADR, pogodbo ter testi.

## Tveganja in ukrepi

| Tveganje | Ukrep in preverba |
|---|---|
| Neznanje sklada ali premalo časa | Najprej M1–M3 vertikalni rez, tedenski pregled ur, brez novega obsega; ob težavah prej obvestilo asistentu |
| Nezdružljive knjižnice | Zaklenjene odvisnosti, preverjanje major različic pred uvedbo, najprej lokalni build in CI |
| Uhajanje podatkov/pravic | API matrika, filtriranje pred pagination, testi tuje prijave/role, brez mass assignment |
| Sočasne spremembe in zgodovina | Transakcije, UNIQUE, preverjanje trenutnega stanja in rollback; pri metapodatkih zadnji veljaven zapis, napredno zaklepanje pozneje. |
| LLM si izmišlja/prekorači kvoto | Zaprti enum, Zod, ročni pregled, časovna/porabna omejitev, mock v CI in ročni fallback |
| Agent piše brez potrditve | Model ima samo bralni orodji; ločeni handler po kliku preveri JWT, pravice in trenutno stanje; testi zavrnitve, podvojenih parov in injection. |
| Mobilna kamera ali omrežje | Fizični Android test že pri 9. tednu; ročni UUID; jasen offline brez samodejnih dvojnih oddaj |
| Stroški in brezplačne kvote | Cilj 0 EUR; potrjeni Render Free, Neon Free in Groq Free, [preverjene kvote](free-tier-feasibility.md), omejitve porabe in brez samodejnih plačljivih nadgradenj. |

## Viri

Uporabljeni so [uradna delavnica](https://is-professor.github.io/is-labs/sl/weeks/03-proposal/), [zahteve](https://is-professor.github.io/is-labs/sl/project/requirements/), [rubrika](https://is-professor.github.io/is-labs/sl/project/rubrics/proposal/), [API navodila](https://is-professor.github.io/is-labs/sl/weeks/04-api-design/) in [izvorna predloga](https://github.com/is-fri-2026/is-project-template). Matrika preverbe je v [poročilu](proposal-verification.md); uporaba Codexa v [dnevniku](ai-usage-log.md).
