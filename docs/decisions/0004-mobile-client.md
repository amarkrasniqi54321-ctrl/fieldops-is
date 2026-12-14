# 0004. Mobilni odjemalec

- **Status:** proposed
- **Odločevalca:** Luka Sveti in Amar Krasniqi
- **Potrditvi:** Amar Krasniqi je odločitev potrdil 14. 12. 2026; Lukova potrditev še čaka.

## Odločitev

Android odjemalca izvedemo z Expo SDK 54 in React Native. Uporablja obstoječi REST API na Renderju in ne dostopa neposredno do PostgreSQL. Kratkoživi JWT shranimo v Expo SecureStore, ob zagonu ga preverimo z `/api/auth/me`, ob 401 pa ga izbrišemo. QR vsebuje samo UUID opreme; po branju izvedemo `GET /api/assets/{assetId}`. Ročni vnos UUID je alternativa kameri. Mobilni odjemalec ne izvaja samodejnih ponovitev zahtev za pisanje.

## Razlogi in posledice

Isti API in pravila pravic veljajo za splet in Android. Expo omogoča uporabo kamere in sistemskega varnega pomnilnika brez ločenega Android projekta. Aplikacija potrebuje omrežje; za zdaj ne shranjuje poslovnih podatkov za delo brez povezave. Pri prekinitvi med pisanjem rezultat ni zanesljivo znan, zato uporabnik pred novim poskusom osveži seznam. Zgodba S1 je preverjena v Android emulatorju proti javnemu API-ju; fizična naprava še ni bila preizkušena.
