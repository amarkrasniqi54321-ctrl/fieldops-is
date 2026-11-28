# 0001. Enoten TypeScript sklad za FieldOps

- **Status:** proposed
- **Datum:** 2026-11-28
- **Odločevalca:** Luka Sveti (@luka1222424) in Amar Krasniqi (@amarkrasniqi54321-ctrl)

## Kontekst

Razvijamo splet in REST API za dve vlogi, relacijsko podatkovno bazo, Android aplikacijo ter pomoč LLM in agenta. Želimo malo infrastrukturnih delov, skupne tipe in validacijo ter strošek 0 EUR znotraj brezplačnih kvot.

## Predlog odločitve

Uporabimo Next.js 16, React 19 in TypeScript 5 na Node.js 22 LTS; PostgreSQL 17 s Prisma 6 in Zod 4. Splet in API sta en proces v vsebniku, poslovne storitve so ločene od HTTP in uporabniškega vmesnika. Android zgradimo z Expo SDK 54 in združljivim React Native. Pogodbo REST opišemo z OpenAPI 3.1. GitHub Actions preverja spremembe; ob uvedbi zaklenemo združljive različice.

Obstoječi predlog ponudnikov je **Railway + upravljani PostgreSQL + Gemini API**. Preverjena možnost za brezplačno demonstracijo je **Render Free + Neon Free + Groq Free**; podrobne kvote, omejitve in način migracij so v [preverbi izvedljivosti](../free-tier-feasibility.md). Ponudnikov še ne zamenjamo: oba člana morava potrditi izbiro. Po njuni potrditvi uskladimo ponudnike v vseh dokumentih in spremenimo status tega ADR v `accepted`.

LLM ostane za strežniškim adapterjem. Enkratni strukturirani predlog in agentova orodna zanka sta ločena. Agent v osnovi piše po izrecni uporabniški potrditvi; ne zahteva dodatnega kriptografskega protokola.

## Dve alternativi

| Alternativa | Prednosti | Razlog, da ji ne dajemo prednosti |
|---|---|---|
| ASP.NET Core 10, EF Core, PostgreSQL, React in .NET MAUI | Močni tipi, zrela avtentikacija, transakcije in migracije. | C# in TypeScript ter dodatna mobilna orodna veriga povečajo usklajevanje modelov in gradnje. |
| Django 5.2 LTS, Django REST Framework, PostgreSQL, React in Expo | Zrela administracija, pravice in dobra podpora Python za AI. | Dva jezika in ločena validacija zahtevata več usklajevanja; administracija ne nadomesti uporabniških potekov. |

TypeScript predlog izberemo zaradi skupnega jezika in enotne dostave spleta/API, ne zato, ker bi druge možnosti tehnično ne ustrezale.

## Posledice

Skupni tipi in manj procesov olajšajo integracijo. Dosledno moramo ločevati strežniško in odjemalsko kodo, varovati skrivnosti ter preverjati DTO in pravice. Prisma ne nadomesti podatkovnih omejitev in transakcij. Expo zahteva preizkus kamere na telefonu.

Cilj 0 EUR velja le znotraj kvot, ne pomeni produkcijske razpoložljivosti. Pri brezplačni možnosti sprejmemo hladni zagon in omejitve porabe; plačljivih nadgradenj ali novih ponudnikov ne vključimo brez potrditve ekipe. Ob izpadu LLM ostane ročni potek, CI uporablja mock.

Nadaljnje odločitve dokumentiramo posebej: avtentikacija v 5. tednu, namestitev in migracije v 7., mobilni pristop v 9.; LLM v 10. in agentova varovala v 11. tednu po potrebi dopolnita nabor najmanj štirih vsebinskih ADR.
