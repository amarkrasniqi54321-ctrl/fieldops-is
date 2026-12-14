# Android in javni API: preverjanje 14. 12. 2026

Preverjena veja: `feature/amar-mobile-s1` na `main` `90dbbcc`. Cilj zahtev je bil javni `https://fieldops-is.onrender.com`; lokalna baza, mocki in lokalni backend niso bili uporabljeni. Android emulator Pixel 9 je uporabljal Expo Go 54. Na tem računalniku Avast prestreza TLS, zato je razvojna aplikacija uporabljala začasni lokalni posrednik, ki je zahteve brez spreminjanja telesa poslal na javni Render API in preveril strežniški certifikat z javnim Avast CA. Bralni integracijski test je dodatno uspel z neposrednim HTTPS klicem do javnega API-ja in preverjenim lokalnim CA. Posrednik ni del aplikacije, repozitorija ali APK. Zasebna datoteka poverilnic je ostala zunaj repozitorija; gesla in JWT niso zapisani v poročilo ali testne dnevnike.

| Preverjanje | Status | Dejanski izid |
| --- | --- | --- |
| Prijava skrbnika, tehnika 1 in tehnika 2 | PASS | Vsi trije so se prijavili na javni API (HTTP 200) in v Android emulatorju videli svoj profil. |
| JWT in `GET /api/auth/me` | PASS | Vsi trije Bearer žetoni so vrnili isti javni profil kot prijava; brez žetona in z neveljavnim žetonom je API vrnil 401. Po ponovnem zagonu emulatorja se je shranjena seja tehnika obnovila. |
| Razlikovanje vlog in vidnost | PASS | Skrbnik je videl vse tri začetne prijave, vsak tehnik dve dovoljeni; vse tri naprave so bile vidne v obeh vlogah. Mobilni zaslon je prikazal ustrezno ime. |
| Oprema in prijave okvar | PASS | Mobilni API-odjemalec je prebral seznam in podrobnost resnične naprave. Android domači zaslon je prikazal naprave in dovoljene prijave. |
| Ročno ustvarjanje in urejanje prijave | PASS | Tehnik 1 je v emulatorju ustvaril prijavo `ab842002-ce5d-4dc8-91f6-addb82280417`; javni API jo je vrnil kot `OPEN`. Nato je uredil opis in ponovni javni GET je potrdil popravek. |
| Dovoljene operacije | PASS | API je zavrnil skrbnikovo ustvarjanje prijave ter tehnikovo dodelitev in nedovoljeno spremembo statusa s 403. Mobilni odjemalec prikaže dejanja glede na vlogo; strežnik dokončno preverja pravice. |
| Dodeljevanje tehnika | PASS | Skrbnik je prek mobilnega API-odjemalca dodelil tehnika 2 namenski prijavi. Ponovljena dodelitev je vrnila 409; prijava je po dodelitvi postala vidna dodeljenemu tehniku. |
| `OPEN → IN_PROGRESS → RESOLVED` | PASS | Dodeljeni tehnik 2 je izvedel oba prehoda, končno stanje je potrdil ponovni `GET /api/tickets/{id}`. Ponovljen prehod je vrnil 409. Namenska prijava `0afa98f8-e9fa-44f6-ada4-9b06a32252e0` je ostala zaključena v javni demo bazi. |
| QR UUID in iskanje opreme | PASS | Razčlenitev UUID in `GET /api/assets/{id}` sta uspela z ID-jem dejanske naprave; ročni vnos v Androidu je prikazal Elektromotor. |
| Predogled kamere | PASS | Uporabnik je dovolil kamero in v emulatorju videl predogled navidezne scene. |
| Dejanski zajem QR s kamero | BLOCKED | Emulatorjev zajem kode ni bil zanesljivo izveden; potrebno je skenirati natisnjeno kodo ali kodo na drugem zaslonu s fizičnim Android telefonom. |
| Napake 401, 403, 409 in odjava | PASS | Nepravilna prijava je v emulatorju pokazala napako, API je vrnil pričakovane zavrnitve; odjava je odstranila sejo in vrnila prazen prijavni obrazec. Po popravku se prejšnji e-poštni naslov ne ohrani. |
| Prekinjena povezava in negotov pisalni izid | PASS | Lokalni regresijski test preveri, da odjemalec POST zahteve ne pošlje samodejno ponovno. Živi izpad med pisanjem ni bil namerno sprožen. |
| Hladen zagon Renderja | BLOCKED | Strežnik je bil med preizkusom že aktiven. Hladnega zagona ni bilo mogoče verodostojno sprožiti; odjemalec med čakanjem pokaže nalaganje in po 90 sekundah nadzorovano napako. Časovna omejitev je preverjena z lokalnim testom. |
| Ročni pregled vseh skrbniških in tehniških zaslonov | BLOCKED | Prijava, pregled, podrobnost naprave, ustvarjanje in urejanje prijave, ročni UUID ter predogled kamere so preverjeni. Po ponovnem zagonu je neviden meni zatemnil zaslon in prestregel dotike; Android `KEYCODE_MENU` ga je zaprl. Skrbniško dodeljevanje in oba statusna gumba še potrebujeta ročni pregled; API tok in test odjemalca sta uspela. |
| Celoten lokalni `npm run validate` | BLOCKED | OpenAPI, dokumenti, TypeScript, ESLint in 24 testov so uspeli, osem PostgreSQL skupin pa se ni moglo zagnati brez lokalnega `DATABASE_URL`. Strežniško integracijo mora preveriti CI s testno bazo. |
| [CI za PR #32](https://github.com/is-fri-2026/fieldops-is/actions/runs/49314718416) | PASS | Dokumentacija, aplikacija in PostgreSQL integracijski preizkusi so na preverjenem commitu uspeli. |

Regresija: `npm run typecheck` PASS; `npm test` PASS (9 lokalnih testov, 2 živa privzeto preskočena); Android export PASS; bralni živi test je dodatno uspel z neposrednim HTTPS; živi preizkus `FIELDOPS_LIVE=1 FIELDOPS_LIVE_WRITES=1` PASS (2 testa, en namenski zapis). Pisalnega testa ne ponavljamo brez razloga, ker zaključenega zapisa API ne briše. Pred zaključkom M8 sledita fizični QR preizkus in ročni pregled zaslonov na stabilni napravi.
