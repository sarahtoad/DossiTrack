# Architecture technique — DossiTrack

Ce document décrit l'organisation des processus, des fichiers et des données de DossiTrack.

## 1. Vue d'ensemble

```
┌──────────────────────────────────────────────────────────────┐
│  Electron (main.js)                                          │
│  - fenêtre Chromium                                           │
│  - choix d'un port libre sur 127.0.0.1                       │
│  - lance le serveur Node comme processus enfant              │
│  - journalise stdout/stderr dans logs/serveur.log            │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP local (127.0.0.1)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  Serveur Express (backend/index.js)                          │
│  - applique les migrations au démarrage                      │
│  - routes /api/* + fichiers statiques /uploads/*             │
│  - sert aussi le build React si présent                      │
└───────────────────────────┬──────────────────────────────────┘
                            │ Prisma / better-sqlite3
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  SQLite : <APP_DATA_DIR>\data\dev.db (WAL)                   │
│  Pièces jointes : <APP_DATA_DIR>\data\uploads\               │
└──────────────────────────────────────────────────────────────┘
```

L'interface React (`frontend/`) est compilée par Vite puis servie par Express en production. En développement, Vite tourne séparément sur `http://localhost:5173` et proxy `/api` vers le backend.

## 2. Processus principal (`main.js`)

| Responsabilité | Détail |
|---|---|
| Nom de l'application | `APP_NAME = "DossiTrack"` |
| Hôte | `127.0.0.1` uniquement |
| Ports candidats | `3000, 3001, 3002, 3003, 3004, 3005` (`APP_PORT` permet d'en imposer un) |
| Sélection du port | Test `net.createServer().listen()` sur chaque candidat |
| Dossier des données | `APP_DATA_DIR` ou `%APPDATA%\DossiTrack` |
| Dossier des journaux | `<APP_DATA_DIR>\logs\serveur.log` |
| Dossier serveur (dev) | `<racine>\backend` |
| Dossier serveur (packagé) | `<resourcesPath>\server` (ou `<resourcesPath>\app\server`) |
| Runtime (dev) | `APP_NODE` ou `node` dans le `PATH` |
| Runtime (packagé) | `<resourcesPath>\runtime\node.exe` |
| `app.setAppUserModelId` | `com.example.dossitrack` sur Windows |

Variables transmises au processus enfant :

| Variable | Valeur |
|---|---|
| `NODE_ENV` | `production` |
| `APP_DATA_DIR` | `%APPDATA%\DossiTrack` |
| `APP_PARENT_PID` | `process.pid` d'Electron |
| `DATABASE_URL` | `file:<APP_DATA_DIR>\data\dev.db` |
| `PORT` | Port choisi |

### Arrêt propre

- Toutes les 4 s, le serveur vérifie que `APP_PARENT_PID` existe encore (`process.kill(pid, 0)`). Si Electron est fermé, il s'arrête.
- Electron arrête aussi l'enfant sur `before-quit` / `will-quit` (`taskkill /f /t` sur Windows).
- `backend/index.js` écoute `SIGINT`, `SIGTERM`, `SIGHUP` et déconnecte Prisma avant de quitter.

## 3. Chemins des données (`backend/src/paths.js`)

| Cas | `dataDir()` | `uploadsDir()` |
|---|---|---|
| `APP_DATA_DIR` défini (Electron / packaging) | `<APP_DATA_DIR>` | `<APP_DATA_DIR>\data\uploads` |
| `DATABASE_URL` défini sans `APP_DATA_DIR` (dev local) | `<racine>\backend` | `<racine>\backend\uploads` |
| Aucun des deux | `%LOCALAPPDATA%\DossiTrack\data` | `<dataDir>\uploads` |

> En production, sauvegarder le dossier complet `%APPDATA%\DossiTrack\data` : il contient `dev.db` (+ `-wal`/`-shm` si l'app est ouverte) et `uploads\`.

## 4. Démarrage du serveur (`backend/index.js`)

1. `dotenv/config` charge `backend/.env` en développement.
2. `express.json({ limit: "25mb" })`, `cors()` et `/uploads` statique.
3. Montage des routeurs :

| Préfixe | Fichier |
|---|---|
| `/api/health` | inline |
| `/api/motifs` | `src/routes/motifs.js` |
| `/api/document-types` | `src/routes/document-types.js` (`router`) |
| `/api/champs` | `src/routes/document-types.js` (`champsRouter`) |
| `/api/relation-types` | `src/routes/document-types.js` (`relationsRouter`) |
| `/api/documents` | `src/routes/documents.js` |
| `/api/interventions` | `src/routes/interventions.js` |
| `/api/employes` | `src/routes/employes.js` |
| `/api/ordinateurs` | `src/routes/ordinateurs.js` |

4. Si un build frontend existe (`../web`, `../frontend/dist` ou `./dist`), il est servi avec fallback `index.html` pour les routes React.
5. `appliquerMigrations()` est appelé **avant** `app.listen()`.
6. Middleware d'erreur global : mappe `P2002`/`P2003`/`P2025` et `httpError(status, message)`.

## 5. Migrations (`backend/src/migrate.js`)

- Aucune dépendance à Prisma Migrate à l'exécution : un exécutant léger lit `backend/prisma/migrations/<nom>/migration.sql` dans l'ordre alphabétique.
- Table `_prisma_migrations` créée si absente (`id`, `checksum` SHA-256 du SQL, `migration_name`, `started_at`, `finished_at`, `logs`, `rolled_back_at`, `applied_steps_count`).
- Chaque migration est appliquée dans une transaction `BEGIN` / `COMMIT`, avec `ROLLBACK` en cas d'erreur.
- `PRAGMA journal_mode = WAL` et `PRAGMA foreign_keys = ON`.
- Idempotent : une migration déjà marquée `finished_at` n'est pas rejouée.
- `APP_MIGRATIONS_DIR` permet de surcharger le dossier des migrations.

Vérification : `node scripts/check-migrations.cjs` crée une base temporaire `dossitrack-migrate-*` dans `%TEMP%`, applique les 12 migrations, revérifie l'idempotence et contrôle quelques colonnes/index.

## 6. Frontend (`frontend/`)

| Élément | Technologie |
|---|---|
| Framework | React + TypeScript + Vite |
| Styles | Tailwind CSS |
| Routage | `react-router-dom` (`BrowserRouter`) |
| Icônes | `lucide-react` |
| Validation | `zod` + `react-hook-form` (formulaires métier) |
| Services | `frontend/src/services/index.ts` → `api` (fetch JSON / upload) |

Structure :

```
frontend/src/
├── App.tsx                 Routeurs (17 routes + redirect *)
├── types/index.ts          Tous les types TypeScript
├── utils/constants.ts      Divisions, statuts, libellés
├── components/
│   ├── layout/             AppLayout, PageHeader, navigation
│   ├── ui/                 Button, Card, Badge, Field, inputs, Modal, ConfirmDialog, states…
│   └── documents/          ChampControl (champs personnalisés)
├── services/index.ts       8 services API
└── pages/
    ├── Dashboard/
    ├── Documents/          Liste, détail, édition, création EB/DD/personnalisée, choix
    ├── Interventions/
    ├── Ordinateurs/
    ├── Employes/
    ├── Motifs/
    ├── Archives/
    └── Configuration/      Types, champs, relations
```

Les pages n'appellent jamais `fetch` directement : elles passent par les services.

## 7. Modèle de données configurable

Les cinq tables ajoutées par `20261002000000_configurable_documents` :

```
DocumentType ──< ChampDocument ──< ValeurChamp >── Document
      │                                              │
      ├──< RelationType >── LienDocument ────────────┘
      └──────────────────────────────────────────────┘
```

- `Document.idDocumentType` → `DocumentType` (`onDelete: SetNull`).
- `ChampDocument.idDocumentType` → `DocumentType` (`onDelete: Cascade`).
- `ValeurChamp.idChamp` → `ChampDocument` (`onDelete: Cascade`), `idDocument` → `Document` (`onDelete: Cascade`).
- `RelationType.idTypeSource` / `idTypeCible` → `DocumentType` (`onDelete: Cascade`).
- `LienDocument.idRelationType` → `RelationType` (`onDelete: Cascade`), `idDocumentSource` / `idDocumentCible` → `Document` (`onDelete: Cascade`).

Validation métier centralisée dans `backend/src/documentConfig.js` (`normaliserValeur`, `enregistrerValeurs`, `creerLien`) et utilisée par `src/routes/documents.js`.

## 8. Packaging (`scripts/build-app.js`, `package.json`)

`npm run dist` :

1. `npm run icon` génère `build/icon.png`.
2. `npm run stage` prépare `build/app/` :
   - backend (`server/`), runtime `node.exe`, migrations Prisma,
   - frontend compilé (`frontend/dist`),
   - `package.json` de production.
3. `electron-builder --win --x64` produit :
   - `dist\DossiTrack-Setup-1.0.0.exe` (NSIS),
   - `dist\DossiTrack-Portable-1.0.0.exe` (portable).

`npm run verifier` enchaîne `check-migrations.cjs`, `check-icon.js` et `check-staged.js` (smoke test sur `build/app` avec une base temporaire `dossitrack-smoke-*`).

## 9. Variables d'environnement

| Variable | Usage | Défaut |
|---|---|---|
| `DATABASE_URL` | Chemin SQLite (`file:...`) | `file:./dev.db` dans `backend/.env` |
| `PORT` | Port d'écoute du serveur | `3000` (ou port libre choisi par Electron) |
| `APP_DATA_DIR` | Racine des données applicatives | `%APPDATA%\DossiTrack` |
| `APP_PARENT_PID` | PID d'Electron pour l'arrêt propre | absent en dev |
| `APP_NODE` | Exécutable Node embarqué | `node` en dev |
| `APP_MIGRATIONS_DIR` | Dossier des migrations SQL | `backend/prisma/migrations` |
