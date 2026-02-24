<p align="center">
  <img src="https://img.shields.io/badge/Drive-SPBoucher-0078D4?style=for-the-badge&logo=files&logoColor=white" alt="Drive SPBoucher" />
</p>

<h1 align="center">Drive SPBoucher</h1>

<p align="center">
  <strong>Drive personnel moderne, auto-hebergé, mobile-first, avec WebDAV et gestionnaire de mots de passe intégré.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-blue?style=flat-square" alt="Version" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/platform-macOS%20%7C%20Linux%20%7C%20Windows-lightgrey?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/status-active-success?style=flat-square" alt="Status" />
</p>

---

## Badges & Métriques

### Tech Stack

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/TailwindCSS-4.0-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="TailwindCSS" />
  <img src="https://img.shields.io/badge/Prisma-6.4-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma" />
  <img src="https://img.shields.io/badge/SQLite-3-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

### Qualité & Sécurité

<p align="center">
  <img src="https://img.shields.io/badge/auth-bcrypt%20%2B%20JWT-orange?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="Auth" />
  <img src="https://img.shields.io/badge/cookies-HttpOnly%20%2B%20Secure-red?style=flat-square&logo=cookiecutter&logoColor=white" alt="Cookies" />
  <img src="https://img.shields.io/badge/encryption-AES--GCM%20%2B%20PBKDF2-critical?style=flat-square&logo=letsencrypt&logoColor=white" alt="Encryption" />
  <img src="https://img.shields.io/badge/WebDAV-RFC%204918-blueviolet?style=flat-square" alt="WebDAV" />
  <img src="https://img.shields.io/badge/rate%20limit-login%20%2B%20backoff-yellow?style=flat-square" alt="Rate Limit" />
</p>

### Métriques du Projet

<p align="center">
  <img src="https://img.shields.io/badge/lignes%20de%20code-14%2C558-informational?style=flat-square" alt="LOC" />
  <img src="https://img.shields.io/badge/composants%20React-27-blue?style=flat-square&logo=react" alt="Components" />
  <img src="https://img.shields.io/badge/routes%20API-30%2B-green?style=flat-square" alt="API Routes" />
  <img src="https://img.shields.io/badge/modèles%20Prisma-17-purple?style=flat-square&logo=prisma" alt="Prisma Models" />
  <img src="https://img.shields.io/badge/endpoints%20WebDAV-7-blueviolet?style=flat-square" alt="WebDAV Endpoints" />
</p>

### Fonctionnalités

<p align="center">
  <img src="https://img.shields.io/badge/✅-Upload%20Multi--fichiers-success?style=flat-square" alt="Upload" />
  <img src="https://img.shields.io/badge/✅-Chunked%20Upload-success?style=flat-square" alt="Chunked" />
  <img src="https://img.shields.io/badge/✅-Drag%20%26%20Drop-success?style=flat-square" alt="DnD" />
  <img src="https://img.shields.io/badge/✅-Preview%20Fichiers-success?style=flat-square" alt="Preview" />
  <img src="https://img.shields.io/badge/✅-Recherche%20Sémantique-success?style=flat-square" alt="Search" />
  <img src="https://img.shields.io/badge/✅-Corbeille-success?style=flat-square" alt="Trash" />
  <img src="https://img.shields.io/badge/✅-Versioning-success?style=flat-square" alt="Versioning" />
  <img src="https://img.shields.io/badge/✅-Favoris-success?style=flat-square" alt="Favorites" />
  <img src="https://img.shields.io/badge/✅-Labels%20%2F%20Tags-success?style=flat-square" alt="Labels" />
  <img src="https://img.shields.io/badge/✅-WebDAV%20Finder-success?style=flat-square" alt="WebDAV" />
  <img src="https://img.shields.io/badge/✅-Password%20Vault-success?style=flat-square" alt="Vault" />
  <img src="https://img.shields.io/badge/✅-Thèmes%20%2F%20Dark%20Mode-success?style=flat-square" alt="Themes" />
  <img src="https://img.shields.io/badge/✅-Mobile--First-success?style=flat-square" alt="Mobile" />
</p>

---

## Table des matières

- [Apercu](#apercu)
- [Fonctionnalités](#fonctionnalités-détaillées)
- [Architecture](#architecture)
- [Installation](#installation)
- [Configuration](#configuration)
- [Utilisation](#utilisation)
- [WebDAV & Finder](#webdav--finder)
- [Synchronisation Multi-Ordinateurs](#synchronisation-multi-ordinateurs)
- [Password Vault](#password-vault)
- [API Reference](#api-reference)
- [Déploiement Production](#déploiement-production)
- [Auteurs](#auteurs)
- [Licence](#licence)

---

## Apercu

**Drive SPBoucher** est un drive personnel auto-hébergé concu comme alternative privée à Google Drive et Dropbox. Il offre une interface web moderne et responsive, un serveur WebDAV compatible Finder/Explorer, un gestionnaire de mots de passe chiffré (Vault), et une recherche sémantique alimentée par l'IA.

### Pourquoi ce projet ?

| Problème | Solution |
|----------|----------|
| Google Drive / Dropbox collectent vos données | **100% auto-hébergé**, vos fichiers restent chez vous |
| Pas d'accès natif depuis Finder | **WebDAV intégré** : `⌘K` → `davs://votre-domaine/dav` |
| Pas de gestionnaire de mots de passe intégré | **Vault chiffré AES-GCM** avec import/export |
| Recherche basique (nom seulement) | **Recherche sémantique** avec embeddings ML |
| Interface pas adaptée au mobile | **Mobile-first** avec bottom nav et gestures |

---

## Fonctionnalités détaillées

### Gestion de fichiers

| Fonctionnalité | Description | Status |
|---|---|---|
| Navigation arborescente | Sidebar avec arbre de dossiers expandable | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Breadcrumbs | Navigation par fil d'Ariane | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Vue liste / grille | Basculer entre vue tableau et grille de vignettes | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Tri multi-critères | Nom, date, taille, type (asc/desc) | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Upload multi-fichiers | Upload simultané de plusieurs fichiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Chunked upload | Upload par morceaux (5-10 MB) avec reprise | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Drag & Drop | Glisser-déposer des fichiers dans la zone d'upload | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Création de dossiers | Créer de nouveaux dossiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Renommer | Renommer fichiers et dossiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Déplacer | Déplacer vers un autre dossier | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Copier | Dupliquer fichiers et dossiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Corbeille | Soft delete avec restauration possible | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Favoris | Marquer fichiers/dossiers comme favoris | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Labels / Tags | Organiser avec des étiquettes colorées | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Versioning | Historique des versions de chaque fichier | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Download ZIP | Télécharger un dossier entier en ZIP | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |

### Preview de fichiers

| Type | Formats supportés | Status |
|---|---|---|
| Images | JPG, PNG, GIF, SVG, WebP, BMP, ICO | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| PDF | Rendu natif avec pdf.js | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Vidéo | MP4, WebM, OGG (streaming Range) | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Audio | MP3, WAV, OGG, FLAC | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Code | Coloration syntaxique (Monaco Editor) | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Markdown | Rendu riche avec sanitization | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Office | DOCX, XLSX (conversion HTML) | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Texte | TXT, CSV, JSON, XML, YAML | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |

### Recherche

| Fonctionnalité | Description | Status |
|---|---|---|
| Recherche par nom | Recherche instantanée dans les noms de fichiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Recherche full-text | Indexation du contenu des fichiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Recherche sémantique | Embeddings ML (all-MiniLM-L6-v2) via HuggingFace | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Filtres | Par type de fichier, labels, favoris | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |

---

## Architecture

```
drive-spboucher/
├── prisma/
│   ├── schema.prisma          # 17 modèles de données
│   └── seed.ts                # Seed admin (bcrypt)
├── scripts/
│   ├── install-systemd-service.sh
│   ├── macos-launchagent-sync.plist
│   ├── linux-systemd-timer.service
│   ├── linux-systemd-timer.timer
│   └── windows-sync-task.xml
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/          # Login, Logout, Change Password, Me
│   │   │   ├── files/         # Download, Preview, Render, Versions
│   │   │   ├── labels/        # CRUD Labels
│   │   │   ├── nodes/         # CRUD Fichiers/Dossiers
│   │   │   ├── preferences/   # User Preferences
│   │   │   ├── search/        # Fulltext + Semantic + Reindex
│   │   │   ├── share/         # Liens de partage
│   │   │   ├── tree/          # Arbre de navigation
│   │   │   ├── upload/        # Simple + Chunked Upload
│   │   │   └── vault/         # Password Manager API
│   │   ├── drive/             # Pages Drive (fichiers, trash, recent, favorites, settings)
│   │   ├── login/             # Page Login
│   │   └── vault/             # Pages Password Vault
│   ├── components/            # 27 composants React
│   │   ├── vault/             # Composants Vault (8)
│   │   └── ...                # Composants Drive (19)
│   └── lib/
│       ├── auth.ts            # JWT + bcrypt
│       ├── db.ts              # Client Prisma
│       ├── storage.ts         # Filesystem storage
│       ├── webdav.ts          # Serveur WebDAV
│       ├── audit.ts           # Journal d'audit
│       ├── chunker.ts         # Text chunking pour indexation
│       ├── embedder.ts        # Embeddings ML
│       ├── extractor.ts       # Extraction de texte
│       ├── indexing.ts        # Pipeline d'indexation
│       ├── worker.ts          # Worker d'indexation background
│       ├── utils.ts           # Utilitaires
│       ├── theme.ts           # Gestion des thèmes
│       └── store/
│           ├── preferences.ts # Store Zustand preferences
│           └── vault.ts       # Store Zustand vault
├── server.ts                  # Serveur HTTP custom (WebDAV + Next.js)
├── next.config.ts
├── package.json
└── CLAUDE.md
```

### Diagramme de flux

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Browser    │────▶│   Next.js    │────▶│   SQLite     │
│  (React 19)  │◀────│  App Router  │◀────│  (Prisma)    │
└──────────────┘     └──────┬───────┘     └──────────────┘
                            │
┌──────────────┐     ┌──────▼───────┐     ┌──────────────┐
│    Finder    │────▶│   WebDAV     │────▶│  Filesystem  │
│   (⌘K)      │◀────│  /dav        │◀────│   Storage    │
└──────────────┘     └──────────────┘     └──────────────┘
                                                │
┌──────────────┐     ┌──────────────┐           │
│   rclone     │────▶│   WebDAV     │───────────┘
│   (sync)     │◀────│   Client     │
└──────────────┘     └──────────────┘
```

---

## Installation

### Pré-requis

| Outil | Version | Requis |
|-------|---------|--------|
| ![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white) | >= 18.0.0 | Oui |
| ![npm](https://img.shields.io/badge/npm-9%2B-CB3837?style=flat-square&logo=npm&logoColor=white) | >= 9.0.0 | Oui |
| ![Git](https://img.shields.io/badge/Git-2%2B-F05032?style=flat-square&logo=git&logoColor=white) | >= 2.0 | Oui |

### Étapes

```bash
# 1. Cloner le repo
git clone https://github.com/simonpierreboucher02/drive-spboucher.git
cd drive-spboucher

# 2. Installer les dépendances
npm install

# 3. Configurer les variables d'environnement
cp .env.example .env
# Éditer .env avec vos valeurs

# 4. Initialiser la base de données
npx prisma db push
npm run db:seed

# 5. Lancer en développement
npm run dev
```

L'application sera accessible sur `http://localhost:3000`.

---

## Configuration

### Variables d'environnement

| Variable | Description | Défaut |
|----------|-------------|--------|
| `APP_ADMIN_USER` | Nom d'utilisateur admin | `admin` |
| `APP_ADMIN_PASSWORD_DEFAULT` | Mot de passe initial (seed) | `admin123` |
| `APP_JWT_SECRET` | Secret JWT (générer aléatoirement) | — |
| `DATABASE_URL` | Chemin SQLite | `file:./dev.db` |
| `STORAGE_ROOT` | Répertoire de stockage des fichiers | `./drive-data/storage` |
| `BASE_URL` | URL publique de l'application | `http://localhost:3000` |
| `WEBDAV_PATH` | Chemin du endpoint WebDAV | `/dav` |
| `PORT` | Port du serveur | `3000` |

> **Sécurité** : changez impérativement `APP_JWT_SECRET` et le mot de passe admin en production.

---

## Utilisation

### Connexion

- **URL** : `http://localhost:3000/login`
- **Identifiants par défaut** : `admin` / `admin123`
- Changez le mot de passe immédiatement dans **Réglages**

### Interface Drive

| Action | Desktop | Mobile |
|--------|---------|--------|
| Naviguer | Sidebar + arbre de dossiers | Bottom navigation + drawer |
| Upload | Drag & Drop ou bouton | Bouton upload |
| Preview | Clic sur le fichier | Tap sur le fichier |
| Actions | Clic droit (context menu) | Long press |
| Détails | Panneau latéral droit | Bottom sheet |

### Raccourcis

| Section | Description |
|---------|-------------|
| **Fichiers** | Navigation principale, upload, gestion |
| **Récents** | Fichiers récemment modifiés |
| **Favoris** | Fichiers et dossiers marqués |
| **Corbeille** | Fichiers supprimés (restauration possible) |
| **Réglages** | Thème, mot de passe, préférences |
| **Vault** | Gestionnaire de mots de passe |

---

## WebDAV & Finder

### Connexion depuis Finder (macOS)

1. Ouvrir Finder
2. `⌘K` (Connecter au serveur)
3. Entrer : `http://localhost:3000/dav` (ou `davs://votre-domaine.com/dav` en prod)
4. Identifiants : `admin` / votre mot de passe

### Opérations WebDAV supportées

| Méthode | Opération | Status |
|---------|-----------|--------|
| `PROPFIND` | Lister fichiers/dossiers | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| `GET` | Télécharger un fichier | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| `PUT` | Uploader un fichier | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| `MKCOL` | Créer un dossier | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| `MOVE` | Déplacer/renommer | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| `COPY` | Copier | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| `DELETE` | Supprimer | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |

---

## Synchronisation Multi-Ordinateurs

Utilisez **rclone** avec le backend WebDAV pour synchroniser vos fichiers entre plusieurs machines.

### Configuration rclone

```bash
# Configurer le remote
rclone config create drivewebdav webdav \
  url=https://votre-domaine.com/dav \
  vendor=other \
  user=admin \
  pass=$(rclone obscure votre-mot-de-passe)

# Synchroniser
rclone sync ~/MonDossierLocal drivewebdav:/ --progress

# Sync bidirectionnel
rclone bisync ~/MonDossierLocal drivewebdav:/ --progress
```

### Scripts de synchronisation automatique

| Plateforme | Script | Fréquence |
|------------|--------|-----------|
| ![macOS](https://img.shields.io/badge/macOS-LaunchAgent-black?style=flat-square&logo=apple&logoColor=white) | `scripts/macos-launchagent-sync.plist` | Toutes les 5 min |
| ![Linux](https://img.shields.io/badge/Linux-systemd%20timer-FCC624?style=flat-square&logo=linux&logoColor=black) | `scripts/linux-systemd-timer.*` | Toutes les 5 min |
| ![Windows](https://img.shields.io/badge/Windows-Task%20Scheduler-0078D6?style=flat-square&logo=windows&logoColor=white) | `scripts/windows-sync-task.xml` | Toutes les 5 min |

---

## Password Vault

Le **Vault** est un gestionnaire de mots de passe chiffré intégré au drive.

### Sécurité du Vault

| Composant | Technologie |
|-----------|-------------|
| Dérivation de clé | PBKDF2 (600 000 itérations) |
| Chiffrement | AES-256-GCM |
| Stockage | Chiffré cote serveur, déchiffré cote client |
| Auto-lock | Verrouillage automatique après inactivité |

### Fonctionnalités Vault

| Fonctionnalité | Status |
|---|---|
| Stockage de logins (user/pass/url/notes) | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Générateur de mots de passe | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Dossiers organisationnels | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Favoris | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Corbeille avec restauration | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Historique des modifications | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Import / Export | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |
| Rotation du mot de passe maître | ![done](https://img.shields.io/badge/-done-success?style=flat-square) |

---

## API Reference

### Authentification

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/api/auth/login` | Connexion |
| `POST` | `/api/auth/logout` | Déconnexion |
| `POST` | `/api/auth/change-password` | Changer le mot de passe |
| `GET` | `/api/auth/me` | Info utilisateur courant |

### Fichiers & Dossiers

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/nodes?parentId=...` | Lister les fichiers d'un dossier |
| `POST` | `/api/nodes/folder` | Créer un dossier |
| `PATCH` | `/api/nodes/:id` | Modifier (renommer, favori, tags) |
| `POST` | `/api/nodes/:id/move` | Déplacer |
| `POST` | `/api/nodes/:id/copy` | Copier |
| `POST` | `/api/nodes/:id/trash` | Mettre à la corbeille |
| `POST` | `/api/nodes/:id/restore` | Restaurer |
| `DELETE` | `/api/nodes/:id` | Supprimer définitivement |

### Upload

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `POST` | `/api/upload/simple` | Upload simple (petit fichier) |
| `POST` | `/api/upload/init` | Initier un upload chunked |
| `PUT` | `/api/upload/:id/chunk?index=i` | Envoyer un chunk |
| `POST` | `/api/upload/:id/complete` | Finaliser l'upload |

### Fichiers (Preview & Download)

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/files/:id/download` | Télécharger |
| `GET` | `/api/files/:id/preview` | Preview (streaming) |
| `GET` | `/api/files/:id/render` | Rendu HTML (Office, Markdown) |
| `GET` | `/api/files/:id/content` | Contenu brut |
| `GET` | `/api/files/:id/versions` | Historique des versions |
| `POST` | `/api/files/:id/versions/:vid/restore` | Restaurer une version |

### Recherche

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/search?q=...` | Recherche par nom |
| `POST` | `/api/search/semantic` | Recherche sémantique |
| `POST` | `/api/search/reindex` | Re-indexation complète |

### Labels

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/labels` | Lister les labels |
| `POST` | `/api/labels` | Créer un label |
| `PATCH` | `/api/labels/:id` | Modifier un label |
| `DELETE` | `/api/labels/:id` | Supprimer un label |

### Vault

| Méthode | Endpoint | Description |
|---------|----------|-------------|
| `GET` | `/api/vault/config` | Config du vault |
| `POST` | `/api/vault/setup` | Initialiser le vault |
| `POST` | `/api/vault/verify` | Vérifier le mot de passe maître |
| `POST` | `/api/vault/rotate` | Rotation du mot de passe maître |
| `GET/POST` | `/api/vault/items` | CRUD items |
| `GET/POST` | `/api/vault/folders` | CRUD dossiers vault |
| `GET` | `/api/vault/export` | Exporter le vault |
| `POST` | `/api/vault/import` | Importer dans le vault |

---

## Déploiement Production

### Avec systemd (Linux)

```bash
# Installer le service
sudo bash scripts/install-systemd-service.sh

# Le service sera accessible via le reverse proxy
```

### Avec pm2

```bash
# Installer pm2
npm install -g pm2

# Lancer l'application
pm2 start server.ts --interpreter tsx --name drive-spboucher

# Sauvegarder et activer au démarrage
pm2 save
pm2 startup
```

### Reverse Proxy (Nginx)

```nginx
server {
    listen 443 ssl;
    server_name votre-domaine.com;

    ssl_certificate     /etc/letsencrypt/live/votre-domaine.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/votre-domaine.com/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }

    # WebDAV nécessite des méthodes supplémentaires
    location /dav {
        proxy_pass http://127.0.0.1:3000/dav;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_pass_request_headers on;

        # WebDAV methods
        proxy_method $request_method;
        client_max_body_size 10G;
    }
}
```

---

## Auteurs

<table>
  <tr>
    <td align="center">
      <strong>Simon-Pierre Boucher</strong><br/>
      <sub>Créateur & Développeur principal</sub><br/><br/>
      <a href="mailto:spbou4@protonmail.com">
        <img src="https://img.shields.io/badge/Email-spbou4%40protonmail.com-8B89CC?style=flat-square&logo=protonmail&logoColor=white" alt="Email" />
      </a><br/>
      <a href="https://www.spboucher.ai">
        <img src="https://img.shields.io/badge/Web-www.spboucher.ai-00C7B7?style=flat-square&logo=google-chrome&logoColor=white" alt="Website" />
      </a><br/>
      <a href="https://github.com/simonpierreboucher02">
        <img src="https://img.shields.io/badge/GitHub-simonpierreboucher02-181717?style=flat-square&logo=github&logoColor=white" alt="GitHub" />
      </a>
    </td>
    <td align="center">
      <strong>Claude (Anthropic)</strong><br/>
      <sub>Assistant IA — Architecture & Code</sub><br/><br/>
      <a href="https://claude.ai">
        <img src="https://img.shields.io/badge/Claude-Opus%204.6-D97706?style=flat-square&logo=anthropic&logoColor=white" alt="Claude" />
      </a><br/>
      <a href="https://anthropic.com">
        <img src="https://img.shields.io/badge/Anthropic-anthropic.com-191919?style=flat-square&logo=anthropic&logoColor=white" alt="Anthropic" />
      </a><br/>
      <a href="https://docs.anthropic.com">
        <img src="https://img.shields.io/badge/Docs-docs.anthropic.com-blue?style=flat-square&logo=readthedocs&logoColor=white" alt="Docs" />
      </a>
    </td>
  </tr>
</table>

---

## Licence

<p align="center">
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT License" />
</p>

Ce projet est sous licence [MIT](LICENSE). Vous êtes libre de l'utiliser, le modifier et le distribuer.

---

<p align="center">
  <sub>Construit avec ❤️ par <a href="https://www.spboucher.ai">Simon-Pierre Boucher</a> & <a href="https://claude.ai">Claude (Anthropic)</a></sub>
</p>
