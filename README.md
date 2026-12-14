# TaborApp – spletni vmesnik (`taborapp-frontend`)

Grafični vmesnik sistema **TaborApp** za Rod bistre Savinje: javna stran, članski portal in
administratorski vmesnik. Celotna dokumentacija: [`taborapp-docs`](https://github.com/taborapp-rso/taborapp-docs/blob/main/README.md).

- **Sklad:** React 19 + TypeScript (Vite), React Router, TanStack Query, `oidc-client-ts`; brez UI knjižnic
- **Prijava:** Keycloak, Authorization Code + PKCE, tiha osvežitev 5-minutnega žetona
- **API:** REST prek enotne vstopne točke, žeton v glavi `Authorization`
- **Produkcija:** statične datoteke servira nginx (neprivilegiran vsebnik, vrata 8080)

## Podstrani

| Pot | Dostop | Vsebina |
|-----|--------|---------|
| `/` | javno | domača stran, prihajajoči dogodki |
| `/dogodki`, `/dogodki/:id` | javno | seznam (izbira obdobja: teden, mesec, 3 meseci, leto, po meri, pretekli) ali mesečni koledar; podrobnosti dogodka, prijava/odjava (clan) |
| `/trgovina` | javno | katalog; izdelki ZTS imajo gumb »Kupi v trgovini ZTS« |
| `/profil` | prijavljen | prvo izpolnjevanje in urejanje profila, prikaz statusa `PENDING` |
| `/moje-prijave`, `/kosarica`, `/moja-narocila` | clan | prijave, košarica, naročila |
| `/admin/clani` | admin | filtri, potrditev/zavrnitev, pregled, izvoz CSV |
| `/admin/pricakovani-clani` | admin | seznam, dodajanje, uvoz CSV |
| `/admin/dogodki` | admin | CRUD, prestavitev, preklic, seznam prijavljenih, CSV |
| `/admin/izdelki` | admin | CRUD izdelkov, kategorije |
| `/admin/narocila` | admin | seznam, sprememba statusa, zgodovina |

Zaščita poti: komponenta `RequireRole` (`src/components/ui.tsx`); vloge se preberejo iz
`realm_access.roles` dostopnega žetona. Strežnik pravice vedno preveri še sam.

Sporočila o napakah pridejo iz enotne oblike API (`{"error": {"code", "message"}}`). Posebej sta
obravnavana 503 pri oddaji naročila (košarica ostane shranjena) in `degraded: true` pri prijavi na
dogodek (obvestilo, da bo članstvo preverjeno naknadno).

## Zagon lokalno

Najprej zaženi zaledje: `docker compose up --build` v mapi `taborapp-infra`. Aplikacija je že na
<http://localhost>; za razvoj z vročim nalaganjem:

```bash
npm install
```

```bash
npm run dev
```

Odpri <http://localhost:5173>. Razvojna konfiguracija je v `public/config.js` (Keycloak in API na
`http://localhost`).

## Preverjanje in gradnja

```bash
npm run build
```

Ukaz najprej preveri tipe (`tsc -b`), nato zgradi `dist/`. Samo tipi: `npm run typecheck`.

## Slike izdelkov

Slike so statične datoteke v `public/images/` in so dostopne na `/images/<ime>.png`. Nova slika:
datoteko kopiraj v `public/images/`, ponovno zgradi frontend (`start.cmd compose -Rebuild` oziroma
`kind -Rebuild`) in v Administraciji → Izdelki v polje »URL slike« vpiši `/images/<ime>.png`.
Slike demo izdelkov nastavi migracija `product-service/migrations/versions/0003_product_images.py`.

## Konfiguracija

Konfiguracija se bere **ob zagonu** iz `/config.js`, ki ga vsebnik ustvari iz okoljskih spremenljivk
(`docker/40-generate-config.sh`). Ista slika zato teče v dev in prod.

| Spremenljivka | Namen | Privzeto |
|---------------|-------|----------|
| `KEYCLOAK_URL` | javni URL Keycloaka | `http://localhost/auth` |
| `KEYCLOAK_REALM` | realm | `taborapp` |
| `KEYCLOAK_CLIENT_ID` | odjemalec OIDC | `taborapp-frontend` |
| `API_BASE_URL` | osnovni URL API; prazno = isti izvor | prazno |

## Vsebnik

```bash
docker build -t taborapp-frontend:dev .
```

## API

Vmesnik uporablja REST API štirih storitev – glej [api.md](https://github.com/taborapp-rso/taborapp-docs/blob/main/api.md). Tipi odgovorov so v
`src/api/types.ts`, odjemalec v `src/api/client.ts`.

## Zgradba

```
src/
  api/         # odjemalec fetch (žeton, enotne napake), tipi
  auth/        # AuthContext (oidc-client-ts)
  components/  # Layout, RequireRole, EventCalendar (mesečni koledar), skupni gradniki
  pages/       # javne in članske strani, pages/admin administratorske
  cart.tsx     # košarica (localStorage)
  config.ts    # branje /config.js
  dates.ts     # pomožne funkcije za datume (intervali, koledar)
docker/        # nginx.conf, skripta za /config.js
```
