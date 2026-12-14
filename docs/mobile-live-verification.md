# Android in javni API: preverjanje 14. 12. 2026

Preverjena veja: `feature/amar-mobile-s1` na `main` `90dbbcc`. Cilj zahtev je bil javni `https://fieldops-is.onrender.com`; lokalna baza, mocki in lokalni backend niso bili uporabljeni. Android emulator Pixel 9 je uporabljal Expo Go 54. Na tem računalniku Avast prestreza TLS, zato je razvojna aplikacija uporabljala začasni lokalni posrednik, ki je zahteve brez spreminjanja telesa poslal na javni Render API in preveril strežniški certifikat z javnim Avast CA. Bralni integracijski test je dodatno uspel z neposrednim HTTPS klicem do javnega API-ja in preverjenim lokalnim CA. Posrednik ni del aplikacije, repozitorija ali APK. Zasebna datoteka poverilnic je ostala zunaj repozitorija; gesla in JWT niso zapisani v poročilo ali testne dnevnike.

| Preverjanje | Status | Dejanski izid |
| --- | --- | --- |
| Prijava skrbnika, tehnika 1 in tehnika 2 | PASS | Vsi trije so se prijavili na javni API (HTTP 200) in v Android emulatorju videli svoj profil. |
| JWT in `GET /api/auth/me` | PASS | Vsi trije Bearer žetoni so vrnili isti javni profil kot prijava; brez žetona in z neveljavnim žetonom je API vrnil 401. Po ponovnem zagonu emulatorja se je shranjena seja tehnika obnovila. |
| Razlikovanje vlog in vidnost | PASS | Skrbnik je videl vse prijave, tehnika samo dovoljene. Pred dodelitvijo tehnik 2 ročne prijave ni videl; po dodelitvi jo je videl v Androidu in na javnem API-ju. Mobilni zaslon je prikazal ustrezno ime. |
| Oprema in prijave okvar | PASS | Mobilni API-odjemalec je prebral seznam in podrobnost resnične naprave. Android domači zaslon je prikazal naprave in dovoljene prijave. |
| Ročno ustvarjanje in urejanje prijave | PASS | Tehnik 1 je v emulatorju ustvaril prijavo `ab842002-ce5d-4dc8-91f6-addb82280417`; javni API jo je vrnil kot `OPEN`. Nato je uredil opis in ponovni javni GET je potrdil popravek. |
| Dovoljene operacije | PASS | API je zavrnil skrbnikovo ustvarjanje prijave ter tehnikovo dodelitev in nedovoljeno spremembo statusa s 403. Mobilni odjemalec prikaže dejanja glede na vlogo; strežnik dokončno preverja pravice. |
| Dodeljevanje tehnika | PASS | Skrbnik je v Androidu dodelil tehnika 2 ročni prijavi; zaslon je prikazal dodelitev in odstranil tega tehnika iz možnosti. Javni API je potrdil dodelitev in novo vidnost prijave. Ločen živi test odjemalca je potrdil zavrnitev podvojene dodelitve s 409. |
| `OPEN → IN_PROGRESS → RESOLVED` | PASS | Tehnik 2 je v Androidu izvedel oba prehoda ročne prijave; po zaključku gumba za nadaljevanje ni več. Javni API je potrdil `RESOLVED` in zaporedje `CREATED`, `UPDATED`, `ASSIGNED`, `STATUS_CHANGED`, `STATUS_CHANGED`. Ločen živi test je potrdil zavrnitev ponovljenega prehoda s 409. Obe namenski testni prijavi ostaneta zaključeni v demo bazi. |
| QR UUID in iskanje opreme | PASS | Razčlenitev UUID in `GET /api/assets/{id}` sta uspela z ID-jem dejanske naprave; ročni vnos v Androidu je prikazal Elektromotor. |
| Neveljaven UUID | PASS | Vnos `abc` je v Androidu pokazal jasno napako in ni prikazal naprave. |
| Predogled kamere | PASS | Uporabnik je dovolil kamero in v emulatorju videl predogled navidezne scene. |
| Dejanski zajem QR s kamero | PASS | Uporabnik je v virtualno sceno emulatorja naložil QR z UUID `20000000-0000-4000-8000-000000000001` in ga prebral z mobilno kamero. Aplikacija je izpolnila UUID ter prek javnega API-ja prikazala Elektromotor (M-001, Delavnica A) z možnostjo prijave okvare. |
| Zavrnjeno dovoljenje kamere | PASS | Dovoljenje kamere za Expo Go je bilo v emulatorju odvzeto. Zaslon Skeniraj QR je namesto predogleda pokazal pojasnilo in gumb Vnesi UUID ročno; gumb je odprl obrazec za iskanje naprave. Dovoljenje je bilo nato vrnjeno. |
| Napake 401, 403, 409 in odjava | PASS | Nepravilna prijava je v emulatorju pokazala napako, API je vrnil pričakovane zavrnitve; odjava je odstranila sejo in vrnila prazen prijavni obrazec. Po popravku se prejšnji e-poštni naslov ne ohrani. |
| Prekinjena povezava in negotov pisalni izid | PASS | Lokalni regresijski test preveri, da odjemalec POST zahteve ne pošlje samodejno ponovno. Živi izpad med pisanjem ni bil namerno sprožen. |
| Nedosegljiv API v Androidu | PASS | Začasni lokalni posrednik do javnega Render API-ja je bil med branjem naprave ustavljen. Aplikacija je pokazala »Ni povezave s strežnikom. Preveri internetno povezavo.« brez prikaza naprave. Po obnovitvi posrednika je ročni ponovni pritisk Poišči uspešno prikazal Elektromotor. To preveri nedosegljiv API, ne letalskega načina ali izpada med pisanjem. |
| Hladen zagon Renderja | BLOCKED | Strežnik je bil med preizkusom že aktiven. Hladnega zagona ni bilo mogoče verodostojno sprožiti; odjemalec med čakanjem pokaže nalaganje in po 90 sekundah nadzorovano napako. Časovna omejitev je preverjena z lokalnim testom. |
| Ročni pregled ciljnih zaslonov | PASS | Uporabnik je preveril prijavo obeh vlog, pregled, opremo, ustvarjanje in urejanje prijave, skrbniško dodelitev, oba statusna gumba, ročni UUID, neveljaven UUID in dejanski zajem QR. Neviden meni v Expo Go je občasno prestregel dotike; Android `KEYCODE_MENU` ga je zaprl. |
| Celoten lokalni `npm run validate` | BLOCKED | OpenAPI, dokumenti, TypeScript, ESLint in 24 testov so uspeli, osem PostgreSQL skupin pa se ni moglo zagnati brez lokalnega `DATABASE_URL`. Strežniško integracijo mora preveriti CI s testno bazo. |
| [CI za PR #32](https://github.com/is-fri-2026/fieldops-is/actions/runs/49317994877) | PASS | Dokumentacija, aplikacija in PostgreSQL integracijski preizkusi so na preverjenem commitu uspeli. |

Regresija: `npm run typecheck` PASS; `npm test` PASS (9 lokalnih testov, 2 živa privzeto preskočena); Android export PASS; bralni živi test je dodatno uspel z neposrednim HTTPS; živi preizkus `FIELDOPS_LIVE=1 FIELDOPS_LIVE_WRITES=1` PASS (2 testa, en namenski zapis). Ročni Android preizkus je ustvaril še eno prijavo `ab842002-ce5d-4dc8-91f6-addb82280417` in jo zaključil. Pisalnega testa ne ponavljamo brez razloga, ker zaključenih zapisov API ne briše. Zgodba S1 je funkcionalno preverjena v Android emulatorju proti javnemu API-ju; fizična naprava in dejanski izpad med pisanjem nista bila preizkušena.

## Regresija po Lukovem pregledu PR #32

Ta razdelek velja za popravke po Lukovem pregledu. Zgornja tabela opisuje ročne preizkuse prejšnje različice aplikacije; po teh popravkih jih nismo prikazali kot ponovljene.

| Preverjanje | Status | Dejanski izid |
| --- | --- | --- |
| Pozni odgovor in 401 prejšnje seje | PASS | Generacije zahtev v kodi preprečijo spremembo nove seje; regresijska testa simulirata pozni 401 in stare podatke po preklopu seje. Odjava izprazni sezname, trenutno napravo, prijavo in polja obrazca. |
| Novi UUID in QR | PASS | Novo iskanje pred GET odstrani staro napravo. Rezultat se uporabi samo za aktualno zahtevo in sejo; gumb za prijavo okvare zahteva uspešno najdeni aktualni UUID. Testi preverijo zastareli odgovor in dvojni zajem QR. |
| Časovna omejitev med branjem odgovora | PASS | Test z zadržanim `response.json()` potrdi 90-sekundni timeout tudi po prejetih HTTP glavah; pisanje dobi oznako negotovega izida, branje pa ne. |
| Ponovni poskus po negotovem pisanju | PASS | Pisalni gumbi ostanejo blokirani do uspešnega GET prijave ali osvežitve seznama. Odjemalec zahteve ne pošlje samodejno še enkrat. Ročni izpad sredi pisanja ni bil sprožen. |
| Lokalna regresija in Android export | PASS | `mobile`: TypeScript, 15 lokalnih testov; 2 živa testa sta privzeto preskočena. Android export se je uspešno zgradil. Dokumentacija in OpenAPI sta uspešno preverjena. |
| [CI commita `ee3ca6a`](https://github.com/is-fri-2026/fieldops-is/actions/runs/49390221873) | PASS | Mobilni job je izvedel `npm ci`, preverbo tipov in teste. Skupni job je uspešno izvedel validacijo, PostgreSQL teste, build in Docker smoke test. |
| Menjava računa po neshranjenem osnutku v emulatorju | PASS | Tehnik 1 je v obrazec nove prijave vpisal naslov brez shranjevanja. Po odjavi in prijavi Tehnika 2 se je odprl njegov pregled; osnutek Tehnika 1 ni bil prikazan. Preizkus je uporabnik potrdil v emulatorju. |
| Menjava UUID po prikazu naprave v emulatorju | PASS | Kot Tehnik 2 je uporabnik po prikazu Kompresorja spremenil zadnjo števko UUID iz `2` v `1`, ne da bi pritisnil Poišči. Kartica Kompresor in gumb Prijavi okvaro sta takoj izginila. Po pritisku Poišči se je prikazal Elektromotor (M-001, Delavnica A). |
| Ponovni zajem QR po popravku v emulatorju | PASS | Uporabnik je kot Tehnik 2 ponovno zajel QR za Elektromotor. Aplikacija je enkrat odprla iskanje in prikazala pravilno napravo. Dvojnih dogodkov kamere ni mogoče zanesljivo povzročiti ali izključiti samo z ročnim opazovanjem. |
| Hitri preklop sej in dvojni zajem QR v emulatorju | BLOCKED | Ročno še nista bila ponovljena. Avtomatizirani testi preverijo pozne odzive in dvojni zajem; pred merge je potreben še Lukov ponovni pregled kode in spremembe CI. |
