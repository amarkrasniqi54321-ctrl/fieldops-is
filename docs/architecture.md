# Arhitektura FieldOps

Izvedeni temelj uporablja en spletni/API proces in eno bazo; Android in agent bosta uporabljala isto pogodbo in pravila. Strežniški del izvaja zdravstveni pregled, prijavo, opremo, prijave, dodelitve, statusne prehode in zgodovino. Produkcijski Docker image je lokalno preverjen, zunanja namestitev pa še ni konfigurirana. Alternative sklada so v [ADR 0001](decisions/0001-stack.md), odločitev o prijavi v predlaganem [ADR 0002](decisions/0002-auth.md), način dostave pa v predlaganem [ADR 0003](decisions/0003-deployment.md).

```mermaid
flowchart LR
    subgraph Clients[Odjemalci]
        Web["Splet: Next.js 16 in React 19"]
        Android["Android: Expo SDK 54 in React Native"]
    end
    subgraph Render["Oblak: Render Free"]
        subgraph Container["Docker: Node.js 22 in Next.js"]
            API["REST: Route Handlers in Zod 4"]
            Services["Storitve: pravice, prehodi in transakcije"]
            Prisma["Prisma 6"]
            Agent["Agent: omejena function-calling zanka"]
        end
        Logs["Redigirani dnevniki"]
    end
    DB[("Neon Free: PostgreSQL 17")]
    LLM["Groq API"]
    Web -->|HTTPS in JWT| API
    Android -->|HTTPS in JWT| API
    API --> Services
    Services --> Prisma
    Prisma --> DB
    API -->|Zahteva skrbnika| Agent
    Agent -->|Orodja in uporabnikov JWT| API
    Services -->|En klic za predlog| LLM
    Agent -->|Omejeni klici| LLM
    API --> Logs
    Agent --> Logs
```

## Plasti

| Plast | Lokacija in odgovornost |
|---|---|
| HTTP | `src/app/api/`: izvedeni auth, Asset, Ticket, Assignment, statusni in zgodovinski Route Handlerji; Zod DTO, statusi in Problem Details |
| Storitve | `src/server/services/`: pravice, vidnost, statusi in transakcije z dogodki |
| Podatki | `src/server/repositories/` in Prisma: poizvedbe, indeksi, migracije; izvoz javnih DTO |
| UI | `src/app/`: prijava, oprema, prijave, zgodovina, dodeljevanje; brez baze v brskalniku |
| Mobilno | `mobile/`: prijava, seznam/podrobnosti, QR, obrazec in urejanje prek API |
| LLM/agent | `src/server/ai/`: adapter, sheme, allowlist orodij, omejitve in ločeni potrditveni handler |

REST je design-first; [OpenAPI](api/openapi.yaml) določa DTO. Izvedeni so `/health`, prijava in trenutni uporabnik, Asset in Ticket CRUD, seznam ter ustvarjanje dodelitev, prehodi statusa in branje dogodkov. Seznami so ostranjeni, `total` pa se izračuna po filtriranju pravic.

## Avtentikacija in avtorizacija

- Seed računi, brez registracije/ponastavitve gesel. Argon2id za gesla. Prijava vrne podpisan JWT (sub, iat, exp, iss, aud), 30 minut; strežnik določi algoritem/ključ. Brez refresh žetona; ob poteku ponovna prijava.
- Splet shrani JWT samo v pomnilnik, Android v Expo SecureStore. Odjava ga odstrani; izdan JWT ostane veljaven do poteka. Vsaka zahteva preveri aktualni User.active in role v bazi, zato deaktivacija učinkuje takoj.
- Strežnik ne zaupa vlogi, reporterId, statusu ali actorId iz objekta. JWT preveri kriptografsko in po issuer/audience/exp; vhodni DTO imajo `additionalProperties: false`. Tuja podrobnost vrne 404; prepovedana operacija 403; brez prijave 401.
- Admin upravlja opremo/dodelitve, bere vse in ureja odprte prijave. Technician prijavlja, bere lastne/dodeljene in ureja lastne odprte. Status spremeni samo dodeljeni tehnik; [matrika](proposal.md).
- JWT v Authorization headerju, ne v URL. Splet/API isti origin; razvojni origin na točni allowlisti, brez `*` s poverilnicami. Android ima isto avtentikacijo; CORS ni meja avtorizacije. Ni samodejno priloženih auth cookies.
- Prijava sprejme JSON do 16 KiB in uporablja generične napake brez stack trace ali SQL. Omejitev petih poskusov na minuto je v pomnilniku ene instance. Ker natančna Render ingress veriga ni neodvisno dokumentirana, produkcija uporablja skupni ključ in ne zaupa odjemalčevemu `X-Forwarded-For`; javni preizkus je potrdil, da spreminjanje te glave omejitve ne obide. Transakcije s ponovnim preverjanjem stanja in UNIQUE varujejo poslovno integriteto; parametrizirane poizvedbe prek Prisma.

## Funkciji UI

**Enkratni predlog:** POST `/api/ai/ticket-suggestions` pošlje samo opis ponudniku Groq in preveri title/priority/category z Zod. Brez orodij ali zapisa Ticket; uporabnik predlog popravi/zavrže in ločeno odda prijavo. En klic, timeout 15 s, brez samodejne ponovitve, 5 zahtev/min/uporabnika. Napaka → 503 in ročni vnos.

**Agent:** POST `/api/agent/assignment-recommendations` s skrbnikovim JWT zažene omejeno zanko. Model prek bralnih orodij prebere prijavo in obremenitve tehnikov, strežnik preveri kandidata. Vmesnik pokaže točen par in razlog. Šele uporabnikov klik pošlje `{ticketId, technicianId, confirmed: true}` na ločeni POST `/api/agent/assignment-confirmations`; handler ponovno preveri pravice in stanje ter prek istega REST opravi dodelitev. Model nima pisalnega orodja. [Specifikacija agenta](agent.md) določa mejo potrditve.

Model nima admin ključa, SQL ali poljubnih URL-jev. Obremenitev je število dodeljenih neumaknjenih OPEN/IN_PROGRESS prijav; brez urnikov, koledarja, vektorske baze ali večagentnega ogrodja.

## Kakovost in CI

CI na `pull_request` in push v `main` uporablja lockfile in `npm ci`. Preveri OpenAPI, Mermaid diagrame, lokalne povezave, TypeScript, ESLint, 35 enotskih in integracijskih testov, produkcijski Next.js build ter Docker build. Nato v vsebniku proti ločeni testni PostgreSQL preveri `/health`, dejansko Argon2id prijavo in `/api/auth/me`.

Do vmesnega zagovora v **8. tednu**: typecheck, lint, Next build, poslovni enotski testi in najmanj tri API integracije na ločenem PostgreSQL v CI: (1) login + 401/403, (2) Asset CRUD + 409 enoličnost/izbris, (3) Ticket → Assignment → oba statusa → dogodki, tudi 403/409. Dodatno dostop, rollback ob napaki dogodka in sočasna podvojena dodelitev oziroma prehod. Seed za test ne teče samodejno v produkciji.

Android v **9.**, LLM v **10.**, agent v **11.** in končno preverjanje v **12. tednu**: Android prek nameščenega API, mock LLM (veljaven/neveljaven JSON/timeout), agentova orodna zanka, zavrnitev in podvojena potrditev, prompt injection in javni smoke testi. Živi LLM preizkus bo ročen z anonimiziranim opisom; ni predpogoj CI.

## Nameščena dostava – Phase 10

```mermaid
flowchart LR
    PR["Pull request"] --> CI["Actions: lint, typecheck, test in build"]
    CI --> Review["Človeški pregled"]
    Review --> Main["Združitev v main"]
    Main --> CD["Actions CD po uspešnem main CI"]
    CD --> Image["Dockerfile: Next standalone"]
    Image --> Migration["Prisma migrate deploy"]
    Migration --> App["Render Free: javni HTTPS splet in API"]
    App --> DB[("Neon Free PostgreSQL")]
    App --> Health["GET /health in dnevniki"]
```

CD workflow se sproži iz uspešnega CI za `main` ali ročno in dodatno preveri vejo, rezultat ter commit. Job je omogočen z `FIELDOPS_DEPLOY_ENABLED == 'true'`. Večstopenjski Dockerfile loči build in runtime. `prisma migrate deploy` uporablja neposredno povezavo; neuspeh prepreči sprožitev Render namestitve. Migracije so dodajalne, brez samodejnega destruktivnega rollbacka. Render auto-deploy ostane izklopljen. Ročni Phase 10 run je uspešno migriral Neon in sprožil javno namestitev na <https://fieldops-is.onrender.com>. Odločitev je dokumentirana v predlaganem [ADR 0003](decisions/0003-deployment.md).

`GET /health` kratko preveri bazo in vrne 200/503 brez internosti. Dnevniki imajo correlationId, operacijo, status in trajanje; brez gesel, JWT, ključev ali celotnih opisov. Agent beleži dovoljena imena orodij in izide, ne promptov. TicketEvent je domenska zgodovina, log ni njena zamenjava.

Skrivnosti (`DATABASE_URL`, `DIRECT_URL`, ključ JWT in Render deployment hook) so v Render oziroma GitHub secrets in niso del repozitorija. `GROQ_API_KEY` še ni konfiguriran. Mobilni API URL je javna konfiguracija. Cilj je 0 EUR znotraj kvot potrjenega sklada Render + Neon + Groq; omejitve so v [preverbi izvedljivosti](free-tier-feasibility.md).

## Odgovornosti in poznejša zaščita

Luka vodi podatkovno plast, API, pravice, poslovno logiko, integracijske teste API ter Docker, oblak in CI/CD. Amar vodi splet, Android/QR, LLM, agenta, potrditveni vmesnik in odjemalske teste ter teste AI. Arhitekturo, integracijo, dokumentacijo in pregled izvajava skupaj.

M1–M7 ne zahtevajo polja `version`, podpisanih potrditvenih žetonov, `nonce` ali napredne idempotence. Po delujočem jedru ocenimo potrebo po teh nadgradnjah. Osnovne transakcije, referenčna integriteta, enolične dodelitve in zgodovina ostanejo obvezne; pravila so v [modelu](data-model.md).
