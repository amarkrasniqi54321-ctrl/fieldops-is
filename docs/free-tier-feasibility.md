# Izvedljivost brezplačnega sklada

Preverjeno po uradni dokumentaciji **28. novembra 2026**. Cilj je **0 EUR za študijski demonstracijski sistem z majhno, občasno obremenitvijo**, ne neprekinjena produkcijska storitev. Računov ali plačljivih storitev še ne vzpostavljamo.

**Render + Neon + Groq je možnost za skupno potrditev, ne že uvedena zamenjava Railway/Gemini.** Status izbire vodi [ADR 0001](decisions/0001-stack.md). Do potrditve obeh članov ostaja obstoječi predlog ponudnikov nespremenjen.

## Komponente in kvote

| Del | Preverjena možnost | Omejitve in ukrep |
|---|---|---|
| Splet/API | Next.js v Node.js ali Docker vsebniku; samostojno gostovanje ne zahteva Vercela. | Ena instanca spleta in API; [uradno samostojno gostovanje](https://nextjs.org/docs/app/guides/self-hosting). |
| ORM in baza | Prisma 6 podpira Neon PostgreSQL. | Za aplikacijo združena povezava, za migracije neposredna povezava; v Prisma 6 `DATABASE_URL` in `DIRECT_URL`. TLS in omejen connection pool; [Prisma 6 + Neon](https://www.prisma.io/docs/orm/v6/overview/databases/neon). |
| Render Free | 750 ur instance na mesec na delovni prostor; HTTPS in dnevniki. | Po 15 min nedejavnosti uspavanje, ponovni zagon približno minuto. Datoteke so začasne. Brezplačni Render Postgres poteče po 30 dneh, zato za daljšo uporabo predlagamo Neon. [Omejitve](https://render.com/docs/free). |
| Neon Free | 100 CU-ur na mesec in 1 GB podatkov na projekt; brez časovnega izteka paketa. | Vključimo scale-to-zero, majhne testne podatke in spremljanje dejanske porabe. Kvota ni obljuba neomejenega 24/7 računanja; [cenik](https://neon.com/pricing). |
| Expo Free | 15 Android in 15 iOS gradenj na mesec, nizkoprioritetna vrsta. | Potrebujemo Android, ne iOS; APK za demonstracijo razdelimo neposredno, ne zahtevamo plačljive objave v trgovini. Omejimo število oblačnih gradenj; [cenik](https://expo.dev/pricing). |
| Groq Free | Za `openai/gpt-oss-20b` objavljena tabela navaja 30 zahtev/min, 1.000 zahtev/dan, 8.000 žetonov/min in 200.000 žetonov/dan. | Omejitve veljajo skupaj za organizacijo; dejanska nadzorna plošča računa ima prednost. Agent porabi do 4 modelskih klicev na priporočilo. Omejitev 5 zahtev/min/uporabnika sama ne zagotavlja spoštovanja skupne kvote; dodamo skupni limit in ročni nadomestni tok. [Omejitve](https://console.groq.com/docs/rate-limits). |

## LLM in agent

Groq za navedeni model podpira strukturirani izhod, lokalne klice orodij pa izvaja in preverja naša aplikacija. **Strict Structured Outputs in tool use ne združujemo v istem zahtevku**: S2 uporablja strukturirani JSON in Zod, S3 pa ločeno orodno zanko s preverjanjem argumentov in končnega priporočila. Viri: [strukturirani izhod](https://console.groq.com/docs/structured-outputs), [lokalna orodja](https://console.groq.com/docs/tool-use/local-tool-calling).

Model in kvote ponovno preverimo v 10. tednu; CI uporablja mock. Ponudniku ne pošiljamo gesel, žetonov ali osebnih kontaktnih podatkov.

## Način dostave brez plačljivih dodatkov

Če možnost sprejmemo, v 7. tednu pripravimo Docker build in CI. Po uspešnem preverjanju `main` GitHub Actions izvede `prisma migrate deploy` prek neposredne povezave Neon; samo ob uspehu sproži Render deploy hook. Renderjevo samodejno nameščanje mimo tega preverjanja izklopimo. **Ne zahtevamo Renderjevega plačljivega pre-deploy ukaza** ([dokumentacija](https://render.com/docs/deploys#pre-deploy-command)).

Migracije so dodajalne in združljive s staro aplikacijo. Napaka migracije prepreči novo namestitev; neuspešen deploy ne pomeni samodejne povrnitve sheme. Skrivnosti so v GitHub/Render, `GROQ_API_KEY` le na strežniku; mobilni odjemalec pozna samo javni API URL. Ni lokalne SQLite baze ali trajnih datotek na Renderju.

## Pogoji cilja 0 EUR

- Izberemo brezplačne pakete, ne vključimo samodejnih plačljivih nadgradenj in spremljamo porabo v nadzornih ploščah.
- Na Renderju poleg ur veljajo kvote prometa in gradnje. Prekoračitev brez plačilne metode lahko ustavi storitev oziroma gradnje; s plačilno metodo lahko povzroči stroške. Ne enačimo brezplačnega paketa z neomejeno porabo.
- Preverimo morebitno preverjanje računa ali plačilne metode pred odprtjem storitve; če ponudnik za konkretni račun zahteva plačljiv korak, ga ne izvedemo brez odobritve.
- Sprejmemo hladni zagon; uporabniku pokažemo nalaganje in pred zagovorom odpremo aplikacijo. Omejitev 15/30 s za LLM velja po zagonu storitve, ne kot zagotovilo celotnega prvega HTTP odziva. Mutacij ne ponavljamo samodejno.
- Ne vzdržujemo umetne aktivnosti zgolj za preprečevanje uspavanja; ob kvoti AI ostane ročni potek.
- Oba člana potrdiva kompromis razpoložljivosti in ponudnike. Šele nato uskladimo vse aktivne reference ter ADR označimo accepted.

Objavljene kvote dokazujejo izvedljivost majhne demonstracije, ne dejanske namestitve ali porabe našega računa. Pred uvedbo jih ponovno preverimo.
