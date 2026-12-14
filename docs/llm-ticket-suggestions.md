# Predlog prijave iz opisa okvare

Zgodba [S2](https://github.com/is-fri-2026/fieldops-is/issues/9) uporablja obstoječo pogodbo `POST /api/ai/ticket-suggestions`. Strežniški adapter je v `src/server/ai/ticket-suggestions.ts`. Iz opisa vrne samo naslov, prioriteto in kategorijo; prijave ne shrani. Ko bo povezan še obrazec, bo uporabnik predlog lahko pregledal, spremenil ali zavrgel.

Adapter sprejme opis dolžine 10–2000 znakov. Groqu pošlje samo opis, sistemsko navodilo in JSON shemo. Zahteva strog strukturiran izhod, največ 400 izhodnih žetonov in ima 15-sekundno omejitev. Po odgovoru preveri zaključek generiranja, JSON, dolžino naslova in dovoljene enum vrednosti z Zod. Neveljaven, odrezan ali zavrnjen odgovor vrne nadzorovano napako za ročni vnos. Model nima orodij za branje ali pisanje v sistem.

`GROQ_API_KEY`, `GROQ_MODEL` in neobvezni `GROQ_BASE_URL` sodijo samo v strežniško okolje. Adapter sprejme samo HTTPS naslov ponudnika. Priporočen začetni model je `openai/gpt-oss-20b`; [Groq trenutno navaja podporo za strogi JSON schema način](https://console.groq.com/docs/structured-outputs). Pred namestitvijo ponovno preveri podporo izbranega modela. Ključ ne sme biti v `NEXT_PUBLIC_*`, mobilni aplikaciji ali repozitoriju.

`createSuggestionLimiter` dopušča pet klicev na minuto na uporabnika. Omejitev je v pomnilniku ene instance in se ob ponovnem zagonu ponastavi. Route Handler mora preveriti JWT in vlogo, uporabiti omejitev pred klicem ter zabeležiti samo izid, model in število žetonov. Povezavo z obstoječo API potjo in testi za 401/403/422/429/503 opisuje [Issue #33](https://github.com/is-fri-2026/fieldops-is/issues/33).

Lokalni testi uporabljajo ponarejenega odjemalca in ne potrebujejo ključa. `eval/ticket-suggestions.json` vsebuje deset opisov s pričakovano prioriteto in kategorijo, vključno z enim poskusom ukaza v opisu. Dejanski eval z Groqom je izklopljen, dokler v zasebnem okolju niso nastavljeni `FIELDOPS_LLM_EVAL=1`, `GROQ_API_KEY` in `GROQ_MODEL`; izvede ga `npx vitest run tests/ai/ticket-suggestions.eval.test.ts`. V CI ni zunanjih LLM klicev. Dejanski eval in končni uporabniški tok še nista preverjena.
