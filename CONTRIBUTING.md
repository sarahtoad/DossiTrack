# Contribuer à DossiTrack

Merci de votre intérêt pour DossiTrack. Ce guide couvre l'installation, les conventions, les migrations et la checklist avant Pull Request.

## 1. Prérequis

- **Windows 10 / 11 (x64)** — cible de l'application de bureau.
- **Node.js récent** (Node 20+ recommandé) et npm.
- **Git**.
- Aucun serveur de base de données : SQLite est embarqué via `better-sqlite3`.

## 2. Installation

```bash
git clone <URL_DU_DEPOT>
cd dossitrack
npm install
cd backend && npm install
cd ../frontend && npm install
```

En développement, `backend/.env` contient localement :

```env
DATABASE_URL="file:./dev.db"
PORT=3000
```

Ce fichier est **ignoré par Git** : ne le commitez jamais.

Générez le client Prisma après installation ou modification du schéma :

```bash
cd backend
npx prisma generate
```

## 3. Lancer en développement

| Besoin | Commande | URL |
|---|---|---|
| Interface seule (proxy `/api` et `/uploads`) | `cd frontend && npm run dev` | `http://localhost:5173` |
| Serveur seul (`--watch`) | `cd backend && npm run dev` | `http://localhost:3000` |
| Application Electron complète | `npm start` | fenêtre native |

`npm start` est le mode le plus fidèle : Electron sélectionne un port libre (`3000`–`3005`), lance le serveur avec `APP_DATA_DIR=%APPDATA%\DossiTrack`, applique les migrations et affiche l'interface compilée.

## 4. Organisation du dépôt

```
├── main.js                    Processus principal Electron
├── package.json               Scripts + configuration electron-builder
├── backend/
│   ├── index.js               Serveur Express
│   ├── prisma/schema.prisma   Schéma (22 modèles, 16 énumérations)
│   ├── prisma/migrations/     12 migrations SQL
│   └── src/
│       ├── documentConfig.js  Validation des champs, valeurs, liens
│       ├── migrate.js         Exécutant de migrations au démarrage
│       ├── paths.js           Résolution des chemins de données
│       └── routes/            Routes REST par module
├── frontend/src/
│   ├── App.tsx                Routes
│   ├── components/            ui/, layout/, documents/
│   ├── pages/                 Écrans par module
│   ├── services/index.ts      Clients API
│   ├── types/index.ts         Types TypeScript
│   └── utils/constants.ts     Libellés et listes partagées
├── scripts/                   Build, icône, vérifications
├── docs/                      Guide de configuration, API, architecture
└── README.md                  Documentation principale
```

## 5. Conventions de code

### Backend

- CommonJS (`require` / `module.exports`), Express 5.
- Une route par fichier dans `backend/src/routes/` ; logique métier réutilisable dans `backend/src/` (ex. `documentConfig.js`).
- Erreurs métier via `httpError(status, message)` de `backend/src/references.js` ; jamais de `res.status(400).json(...)` dispersé sauf cas simple.
- Toute écriture multi-tables doit utiliser `prisma.$transaction`.
- Noms de champs Prisma en `camelCase`, tables SQL en `snake_case` via `@@map`.

### Frontend

- React + TypeScript strict, Vite, Tailwind CSS.
- Composants réutilisables dans `components/ui/` ; composants métier dans `components/documents/`.
- **Aucun appel `fetch` dans les pages** : ajouter la méthode dans `frontend/src/services/index.ts`.
- Types partagés dans `frontend/src/types/index.ts`, libellés dans `frontend/src/utils/constants.ts`.
- Formulaires métier avec `zod` + `react-hook-form` ; états de chargement/vide/erreur via `components/ui/states.tsx`.

### Langue et contenu

- L'interface et la documentation sont en **français**.
- N'introduisez aucune donnée, identifiant, logo ou référence spécifique à une organisation : DossiTrack est un projet générique et local.
- Aucun secret ni identifiant réel dans le code, les tests ou les captures.

## 6. Ajouter ou modifier une migration

> **Ne jamais éditer ni supprimer une migration déjà appliquée** : une base mise à jour ne rejouera pas une migration modifiée, et le checksum `_prisma_migrations` deviendrait incohérent.

1. Modifier `backend/prisma/schema.prisma`.
2. Générer la migration :
   ```bash
   cd backend
   npx prisma migrate dev --name description_courte
   ```
3. Vérifier que le SQL créé est compatible avec les données existantes (ajouter une colonne nullable ou avec valeur par défaut plutôt que `NOT NULL` sans défaut).
4. Régénérer le client : `npx prisma generate`.
5. Tester sur une base vide :
   ```bash
   node scripts/check-migrations.cjs
   ```
6. Mettre à jour `README.md` : nombre de tables/migrations et tableau des migrations.

## 7. Vérifications avant Pull Request

```bash
cd frontend && npm run build
cd ..
node scripts/check-migrations.cjs
```

Avant une livraison / release :

```bash
npm run verifier
```

| Commande | Ce qu'elle vérifie |
|---|---|
| `cd frontend && npm run build` | Typecheck TypeScript + build Vite |
| `cd frontend && npm run lint` | Règles ESLint (des erreurs `react-hooks/set-state-in-effect` préexistent sur les pages historiques) |
| `node scripts/check-migrations.cjs` | Les 12 migrations s'appliquent sur une base vide et sont idempotentes |
| `npm run verifier` | Migrations + icône + démarrage du paquet staging (smoke test) |

## 8. Pull Request

1. Créez une branche à partir de la branche principale : `git checkout -b feat/...` ou `fix/...`.
2. Commitez uniquement les fichiers sources : `.gitignore` exclut `node_modules/`, `dist/`, `build/app/`, `backend/dev.db`, `backend/.env`, `uploads/`, `*.log`.
3. Décrivez le **besoin**, le **comportement** et les **vérifications effectuées**.
4. Si le schéma change, joignez la migration et mentionnez l'impact sur les bases existantes.
5. Si l'interface change, joignez une capture ou décrivez le parcours utilisateur.

Modèles disponibles : `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/`.

## 9. Signaler un bug ou proposer une évolution

Utilisez les templates d'issues :

- `bug_report.md` : étapes de reproduction, comportement attendu/observé, version, OS, extrait de `logs/serveur.log`.
- `feature_request.md` : problème métier, proposition, impact sur les données existantes.

Pour les sujets de sécurité, voir [SECURITY.md](SECURITY.md).
