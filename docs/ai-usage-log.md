# Dnevnik uporabe AI

Zapis večjih uporab pri projektu FieldOps. Podrobnosti sprememb in preverjanj so v povezanih PR-jih in GitHub Actions.

| Datum | Član | Uporaba | Preverjanje |
|---|---|---|---|
| 6. 11. 2026 | Luka in Amar | Codex pri pripravi predloga, zgodb, arhitekture in mobilnih pogojev. | Primerjava z zahtevami predmeta; predlog odobren v [PR #12](https://github.com/is-fri-2026/fieldops-is/pull/12), mobilni pogoji združeni v [PR #13](https://github.com/is-fri-2026/fieldops-is/pull/13). |
| 28. 11. 2026 | Luka | Codex pri popravkih po profesorjevem [Issue #14](https://github.com/is-fri-2026/fieldops-is/issues/14) ter izbiri sklada. | Pregled dokumentacije in validatorji; ADR 0001 sprejet po [Issue #15](https://github.com/is-fri-2026/fieldops-is/issues/15). |
| 28.–29. 11. 2026 | Luka | ChatGPT in Codex pri pripravi ter vključitvi backenda M1–M7, testov in Dockerja. | API testi s PostgreSQL, build in Docker smoke test v CI; spremembe v združenih PR-jih #18–#25 in #27. |
| 28.–29. 11. 2026 | Amar | Codex in Playwright pri spletnem vmesniku, odjemalcu API in povezavi z backendom. | TypeScript, ESLint, build, odjemalski testi in Playwright z mockom; integracijski CI v [PR #26](https://github.com/is-fri-2026/fieldops-is/pull/26). Poznejši preizkus s pravo bazo je zabeležen spodaj. |
| 29. 11. 2026 | Luka | Codex pri konfiguraciji Neon/Render in preverjanju javnega backenda. | Ročni [CD run](https://github.com/is-fri-2026/fieldops-is/actions/runs/46309888837) ter preverjanje javnih API poti; dokumentacija v [PR #28](https://github.com/is-fri-2026/fieldops-is/pull/28). |
| 29. 11. 2026 | Amar | Codex pri uskladitvi dokumentacije s stanjem PR #26 in #28 ter krajšanju dnevnika. | Preverjeni odprti PR-ji in javni `/health`; uspešna validator dokumentacije in OpenAPI ter `git diff --check`. |
| 29. 11. 2026 | Luka | Codex, Docker Compose in Playwright pri združitvi backenda ter spleta na veji `midterm`. | Sveža izolirana baza, migracija, seed, 52 testov, lokalni Edge tok M1–M7 s pravim API in [CI za PR #29](https://github.com/is-fri-2026/fieldops-is/actions/runs/46317854231). |
| 29. 11. 2026 | Amar | Codex pri pregledu PR #29 in uskladitvi dokumentacije z izvedenim lokalnim preizkusom. | Pregledani commit, poročilo preizkusa in CI; potrjeno je bilo, da PR #29 ne vsebuje zadnjega čiščenja iz PR #26. Dokumentacijski validator in OpenAPI sta bila ponovno preverjena. |

Nove večje uporabe dodamo ob ustrezni spremembi in zapišemo, kaj je bilo dejansko preverjeno.
