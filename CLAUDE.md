# Claude.md — Drive personnel (TSX) mobile-first + **WebDAV** (Finder) + Sync multi-ordinateurs (sans Docker)

## 🎯 Objectif
Créer un **Drive personnel moderne** (style Google Drive/Dropbox), en **TypeScript/TSX**, **smartphone adaptable**, protégé par un **mot de passe**.

- Auth (mode démo) : `admin / admin123`
- Fonctionnalités “drive moderne” : dossiers/fichiers, upload, preview, recherche, corbeille, versions, (partage optionnel)
- **Accès depuis Finder** via **WebDAV** (Connecter au serveur)
- **Sync multi-ordinateurs** via outils clients (ex: `rclone`) utilisant **WebDAV**  
- **Sans Docker** : déploiement via Node + systemd/pm2 (ou similaire)

> ⚠️ Sécurité : `admin123` est faible. Implémenter un écran “Changer le mot de passe” et stocker uniquement un hash `bcrypt`. Garder `admin123` uniquement en valeur par défaut dev/seed.

---

## ✅ Tech stack (sans Docker)
### Frontend / Backend
- **Next.js (App Router)** + TypeScript (TSX)
- TailwindCSS + shadcn/ui
- API Routes / Route Handlers Next.js
- Auth : cookie session + JWT (ou session DB)
- DB métadonnées : **SQLite** via Prisma
- Storage fichiers : filesystem local (`~/drive-data/storage` ou `/var/lib/drive/storage`)

### WebDAV (important)
- Serveur **WebDAV** Node exposé à `/dav`
- Bibliothèque recommandée : `@perry-mitchell/webdav-server` (ou équivalent stable)
- Finder utilisera : `davs://ton-domaine.com/dav` (TLS recommandé)

---

## 🔐 Authentification & Sécurité
### Règles
- 1 seul compte admin (username fixe `admin`)
- Password stocké hashé `bcrypt`
- Rate limit login + backoff
- Cookies HttpOnly, Secure (en prod), SameSite=Lax
- Toutes routes UI et API protégées (sauf login)
- WebDAV protégé par Basic/Digest auth **ou** par middleware auth dédié (mais Finder attend souvent Basic sur WebDAV)

### Env vars
- `APP_ADMIN_USER=admin`
- `APP_ADMIN_PASSWORD_DEFAULT=admin123` (seed initial DEV)
- `APP_JWT_SECRET=...`
- `STORAGE_ROOT=/var/lib/drive/storage`
- `DATABASE_URL=file:/var/lib/drive/app.sqlite`
- `BASE_URL=https://ton-domaine.com`
- `WEBDAV_PATH=/dav`

---

## 🧩 Fonctionnalités “Drive moderne”
### Navigation
- Arborescence dossiers/fichiers
- Breadcrumbs
- Vue liste + grille
- Tri : nom, date, taille, type
- Sections : Récents, Favoris, Corbeille

### Upload/Download
- Upload multi-fichiers + drag/drop
- Progress + annulation
- **Chunked upload** (recommandé) : 5–10MB chunks, reprise
- Download fichier / zip dossier

### Actions
- Créer dossier, renommer, déplacer, copier
- Corbeille (soft delete), restaurer, delete permanent
- Panneau détails (taille, type, dates, tags)

### Preview
- Images, PDF (pdf.js), vidéo/audio, texte/code

### Recherche
- Nom + type + tags (index simple SQLite)

### Versioning
- Upload d’un fichier existant → archive en `FileVersion`
- Restaurer version

### Partage (optionnel)
- Lien public read-only avec token + expiration + mot de passe optionnel

---

## 🗃️ Modèle de données (SQLite/Prisma)
### Tables
- `AdminCredential` : username, passwordHash, updatedAt
- `Node` : id, parentId, name, type(folder/file), mimeType, size, storagePath, isTrashed, trashedAt, favorite, tags, createdAt, updatedAt
- `FileVersion` : nodeId, versionNumber, storagePath, size, hash, createdAt
- `ShareLink` (optionnel) : nodeId, token, expiresAt, passwordHash?, revokedAt?
- `AuditEvent` : action, nodeId?, meta(json), createdAt

---

## 🌐 API (Next.js route handlers)
### Auth
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `POST /api/auth/change-password`

### Nodes
- `GET /api/nodes?parentId=...&includeTrashed=false`
- `POST /api/nodes/folder`
- `PATCH /api/nodes/:id` (rename, favorite, tags)
- `POST /api/nodes/:id/move`
- `POST /api/nodes/:id/copy`
- `POST /api/nodes/:id/trash`
- `POST /api/nodes/:id/restore`
- `DELETE /api/nodes/:id` (hard delete)

### Upload (chunked)
- `POST /api/upload/init`
- `PUT /api/upload/:uploadId/chunk?index=i`
- `POST /api/upload/:uploadId/complete`

### Download/Preview
- `GET /api/files/:id/download`
- `GET /api/files/:id/preview` (support Range pour vidéo)

### Search
- `GET /api/search?q=...`

### Versions
- `GET /api/files/:id/versions`
- `POST /api/files/:id/versions/:versionId/restore`

---

## 📱 UI/UX smartphone adaptable
- Mobile-first (bottom nav : Fichiers / Récents / Favoris / Corbeille / Réglages)
- Desktop : sidebar + table/grid
- Context menu (clic droit / long-press)
- Drawer détails (side panel desktop, bottom sheet mobile)
- Upload queue persistante

---

## 🍏 **WebDAV** (Finder) — exigence centrale
### Finder : connexion
1. Finder → `⌘K` (Connecter au serveur)
2. Entrer : `davs://ton-domaine.com/dav`
3. Username : `admin`
4. Password : `admin123` (ou nouveau)

### Exigences techniques WebDAV
Le serveur WebDAV doit refléter la même structure que l’app et supporter :
- `PROPFIND` (listing)
- `GET` (download)
- `PUT` (upload)
- `MKCOL` (create folder)
- `MOVE` (rename/move)
- `COPY`
- `DELETE`

⚠️ Attention : Finder est sensible aux détails WebDAV (ETag, depth, props). Tester tôt.

### Mapping WebDAV ↔ DB ↔ Storage
- Toute opération WebDAV doit :
  1) vérifier auth
  2) traduire chemin `/dav/FolderA/file.txt` → `Node` en DB
  3) appliquer l’opération sur DB + filesystem
- Collisions :
  - rename/move doit gérer nom déjà existant (suffixe “(1)” ou erreur propre)

---

## 🔁 Sync multi-ordinateurs (via WebDAV)
Finder monte un volume WebDAV mais **ne fait pas un sync automatique**.
Donc on fournit une méthode de sync utilisant **WebDAV** :

### Option recommandée : rclone
- Configurer un remote WebDAV (doc dans l’app)
- Commande type :
  - `rclone sync ~/MonDossierLocal drivewebdav:/ --progress`
- Scripts fournis :
  - macOS : LaunchAgent (toutes les 5 min)
  - Windows : Task Scheduler
  - Linux : systemd timer

> MVP : WebDAV + guide rclone + scripts prêts.  
> Phase 2 : client desktop (Tauri/Electron) pour sync bidirectionnel “Dropbox-like”.

---

## 🧱 Structure du repo (sans Docker)

/app
/(auth)/login/page.tsx
/(drive)/layout.tsx
/(drive)/page.tsx
/(drive)/trash/page.tsx
/(drive)/settings/page.tsx
/api/…
/components
/lib
auth.ts
db.ts
storage.ts
webdav.ts
audit.ts
/prisma
schema.prisma
/scripts
install-systemd-service.sh
macos-launchagent-sync.plist
windows-sync-task.xml
linux-systemd-timer.service
linux-systemd-timer.timer

---

## 🛠️ Déploiement “sans Docker”
### 1) Pré-requis serveur
- Node.js LTS
- Nginx ou Caddy (reverse proxy TLS)
- Dossier persistant :
  - `/var/lib/drive/storage`
  - `/var/lib/drive/app.sqlite`

### 2) Reverse proxy (TLS)
- HTTPS obligatoire recommandé
- Routes :
  - `/` → Next.js
  - `/dav` → WebDAV handler (dans même app Node)

### 3) Process manager
- systemd service (Linux) ou pm2
- Logs + restart automatique

---

## ✅ Tests d’acceptation (critères)
### Web UI
- login, upload, rename, move, corbeille, preview OK sur mobile et desktop

### WebDAV Finder
- `⌘K` → `davs://.../dav` fonctionne
- création dossier depuis Finder apparaît dans UI
- upload/rename/move depuis Finder reflété dans UI

### Sync
- `rclone sync` fonctionne et guide est clair + scripts fournis

---

## 🚀 Plan d’implémentation
1) Auth + DB + storage helpers  
2) UI drive + CRUD dossiers + upload/download + corbeille  
3) Preview + recherche + versioning  
4) WebDAV `/dav` + compat Finder  
5) Page “Sync WebDAV” + rclone + scripts

---

## 📌 Livrables
- App Next.js TSX responsive
- Auth admin (seed admin123) + change password
- Storage local + SQLite
- **WebDAV** `/dav` utilisable dans Finder
- Guide sync WebDAV (rclone) + scripts macOS/Windows/Linux
- Service systemd/pm2 config (sans Docker)
