# 0003. Namestitev in migracije

- **Status:** proposed
- **Odločevalca:** Luka Sveti in Amar Krasniqi

## Odločitev

Splet in API zgradimo kot večstopenjski Docker image z Next.js standalone izhodom. Render Free poganja eno instanco brez trajnega diska; podatki so na Neon Free PostgreSQL. GitHub Actions po uspešnem CI za aktualni `main` izvede `prisma migrate deploy` prek neposredne povezave in sproži Render deploy za točno preverjeni commit. Render auto-deploy izklopimo. Runtime uporablja pooled povezavo. Inicializacija demo računov je ločen ročen ukaz, nikoli del redne namestitve.

## Alternative

- Render native Node runtime: manj Docker konfiguracije, vendar ne preverja istega prenosljivega vsebnika, ki ga zahteva predmet.
- Migracije ob vsakem zagonu aplikacije: enostaven ukaz, vendar zmeša zagon in spremembo baze ter oteži hladni zagon in nadzor napak.

## Posledice

CI preveri vsebnik in dejanski HTTP dostop do PostgreSQL ter prijavo. CD je omogočen za konfigurirana Render in Neon. [Ročni zagon](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837) je uspešno izvedel migracijo in sprožil Render namestitev; javni backend je bil nato preverjen posebej. Samodejno sproženje po naslednjem uspešnem CI na `main` še ni bilo preverjeno. Migracije so dodajalne in združljive s prejšnjo različico. Če migracija ne uspe, nove namestitve ne sprožimo. Če namestitev ne uspe, preverimo stanje na Renderju; samodejnega rollbacka baze ni. Sprejmemo hladni zagon in omejitve brezplačnih paketov. Uporabljamo samo izmišljene demonstracijske podatke in ločeno bazo za CI.
