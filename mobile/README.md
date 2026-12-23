# FieldOps Android

Mobilni odjemalec uporablja Expo SDK 54 in iste REST poti kot spletna aplikacija. Privzeti API je `https://fieldops-is.onrender.com`. Za drugo okolje lahko nastaviš `EXPO_PUBLIC_API_BASE_URL` v prezrti `mobile/.env.local`. V datoteko ne zapisuj gesel ali JWT; pred pripravo APK preveri, da URL kaže na javni API.

```powershell
cd mobile
npm ci
npm run typecheck
npm test
npx expo start --android
```

Za fizični Android telefon zaženi `npx expo start` in odpri QR v Expo Go za SDK 54. Telefon potrebuje internet za Render API, računalnik in telefon pa dostop do razvojnega strežnika Expo. Kamera mora imeti dovoljenje. QR na opremi vsebuje samo UUID naprave, na primer `123e4567-e89b-42d3-a456-426614174000`; isti UUID lahko vpišeš ročno.

Po prijavi aplikacija preveri JWT prek `/api/auth/me`, nato prebere opremo in dovoljene prijave. Žeton je v `expo-secure-store`; ob 401 se izbriše in uporabnik se prijavi znova. Če brisanje ne uspe, prijava ostane blokirana, dokler uporabnik z gumbom ne ponovi odjave. Tehnik lahko ustvari prijavo, uredi svojo odprto prijavo in kot dodeljeni tehnik spremeni status. Skrbnik lahko dodeli tehnika odprti prijavi. Strežnik ostane vir pravic in pravil. Po negotovem izidu pisanja, vključno z odgovorom 5xx, aplikacija ne pošlje zahteve ponovno: pri obstoječi prijavi zahteva nov GET prijave, pri ustvarjanju pa osvežitev seznama, preden dovoli ponovni poskus. Med še odprtim pisanjem osvežitev ni dovoljena. Po osvežitvi uporabnik preveri, ali zapis že obstaja.

Popravki po pregledu PR #32 ščitijo novo sejo pred poznimi odgovori in 401 prejšnje seje. Odjava izprazni tudi opremo, prijave in obrazec. Vsako novo iskanje UUID takoj odstrani prej prikazano napravo; QR skener sprejme en zajem na odprtje. Časovna omejitev zajema tudi branje telesa odgovora. Mobilni CI izvede `npm ci`, preverbo tipov in lokalne teste; živa testa ostaneta privzeto preskočena.

Pred brisanjem JWT aplikacija v SecureStore zapiše oznako nedokončane odjave. Ob ponovnem zagonu najprej preveri to oznako: starega JWT ne uporabi in poskusi dokončati brisanje. Če to ne uspe ali oznake ni mogoče prebrati, ostane na prijavnem zaslonu z gumbom »Ponovi odjavo«.

Preverjeno 14. 12. 2026: TypeScript, 15 lokalnih testov, dva integracijska testa mobilnega API-odjemalca proti javnemu Render API-ju ter prijava vseh treh računov v Android emulatorju. Po ponovnem zagonu emulatorja je bila seja obnovljena prek `/api/auth/me`. Uporabnik je v Androidu ročno ustvaril, uredil, dodelil in zaključil novo prijavo; javni API je potrdil končni status in dogodke. Ročni UUID in dejanski zajem QR s kamero sta odprla pravilno napravo Elektromotor. Po popravkih je uporabnik preveril menjavo računa brez prenosa neshranjenega osnutka, izginotje stare naprave ob spremembi UUID in ponovni zajem QR. Odvzeto dovoljenje kamere je prikazalo ročni vnos; nedosegljiv API je prikazal napako, po obnovitvi povezave pa je ponovni poskus uspel. Zahteve se po 90 sekundah končajo z napako; pisalna zahteva ob tem ostane negotova in se ne ponovi samodejno. Hladen zagon Renderja, fizični telefon in izpad med pisanjem ostajajo nepreverjeni; podrobni statusi so v [poročilu](../docs/mobile-live-verification.md).

Žive teste zaženi samo s svojo zasebno datoteko poverilnic zunaj repozitorija. `FIELDOPS_LIVE=1` vključi bralne preizkuse, `FIELDOPS_LIVE_WRITES=1` pa dodatno ustvari in zaključi novo prijavo v javni demo bazi. Njena sled ostane v bazi, zato pisalnega testa ne zaganjaj po nepotrebnem. Pot datoteke podaj v `FIELDOPS_LIVE_CREDENTIALS_FILE`; če je v tvojem Windows okolju potrebno preverjeno TLS posredovanje, nastavi še `FIELDOPS_LIVE_API_BASE_URL`. Preizkus nikoli ne izpiše gesel ali JWT.
