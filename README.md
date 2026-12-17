# Eval Platform

Evalueringer ligger nu på LUP. Elever åbner [lup.dk/eval](https://lup.dk/eval) uden login. Undervisere og administratorer finder egne evalueringer, fælles skabeloner og resultater på [lup.dk/teacher/eval](https://lup.dk/teacher/eval).

## Den oprindelige app til lokal udvikling

- **Frontend:** Next.js (`apps/web`)
- **Backend:** NestJS + Prisma (`apps/api`)
- **Database:** PostgreSQL
- **Drift:** Docker Compose + Dokploy/Traefik

## Domæner (produktion)

- https://eval.mercantec.tech
- https://eval.mags.dk

Begge peger på `apps/redirect`. Tjenesten sender gamle elevlinks, lærersider og dybe links til deres nye adresser. Allerede åbne elevformularer kan stadig sende svar til LUP gennem de to anonyme API-ruter. Det gamle lærer-API er lukket. Den private database og dens volume er bevaret til gendannelse.

## Hurtig start (lokalt)

1. Kopiér miljøfil:

```bash
cp .env.example .env
```

2. Start med lokale host-porte:

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
```

3. Åbn:
- Elev / kode-side: http://localhost:3080
- Underviser-login: http://localhost:3080/login
- API (kun lokalt eksponeret): http://localhost:3081/health

> Porte: **3080** (web), **3081** (api), **5433** (postgres).

### Underviser-login

Log ind via **Mercantec Auth** (`client_id=evaluering`) — knappen på `/login` sender dig til `auth.mercantec.tech` (authorization code + PKCE).

Redirect-URI’er: `/auth/callback` på localhost:3000, `eval.mercantec.tech` og `eval.mags.dk`.

## Dokploy / produktion

```bash
# På serveren (Dokploy): dokploy-network skal findes
docker compose up -d --build
```

Kræver:

1. Cloudflare: `eval.mercantec.tech` (+ evt. `*.mercantec.tech`) og `eval.mags.dk` → tunnel
2. Tunnel ingress → Traefik (`localhost:80`)
3. Eksternt Docker-netværk: `dokploy-network`
4. Bevar Postgres-konfigurationen og den eksisterende volume. Webtjenesten har ingen adgang til dem.

Kør `node --test apps/redirect/server.test.mjs` for at afprøve viderestilling og anonyme svar med simuleret LUP-API.

## Brug (V1)

### Underviser

1. Log ind
2. Opret evaluering – gerne fra en **skabelon** (Midtvejs / Slutevaluering)
3. Tilpas titel, klasse-label og spørgsmål til holdet
4. Åbn evalueringen for svar
5. Del **kode**, **link** eller **QR-kode** fra redigering eller præsentation
6. Se resultater under **Samlet** og **Enkelte**
7. Under **Skabeloner** kan du redigere fælles skabeloner eller gemme en hold-evaluering som ny skabelon

### Elev

1. Gå til [lup.dk/eval](https://lup.dk/eval) og indtast koden, eller åbn det delte link
2. Besvar anonymt og send

Delingslinks og QR-koder peger som standard på `https://lup.dk/eval/KODE`. Gamle links til `/s/KODE` åbner samme evaluering på LUP.

Lokalt bruger `npm run dev` og `docker-compose.local.yml` den lokale `/s/KODE`. Sæt `NEXT_PUBLIC_EVAL_SHARE_BASE_URL` til en anden basisadresse uden kode for at teste fx en lokal LUP. Next.js indbygger adressen ved build, så genbyg web efter ændringer.

### Skabeloner

- Seedet: **Midtvejs evaluering**, **Slutevaluering**, **GF2 Programmering – midtvejs**
- Ved oprettelse kopieres skabelonens sektioner/spørgsmål ind i den nye evaluering
- Efterfølgende ændringer på holdet påvirker ikke skabelonen
- “Gem som skabelon” på en evaluering opretter en ny skabelon fra den gemte struktur

## Udvikling uden fuld Docker-web

```bash
# Terminal 1 – database (+ evt. api via compose)
docker compose -f docker-compose.yml -f docker-compose.local.yml up db api

# Terminal 2 – Web (host)
cd apps/web
# Peg direkte på lokal API (uden /api-rewrite)
echo NEXT_PUBLIC_API_URL=http://localhost:3081 > .env.local
npm run dev
```

Til API på host: sæt `DATABASE_URL=postgresql://evaluering:evaluering@localhost:5433/evaluering?schema=public` i `apps/api/.env`.

## V1-afgrænsning

- Anonyme svar (ingen elev-login)
- Klasse = label (ingen klasselister endnu)
- Spørgsmålstyper: skala (matrix), fri tekst, enkelt-/flervalg, ja/nej
- Skabeloner til genbrug på tværs af hold
- Underviser-login via Mercantec Auth (PKCE); `Teacher.externalId` = JWT `sub`
