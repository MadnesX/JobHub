# JobHub – platformă de anunțuri de angajare și recrutare

**Proiectul 19**, Dezvoltarea sistemelor Web. Echipa: **Aldea Călin-Gabriel** și **Rotariu Gabriel**.

| | Adresă |
|---|---|
| Depozit GitHub | _de completat_ |
| Frontend (Vercel / Netlify) | _de completat_ |
| API (Render / Railway) | _de completat_ |

## 1. Funcționalități

- Listă publică de oferte cu căutare (fără diacritice), filtre (oraș, mod de lucru, experiență, salariu, tehnologii) și paginare.
- Pagina ofertei și formular de aplicare cu CV în format PDF.
- Panou companie: creare, editare, închidere, ștergere oferte; candidaturi; descărcare CV.
- Panou candidat: candidaturi, stare și istoric.
- Interfață cu temă luminoasă și întunecată, banner cu statistici reale și filtre laterale.
- Panou administrator: aprobarea sau respingerea companiilor.
- Provocări: Kanban cu drag-and-drop (@dnd-kit), statistici de recrutare, profil cu competențe și scor de potrivire.

## 2. Arhitectura

```mermaid
flowchart LR
  B[Client React 19 + Vite<br/>React Router, Axios] -- "HTTPS / JSON, JWT" --> A
  subgraph A[API Express 5]
    M[Middleware<br/>helmet, cors, auth, validare, multer] --> R[routes/] --> S[services/] --> D[models/ Mongoose]
    S --> P[domain/ funcții pure]
    R --> E[errorHandler centralizat]
  end
  D --> DB[(MongoDB)]
```

```
server/src   app.js, server.js, routes/, services/, models/, middleware/, validators/, domain/, utils/
server/tests teste Vitest + Supertest
client/src   pages/, components/, context/, tests/
e2e/         scenariu Playwright
```

Paradigme: **programare funcțională** în `domain/` (fluxul stărilor, reguli de salariu și expirare, scor de potrivire, statistici sunt funcții pure) și **orientată pe obiecte** prin clasa `HttpError` și metodele modelelor.

## 3. Modelul de date

```mermaid
erDiagram
  USER ||--o{ JOB : "publică (companie)"
  USER ||--o{ APPLICATION : "trimite (candidat)"
  JOB ||--o{ APPLICATION : primește
  APPLICATION ||--|| CVFILE : are
  USER { string name
    string email "unic"
    string passwordHash "bcrypt"
    string role "candidate, company, admin"
    object company "name, city, website, description, status"
    array skills }
  JOB { ObjectId company
    string title
    string description
    string city
    string workMode "remote, hybrid, onsite"
    string level "intern, junior, mid, senior"
    number salaryMin
    number salaryMax
    string currency "RON, EUR"
    array technologies
    string status "open, closed"
    date expiresAt }
  APPLICATION { ObjectId job
    ObjectId candidate
    string phone
    string message
    ObjectId cv
    string cvName
    string status
    array history "status, at" }
  CVFILE { buffer data
    number size }
```

Index unic pe `APPLICATION (job, candidate)`. `JOB` are și câmpurile derivate `cityNorm`, `techNorm`, `searchText` pentru căutare.

**Fluxul candidaturii** (valori în API: `received → screening → interview → offer → hired`, sau `rejected`):

```mermaid
stateDiagram-v2
  [*] --> primită
  primită --> selecție
  selecție --> interviu
  interviu --> ofertă
  ofertă --> angajat
  primită --> respins
  selecție --> respins
  interviu --> respins
  ofertă --> respins
```

## 4. Endpoint-uri API

Succes: `{ "success": true, ... }`. Eroare: `{ "success": false, "message": "...", "errors": [...] }`.
Rutele protejate cer `Authorization: Bearer <token>`: lipsa lui dă **401**, rolul greșit **403**. Parametrii invalizi dau **400**, erorile neprevăzute **500**.

| Metodă | Cale | Rol | Corp / query | Coduri |
|---|---|---|---|---|
| GET | `/api/health` | public | – | 200 |
| GET | `/api/stats` | public | – | 200 |
| POST | `/api/auth/register` | public | `role` (candidate/company), `name`, `email`, `password`, `companyName` (doar companie) | 201, 400, 409, 429 |
| POST | `/api/auth/login` | public | `email`, `password` | 200, 400, 401, 429 |
| GET | `/api/auth/me` | autentificat | – | 200, 401 |
| GET | `/api/jobs` | public | `q, city, workMode, level, tech, salaryMin, salaryMax, currency, page, limit` | 200, 400 |
| GET | `/api/jobs/:id` | public | – | 200, 400, 404 |
| POST | `/api/jobs/:id/applications` | candidat | multipart: `cv` (PDF ≤ 5 MB), `phone`, `message` | 201, 400, 404, 409 |
| GET | `/api/jobs/:id/applications` | companie proprietară | – | 200, 403, 404 |
| PUT | `/api/company/profile` | companie | `name, city, website, description` | 200, 400 |
| GET | `/api/company/jobs` | companie | – | 200 |
| POST | `/api/company/jobs` | companie | `title, description, city, workMode, level, salaryMin, salaryMax, currency, technologies[], expiresAt` | 201, 400 |
| GET | `/api/company/jobs/:id` | companie | – | 200, 403, 404 |
| PUT | `/api/company/jobs/:id` | companie | ca la creare | 200, 400, 403, 404 |
| PATCH | `/api/company/jobs/:id/status` | companie | `status` (open/closed) | 200, 400, 403, 404, 409 |
| DELETE | `/api/company/jobs/:id` | companie | – | 204, 403, 404, 409 |
| PATCH | `/api/company/applications/:id/status` | companie | `status` | 200, 400, 403, 404, 409 |
| GET | `/api/company/applications/:id/cv` | companie care a primit candidatura | – | 200 (PDF), 403, 404 |
| GET | `/api/company/stats` | companie | – | 200 |
| GET | `/api/candidate/applications` | candidat | – | 200 |
| PUT | `/api/candidate/profile` | candidat | `name, skills[]` | 200, 400 |
| GET | `/api/admin/companies` | admin | `status` | 200, 400 |
| PATCH | `/api/admin/companies/:id/status` | admin | `status` (approved/rejected) | 200, 400, 404 |

Toate rutele din tabel cu roluri pot întoarce și 401 / 403.

## 5. Cum sunt respectate constrângerile

| Constrângere | Implementare |
|---|---|
| O singură candidatură per ofertă (409) | verificare în serviciu și index unic (acoperă cererile simultane) |
| Oferte închise / expirate | `domain/jobRules.js`, 409 |
| Fluxul stărilor | `domain/applicationFlow.js`, actualizare atomică, 409 |
| Salariu | zod: valori pozitive, min ≤ max, RON sau EUR |
| Companii aprobate | ofertele neaprobate nu apar în listă și dau 404 |
| CV doar PDF, max. 5 MB | multer: tip, extensie, dimensiune și semnătura `%PDF-` |
| CV vizibil doar companiei | endpoint protejat; nu există adrese publice către fișiere |

CV-urile sunt primite cu multer în memorie și salvate în MongoDB, deoarece discul serviciilor gratuite (Render) se șterge la repornire.

## 6. Instalare locală

Cerințe: Node.js 24 LTS (minimum 22.12).

**Varianta rapidă, fără MongoDB instalat** (bază temporară cu date demo; prima pornire descarcă MongoDB):

```bash
cd server && npm install && npm run dev:memory
# în alt terminal
cd client && npm install && npm run dev
```

Deschideți http://localhost:5173. Conturi demo, parola `Parola123!`: `admin@example.com`, `hr@technova.example`, `candidat@example.com`.

**Cu MongoDB local sau Atlas:** copiați `server/.env.example` în `server/.env` și `client/.env.example` în `client/.env`, completați valorile, apoi:

```bash
cd server && npm install && npm run seed && npm run dev   # "npm run seed -- --demo" adaugă date demo
cd client && npm install && npm run dev
```

### Variabile de mediu

| Fișier | Variabilă | Rol |
|---|---|---|
| server/.env | `PORT` | portul API (implicit 4000) |
| | `NODE_ENV` | `development` / `production` |
| | `MONGODB_URI` | conexiunea MongoDB |
| | `JWT_SECRET` | cheia JWT, minimum 32 de caractere |
| | `JWT_EXPIRES_IN` | durata sesiunii (implicit 8h) |
| | `CORS_ORIGINS` | originile frontend-ului, separate prin virgulă |
| | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | contul creat de `npm run seed` |
| client/.env | `VITE_API_URL` | adresa API, inclusiv `/api` |

## 7. Testare

```bash
cd server && npm test   # 17 teste: reguli pure + API cu Supertest pe MongoDB în memorie
cd client && npm test   # 13 teste: Vitest + React Testing Library, Axios simulat
```

Testul cap-coadă (cu API-ul `dev:memory` și clientul pornite):

```bash
cd e2e && npm install && npx playwright install chromium && npm test
```

Pentru video: `RECORD=1 npm test` (PowerShell: `$env:RECORD=1; npm test`); fișierul apare în `e2e/video/`.

## 8. Publicare

1. **Baza de date:** cluster gratuit MongoDB Atlas; permiteți accesul de la serverul API (Network Access) și copiați adresa de conectare.
2. **API pe Render:** New → Blueprint, alegeți depozitul (`render.yaml`). Completați `MONGODB_URI` și `CORS_ORIGINS` (adresa frontend-ului, fără `/` la final).
3. **Administrator:** local, puneți în `server/.env` adresa Atlas, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, apoi rulați `npm run seed` (opțional `-- --demo`; conturile demo au parolă publică).
4. **Frontend pe Vercel:** Root Directory `client`, variabila `VITE_API_URL=https://<api>.onrender.com/api`. Pentru Netlify: Base directory `client`, comanda `npm run build`, director `dist`.

## 9. Limitări

- Tokenul JWT este păstrat în `localStorage`; nu există reîmprospătare sau resetare de parolă.
- Listele din panouri nu sunt paginate.
- CV-urile nu sunt scanate antivirus.
