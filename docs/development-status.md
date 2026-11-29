# Stanje razvoja FieldOps

Stanje 29. novembra 2026. Predlog je sprejet, ADR 0001 pa je potrjen v [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15).

| Področje | Stanje |
|---|---|
| Backend M1–M7 | V `main`: prijava in preverjanje uporabnika, Asset in Ticket CRUD, pravice obeh vlog, dodelitve, prehodi `OPEN` → `IN_PROGRESS` → `RESOLVED` ter zgodovina dogodkov. Spremembe prijav in dogodki se zapisujejo transakcijsko. |
| Spletni vmesnik | V [PR #26](https://github.com/is-fri-2026/fieldops-is/pull/26): prijava, odjava, oprema, prijave, dodelitve, statusi in časovnica. Privzeto uporablja pravi API na istem izvoru. Mock se vklopi samo z `NEXT_PUBLIC_USE_MOCK_API=true`. |
| Oblak | Backend teče na [Renderju](https://fieldops-is.onrender.com/) z bazo Neon. Ročni [CD zagon](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837) je izvedel migracijo in sprožil namestitev; javni `/health` in osnovne API poti so bili preverjeni. Lukova dokumentacija in predaja sta v [PR #28](https://github.com/is-fri-2026/fieldops-is/pull/28). Spletni vmesnik iz PR #26 še ni nameščen. |
| Android, LLM, agent | Še niso izvedeni. |

## Preverjanje

CI za PR #26 je izvedel 51 testov s PostgreSQL in Docker smoke test. Lokalno so uspeli TypeScript, ESLint, produkcijski build, 23 enotskih testov in 7 namiznih Playwright scenarijev z mockom. Brskalniški potek spletnega vmesnika s pravo bazo še ni bil ročno preverjen. Uspešen CI in javni backend tega preizkusa ne nadomestita.

## Naslednji koraki

1. Pregledati in združiti PR #28 ter PR #26; rešiti morebitno prekrivanje dokumentacije.
2. Po namestitvi spletnega vmesnika preveriti prijavo obeh vlog, Asset in Ticket CRUD, dodelitev, prehoda statusov, zgodovino in napake na pravem API.
3. Nadaljevati z Androidom in QR, nato z LLM in agentom po [načrtu](proposal.md).

Luka vodi podatkovni model, backend, varnost, API teste, Docker in oblak. Amar vodi splet, Android, LLM, agenta in odjemalske teste. Arhitekturo, integracijo, dokumentacijo, pregled kode in zagovor opravita skupaj. ADR 0002 in ADR 0003 sta še predlagana do skupne potrditve.
