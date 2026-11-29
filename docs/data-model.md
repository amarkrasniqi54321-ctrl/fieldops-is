# Podatkovni model FieldOps

**Status: izvedena Prisma shema, začetna migracija in lokalni seed.** Natanko pet glavnih entitet. Časi so PostgreSQL `timestamptz` v UTC, identifikatorji UUID. Enum ni samostojna entiteta.

```mermaid
erDiagram
    USER ||--o{ TICKET : prijavi
    ASSET ||--o{ TICKET : ima
    USER ||--o{ ASSIGNMENT : izvaja
    USER ||--o{ ASSIGNMENT : dodeli
    TICKET ||--o{ ASSIGNMENT : vsebuje
    USER ||--o{ TICKET_EVENT : sprozi
    TICKET ||--o{ TICKET_EVENT : belezi
    USER {
        uuid id PK
        string email UK
        string displayName
        string passwordHash
        string role
        boolean active
        datetime createdAt
    }
    ASSET {
        uuid id PK
        string inventoryCode UK
        string name
        string location
        string description
        datetime createdAt
        datetime updatedAt
    }
    TICKET {
        uuid id PK
        uuid assetId FK
        uuid reporterId FK
        string title
        string description
        string priority
        string category
        string status
        datetime createdAt
        datetime updatedAt
        datetime resolvedAt
        datetime deletedAt
    }
    ASSIGNMENT {
        uuid id PK
        uuid ticketId FK
        uuid technicianId FK
        uuid assignedById FK
        datetime assignedAt
    }
    TICKET_EVENT {
        uuid id PK
        uuid ticketId FK
        uuid actorId FK
        string eventType
        json changes
        datetime createdAt
    }
```

## Entitete in omejitve

| Entiteta | Omejitve in pomen |
|---|---|
| `User` | `email` obvezen, normaliziran v male črke, enoličen; `displayName` 1–100 znakov; `passwordHash` samo strežnik; `role ∈ {admin, technician}`; `active` privzeto true. Računi so pripravljeni s seed; brez registracije ali upravljanja uporabnikov. |
| `Asset` | `inventoryCode` 1–40 znakov, trim + uppercase in UNIQUE; `name` 1–100, `location` 1–100, `description` 0–1000. `id` je vsebina QR-kode; dodatna entiteta QR ni potrebna. |
| `Ticket` | Obvezna `assetId → Asset.id`, `reporterId → User.id`; `title` 3–120, `description` 10–2000 znakov. `priority ∈ {LOW, MEDIUM, HIGH}`, privzeto MEDIUM; `category ∈ {MECHANICAL, ELECTRICAL, SOFTWARE, OTHER}`, privzeto OTHER; `status ∈ {OPEN, IN_PROGRESS, RESOLVED}`, privzeto OPEN. `resolvedAt` in `deletedAt` sta nullable. |
| `Assignment` | Obvezni `ticketId → Ticket.id`, `technicianId → User.id`, `assignedById → User.id`. UNIQUE(`ticketId`, `technicianId`); čas in avtor pripadata povezavi. Dodelitev v MVP ne odstranjujemo/prerazporejamo. |
| `TicketEvent` | `ticketId → Ticket.id`, `actorId → User.id`; `eventType ∈ {CREATED, UPDATED, ASSIGNED, STATUS_CHANGED, DELETED}`. `changes` je JSONB z dovoljenimi starimi/novimi domenskimi vrednostmi. Dogodkov ni dovoljeno spreminjati ali brisati prek API. |

Čase nastavi strežnik. Neveljaven vhod vrne 422; enoličnost in konflikt pravil 409. FK uporabljajo `RESTRICT`; ni kaskadnega izbrisa zgodovine. CHECK zagotavlja `resolvedAt IS NOT NULL` natanko pri RESOLVED. Aktivnost/vlogo drugega uporabnika in prehode preveri storitev v transakciji, ne navaden SQL CHECK.

Indeksi: `Ticket(assetId, createdAt)`, `Ticket(reporterId, createdAt)`, `Ticket(status, createdAt, id)`, `Assignment(technicianId, ticketId)` in `TicketEvent(ticketId, createdAt, id)`. Indeksi, tuji ključi in enoličnost so v začetni migraciji; SQL CHECK zahteva `resolvedAt` natanko pri statusu RESOLVED.

## Povezave

- **1:N**: User → Ticket prek reporterId; Asset → Ticket; Ticket → TicketEvent; User → TicketEvent.
- **M:N**: tehnik User ↔ Ticket prek Assignment. Vsaka stran ima več povezav; Assignment vsebuje assignedAt in assignedById.
- Druga povezava User → Assignment predstavlja skrbnika, ki je dodelitev ustvaril; izvajalec in avtor sta ločena.

## Poslovna pravila

1. Vsaka zaščitena operacija preveri JWT, nato aktualno aktivnost in vlogo v bazi. Tehnik bere Ticket in dogodke, če je reporter ali ima Assignment; skrbnik bere vse. Nedostopne podrobnosti se skrijejo z 404.
2. Samo admin ustvarja/ureja/briše Asset. Brisanje je dovoljeno brez katerekoli prijave, tudi umaknjene. Tako je CRUD mogoč brez izgube zgodovine.
3. Ticket ustvarja tehnik; reporterId določi JWT. Metapodatke v OPEN urejata avtor ali skrbnik; assetId in reporterId sta nespremenljiva. Skrbnik lahko DELETE samo OPEN brez dodelitev: nastavi deletedAt in zabeleži DELETED. To je logični umik, ne fizični izbris.
4. Admin dodeli samo aktivnega technician na neumaknjeno OPEN ali IN_PROGRESS prijavo. RESOLVED ne sprejme dodelitve; ni ponovnega odpiranja.
5. Status spremeni samo dodeljeni tehnik: **OPEN → IN_PROGRESS → RESOLVED**. Admin tega ne obide; račun ima eno vlogo. Preskok, isti status in povratni prehod vrnejo 409.
6. Sprememba in pripadajoči dogodek sta ena transakcija. Pri spreminjanju prijave, dodelitvi in umiku storitev v transakciji zaklene vrstico Ticket, ponovno preveri pravice ter aktualno stanje in nato izvede zapis. To je kratka podatkovna transakcija (npr. SELECT FOR UPDATE), ne klientov protokol z version. Neveljaven prehod ali podvojen par vrne 409; ob napaki dogodka povrnemo vse spremembe. Pri zaporednem urejanju dovoljenih metapodatkov velja zadnji veljaven zapis.
7. Umaknjen Ticket ni v običajnem seznamu/GET. Samo admin še bere `/api/tickets/{ticketId}/events`. Ni obnove. Dogodki ne vsebujejo gesel, JWT ali promptov.
8. Agentov ločeni potrditveni handler sprejme ticketId, technicianId in confirmed: true z uporabnikovim JWT. Po ponovnem preverjanju pravic in stanja uporabi isto storitev dodelitve; model do pisanja ne dostopa sam. UNIQUE varuje par tudi ob dvojnem kliku; podvojitev vrne 409, ne novega dogodka ali predhodnega uspešnega odgovora.

## Podpora zgodbam in seed

| Zgodba | Podpora modela |
|---|---|
| M1 | User, passwordHash, role, active |
| M2 | Asset in enolična inventoryCode |
| M3–M4 | Ticket, Asset, reporterId, deletedAt in Assignment za vidnost |
| M5–M6 | Assignment, Ticket.status in dogodki transakcije |
| M7 | TicketEvent, actorId, changes in stabilni časi |
| S1–S3 | QR iz Asset.id; LLM enum brez nove tabele; obremenitev iz dodelitev in običajna potrjena dodelitev |

Ponovljivi seed vsebuje en admin in dva technician računa, tri naprave ter prijave vseh treh statusov z dodelitvami in dogodki. Uporablja izmišljene podatke, e-pošte v `.test`, fiksne demo UUID in gesla iz lokalnega okolja. Phase 2 zagotavlja samo obstojnost in podatkovne omejitve; normalizacijo vhodov, preverjanje vlog ter dovoljene prehode statusa bodo pozneje uveljavile storitve.

## Poznejše nadgradnje

Polje `version` za optimistično zaklepanje, podpisani potrditveni žetoni, `nonce` in napredna idempotenca niso del osnovnega modela. Če jih po delujočem M1–M7 uvedemo, hkrati posodobimo migracije, OpenAPI, ADR in teste.
