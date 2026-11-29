# Stanje razvoja FieldOps

Stanje 29. novembra 2026. Predlog je sprejet, ADR 0001 pa potrjen v [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15). Formalna integracija za vmesni zagovor je v [PR #29](https://github.com/is-fri-2026/fieldops-is/pull/29); ta ostane odprt do zagovora.

| Področje | Stanje |
|---|---|
| Backend M1–M7 | V `main`: prijava in preverjanje uporabnika, Asset in Ticket CRUD, pravice obeh vlog, dodelitve, prehodi `OPEN` → `IN_PROGRESS` → `RESOLVED` ter zgodovina dogodkov. Spremembe prijav in dogodki se zapisujejo transakcijsko. |
| Spletni vmesnik | Na veji `midterm`: prijava, odjava, oprema, prijave, dodelitve, statusi in časovnica. Privzeto uporablja pravi API na istem izvoru; mock se vklopi samo z `NEXT_PUBLIC_USE_MOCK_API=true`. |
| Lokalna integracija | Po [preverjanju PR #29](midterm-defense.md) so na sveži izolirani PostgreSQL bazi uspeli migracija, seed in Playwright tok M1–M7 v Microsoft Edge brez mockov. |
| Oblak | Backend teče na [Renderju](https://fieldops-is.onrender.com/) z bazo Neon. Ročni [CD zagon](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837) je izvedel migracijo in sprožil namestitev; javne API poti so bile preverjene. Spletni vmesnik iz veje `midterm` še ni nameščen. |
| Android, LLM, agent | Še niso izvedeni. |

## Preverjanje

[CI za PR #29](https://github.com/is-fri-2026/fieldops-is/actions/runs/46317854231) je uspešno izvedel dokumentacijske in aplikacijske validatorje, 52 testov s PostgreSQL, produkcijski build ter Docker smoke test. Lokalni Playwright preizkus s pravo bazo je opisan v [pripravi za zagovor](midterm-defense.md). Na Amarjevem računalniku ni Dockerja, zato je ta lokalni preizkus izvedel Luka; Amar mora znati potek sam razložiti in ga pred zagovorom prehoditi skupaj z njim.

## Naslednji koraki

1. Pregledati formalni PR #29 in oba predhodna PR-ja #26 ter #28. Obsežne splošne datoteke `.agents/skills/neon*` iz PR #28 preveriti glede potrebnosti za projekt.
2. Pred zagovorom oba člana pokažeta M1–M7, pravice, zgodovino, teste in lokalni Docker zagon. PR #29 ostane odprt; tag `midterm` nastane po uspešnem zagovoru.
3. Po vmesnem zagovoru nadaljevati z Androidom in QR, nato z LLM in agentom po [načrtu](proposal.md).

Luka vodi podatkovni model, backend, varnost, API teste, Docker in oblak. Amar vodi splet, Android, LLM, agenta in odjemalske teste. Arhitekturo, integracijo, dokumentacijo, pregled kode in zagovor opravita skupaj. ADR 0002 in ADR 0003 sta še predlagana do skupne potrditve.
