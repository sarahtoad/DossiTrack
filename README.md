# DossiTrack

Application de bureau Windows pour la gestion documentaire, les interventions techniques et le suivi du parc informatique.

> Données 100 % locales (SQLite) — aucune connexion Internet, aucun serveur à installer, aucune base de données externe.

![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-2563eb)
![Version](https://img.shields.io/badge/version-1.0.0-0f766e)
![License](https://img.shields.io/badge/license-MIT-475569)
![Electron](https://img.shields.io/badge/Electron-44-47848f)
![React](https://img.shields.io/badge/React-19-149eca)
![Prisma](https://img.shields.io/badge/Prisma-7-2d3748)

## Sommaire

- [Aperçu](#aperçu)
- [Fonctionnalités](#1-ce-que-fait-lapplication)
- [Installation](#3-installation)
- [Démarrage rapide](#4-premiers-pas-avec-lapplication)
- [Données et sauvegarde](#5-où-sont-mes-données-)
- [Configuration des documents](#configuration-des-documents)
- [Développement](#7-lancer-en-développement)
- [Build & distribution](#8-construire-les-exécutables)
- [Architecture](#11-architecture-technique)
- [Base de données](#12-la-base-de-données)
- [API](#13-lapi)
- [Dépannage](#16-dépannage)
- [Contribution](#contribution)
- [Sécurité](#sécurité)
- [Licence](#licence)

### Documentation complémentaire

- [Guide de configuration des documents](docs/CONFIGURATION_GUIDE.md) — types, champs, relations, validation et exemples pas à pas.
- [Référence de l'API REST](docs/API.md) — endpoints, payloads, codes d'erreur et exemples `curl`.
- [Architecture technique](docs/ARCHITECTURE.md) — processus Electron/Express, chemins, migrations, packaging.
- [Guide de contribution](CONTRIBUTING.md) · [Historique des versions](CHANGELOG.md) · [Politique de sécurité](SECURITY.md) · [Licence MIT](LICENSE)

## Aperçu

DossiTrack remplace les fichiers Excel et les dossiers papier pour :

- les **états de besoin** et **demandes de domaine** ;
- les **fiches d'intervention** et de **formatage** ;
- l'**inventaire des ordinateurs** et les **affectations** ;
- le **fichier du personnel** et les **motifs** ;
- des **types de documents personnalisés** (champs + relations configurables).

| Élément | Détail |
|---|---|
| **Version** | 1.0.0 |
| **Plateforme** | Windows 10 / 11 (x64) |
| **Base de données** | SQLite (fichier unique, 22 tables, 12 migrations) |
| **Installateur** | `dist\DossiTrack-Setup-1.0.0.exe` |
| **Portable** | `dist\DossiTrack-Portable-1.0.0.exe` |
| **Licence** | [MIT](LICENSE) |

> **Captures d'écran :** ajoutez vos captures dans `docs/screenshots/` (tableau de bord, documents, configuration, fiche d'intervention) et référencez-les ici.

## 1. Ce que fait l'application

Six modules métier, chacun avec son cycle complet : création → traitement → archivage. Un tableau de bord les résume en un coup d'œil.

### Tableau de bord

Vue d'ensemble avec 9 compteurs : nombre de documents, arrivées, départs, en cours, traités, refusés, documents urgents, interventions en cours, ordinateurs en service. Chaque compteur est un lien : il ouvre la liste correspondante déjà filtrée.

### Documents

Le cœur de l'application. Un **document** est une trace écrite avec une référence unique, une version et un statut.

Deux types de documents possibles :

- **État de besoin** — une demande de matériel ou de service formulée par un utilisateur, appuyée sur un motif. Elle peut contenir plusieurs lignes de besoins et une ou plusieurs pièces jointes.
- **Demande de domaine** — une demande de création ou de changement de compte informatique (poste de garde, domaine), avec visa du secteur et signature du demandeur.

Trois statuts possibles, du début à la fin :

| Statut | Signification |
|---|---|
| `EN_COURS` | Le document est reçu, il attend d'être traité |
| `TRAITER` | Le document a été traité et validé |
| `REFUSER` | Le document a été refusé |

Chaque document peut porter des pièces jointes (état de besoin, demande de domaine, fiche d'intervention, fiche de formatage, décharge, facture, autre).

En complément des deux modules spécialisés, **DossiTrack permet de définir ses propres types de documents**, avec des champs personnalisés (texte, texte long, nombre, date, oui/non, liste de valeurs) et des relations configurables entre types (unidirectionnelles ou bidirectionnelles, 1 lien max ou liens multiples). Voir la section « Configuration des documents » ci-dessous.

### Interventions

Une **fiche d'intervention** décrit une intervention technique sur un poste ou un matériel. Elle est **toujours rattachée à un état de besoin** : c'est la demande qui justifie l'intervention.

Elle décrit le contexte (qui signale, pour quelle structure, dans quelle division, quel poste, quelle marque/modèle, quel numéro de série), le défaut signalé et le défaut constaté, la liste des tâches effectuées, le nom de l'intervenant, et trois cases de validation : matériel testé et en état de marche, matériel envoyé par la suite de maintenance, matériel reçu par l'utilisateur.

Elle peut porter trois signatures : intervenant, utilisateur, chef de département maintenance.

### Formatage

Le **formatage** est la réinstallation complète d'un poste. Il peut être lié à une intervention ou être déclaré directement.

C'est le formulaire le plus complet de l'application : cause du formatage, caractéristiques techniques (processeur, RAM, disque SSD, partition, OS installé, licence, antivirus), état du réseau (connecté ou non, mode de connexion : utilisateur ou local), application réinstallée et sa licence, données sauvegardées, date d'entrée et date de sortie du poste, et trois signatures (RSSI, intervenant, utilisateur).

### Ordinateurs

L'inventaire du parc : numéro d'inventaire, numéro de série, marque, modèle, processeur, RAM, stockage, système d'exploitation, adresses MAC et IP, domaine, statut et observations.

Cinq statuts : en service, en panne, en stock, réformé, perdu.

Un ordinateur peut avoir **plusieurs stockages** enregistrés (disque principal, disque de données, disque externe de sauvegarde…). Il peut aussi être **affecté** à un employé, avec une date de début, une date de fin et une observation.

### Employés

Le fichier du personnel : nom, prénom, poste, division, structure, service, numéro de poste, téléphone, email. C'est la source de vérité utilisée par les documents, les interventions, les formatages et les affectations.

### Motifs

La liste des motifs qui justifient un état de besoin. Un motif actif ou inactif. Un motif déjà utilisé par un état de besoin ne peut pas être supprimé — il faut le désactiver.

### Archives

Tous les documents traités, regroupés et consultables, sans distinction de statut.

### Configuration des documents

Le menu `Configuration` permet de créer et gérer sans code :

- **Types de documents** : nom, code, description, couleur, activation.
- **Champs personnalisés** par type : libellé, clé générée automatiquement, type de valeur, liste d'options, caractère obligatoire, ordre d'affichage.
- **Relations entre types** : type source, type cible, libellé, sens (unidirectionnel ou bidirectionnel), cardinalité (un seul lien ou plusieurs).

Un type inactif ne peut plus être utilisé pour créer de nouveaux documents ; les documents existants restent consultables. Supprimer un type détache ses documents (ils deviennent « sans type ») et efface ses champs et valeurs : pour conserver l'historique, préférez désactiver le type.

Pour créer un document personnalisé : `Nouveau document` → `Document personnalisé`, ou directement `Document personnalisé` dans la barre latérale. Les champs et les liens sont également modifiables depuis la fiche du document.

---

## 2. Vue d'ensemble en 30 secondes

L'application est composée de trois morceaux qui travaillent ensemble :

```
┌─────────────────────────────────────────────────────┐
│  Fenêtre de l'application (Electron)                │
│                                                     │
│   Affiche l'interface React comme un navigateur    │
└───────────────────────┬─────────────────────────────┘
                        │  http://127.0.0.1:3000
                        ▼
┌─────────────────────────────────────────────────────┐
│  Petit serveur web (Express + Node)                  │
│                                                     │
│   Reçoit les requêtes, applique les règles,         │
│   enregistre les fichiers, répond en JSON           │
└───────────────────────┬─────────────────────────────┘
                        │  fichier SQLite
                        ▼
┌─────────────────────────────────────────────────────┐
│  Base de données (SQLite)                            │
│                                                     │
│   Un seul fichier : 22 tables                        │
│   Aucun serveur de base de données à installer      │
└─────────────────────────────────────────────────────┘
```

**Pourquoi c'est construit comme ça ?** Parce que l'utilisateur ne doit avoir à installer **rien** sur son PC. Un double-clic sur l'installateur, et l'application fonctionne — pas de serveur à configurer, pas de base de données à créer, pas de connexion Internet requise.

---

## 3. Installation

### 3.1. Installer sur un PC Windows (utilisateur final)

Aucune compétence technique n'est requise. Deux fichiers sont proposés sur la page [Releases](https://github.com/sarahtoad/DossiTrack/releases) du dépôt :

| Fichier | À choisir quand… | Comportement |
|---|---|---|
| [`DossiTrack-Setup-1.0.0.exe`](sha256:5bf0d61d785a431d6f3e671b46a53bcba083a1b2fef80f721783d3bca400045a) | **Recommandé** : installation classique | Assistant d'installation, raccourcis **Bureau** et **Menu Démarrer** (`DossiTrack`), désinstallation depuis « Ajouter ou supprimer des programmes » |
| [`DossiTrack-Portable-1.0.0.exe`](sha256:43358ef1be969b5b0ba12119b285c426c9957f7aae45aec46dfc2a4ae1fd3a9d) | Pas de droit d'installation, usage sur clé USB | Aucune installation : on double-clique directement sur l'exécutable |

> **Si la page Releases ne propose pas encore de fichier :** l'application n'a pas encore été publiée. Compilez l'installateur depuis les sources (voir [§ 8](#8-construire-les-exécutables)), puis utilisez le fichier `dist\DossiTrack-Setup-1.0.0.exe` en suivant la procédure ci-dessous.

#### Procédure avec l'installateur (`DossiTrack-Setup-*.exe`)

1. Téléchargez `DossiTrack-Setup-1.0.0.exe` depuis la dernière release GitHub.
2. Double-cliquez sur le fichier.
3. Si Windows affiche **« Windows a protégé votre PC »** (application non signée) : cliquez sur **« Plus d'informations »** puis **« Exécuter quand même »**.
4. Dans l'assistant :
   - choisissez le dossier d'installation (par défaut `%LOCALAPPDATA%\Programs\DossiTrack`) ;
   - laissez les raccourcis **Bureau** et **Menu Démarrer** activés ;
   - cliquez sur **Installer**, puis **Terminer**.
5. Lancez **DossiTrack** depuis le Bureau ou le menu Démarrer.

Au premier démarrage, les **12 migrations** sont appliquées automatiquement et le dossier de données est créé dans `%APPDATA%\DossiTrack\data`. Aucun serveur, ni compte, ni connexion Internet n'est nécessaire.

#### Procédure avec la version portable (`DossiTrack-Portable-*.exe`)

1. Téléchargez `DossiTrack-Portable-1.0.0.exe` et copiez-le où vous voulez (ex. clé USB).
2. Double-cliquez pour lancer : aucune installation, aucun assistant.
3. **Attention :** la version portable emporte le *programme*, pas les *données*. Celles-ci restent dans `%APPDATA%\DossiTrack\data` du poste utilisé (voir [§ 5](#5-où-sont-mes-données-)).

#### Tester sans installer (développement / vérification)

Si vous utilisez `npm run dist:rapide`, le dossier `dist\win-unpacked\` contient `DossiTrack.exe`, directement exécutable sans installation. Ce mode sert à **vérifier le paquet** : il ne remplace pas l'installateur pour distribuer l'application.

#### Réinstaller, désinstaller, mettre à jour

- **Réinstallation / mise à jour :** fermez DossiTrack, puis relancez le nouvel installateur par-dessus l'ancien. Les données sont conservées et les nouvelles migrations s'appliquent au démarrage.
- **Désinstallation :** via « Ajouter ou supprimer des programmes » → **DossiTrack** → *Désinstaller*. `deleteAppDataOnUninstall: false` : **les données ne sont pas supprimées** (`%APPDATA%\DossiTrack` reste intact). Pour effacer complètement l'application et vos données, supprimez manuellement `%APPDATA%\DossiTrack` après désinstallation.

### 3.2. Installer depuis les sources (développeur)

Prérequis : **Windows 10 / 11 (x64)**, **Node.js récent (20+, validé avec Node 26)** et npm.

```bash
git clone <URL_DU_DEPOT>
cd dossitrack
npm install                                   # dépendances Electron / electron-builder
cd backend  && npm install && npx prisma generate
cd ../frontend && npm install
cd ..
npm start                                     # lance l'application de bureau complète
```

Pour obtenir les exécutables installables à partir de ce checkout :

```bash
npm run verifier    # contrôle migrations, icône et démarrage du paquet
npm run dist        # génère dist\DossiTrack-Setup-1.0.0.exe et dist\DossiTrack-Portable-1.0.0.exe
```

---

## 4. Premiers pas avec l'application

Ordre recommandé le premier jour d'utilisation :

1. **Motifs** → créer les motifs (informatique, panne, matériel, changement de poste, fichier Excel, autre).
2. **Employés** → créer les fiches des personnes qui demanderont du matériel.
3. **Ordinateurs** → enregistrer le parc existant (numéro de série obligatoire, numéro d'inventaire facultatif).
4. **Documents** → traiter les demandes au fur et à mesure.

> Un **motif** et un **employé** doivent exister avant de créer un état de besoin.

---

## 5. Où sont mes données ?

Toutes les données sont stockées dans un seul dossier, caché dans le profil Windows de l'utilisateur :

```
C:\Users\<votre-nom>\AppData\Roaming\DossiTrack\
├── data\
│   ├── dev.db            ← la base de données complète
│   └── uploads\          ← les pièces jointes
└── logs\
    └── serveur.log       ← journal technique du serveur
```

### Sauvegarder ses données

Copier le dossier `%APPDATA%\DossiTrack\data` suffit. Pour une sauvegarde datée :

```bash
xcopy "%APPDATA%\DossiTrack\data" "D:\Sauvegardes\DossiTrack-%DATE:~10,4%-%DATE:~7,2%\" /E /I
```

### Transférer ses données vers un autre PC

1. Sur l'ancien PC : copier `%APPDATA%\DossiTrack\data`.
2. Sur le nouveau PC : installer l'application, la fermer, puis déposer le dossier `data` dans `%APPDATA%\DossiTrack\`.

Les migrations s'appliquent automatiquement au premier démarrage.

### Ce qu'il ne faut jamais faire

- Ne pas supprimer `%APPDATA%\DossiTrack` : c'est toute la base.
- Ne pas déplacer `dev.db` seul, il faut `uploads\` avec.
- Ne pas éditer `dev.db` avec Excel ou un éditeur de texte pendant que l'application est ouverte.

---

## 6. Structure du projet

```
dossitrack/
├── package.json          Configuration de l'application de bureau (version, scripts, electron-builder)
├── main.js               Point d'entrée Electron : fenêtre, serveur local, arrêt propre
├── backend/              Le serveur et la base de données
│   ├── index.js          Serveur Express, API, fichiers joints, fichiers statiques
│   ├── prisma/
│   │   ├── schema.prisma Les 22 modèles et les 16 énumérations
│   │   └── migrations/   Historique des 12 migrations
│   ├── src/
│   │   ├── routes/       document-types, documents, employes, interventions, motifs, ordinateurs
│   │   ├── documentConfig.js Validation des champs, valeurs et relations
│   │   ├── migrate.js    Applique les migrations (version incluse dans l'exécutable)
│   │   ├── paths.js      Emplacement des données, uploads et journaux
│   │   └── prisma.js     Connexion à la base
│   ├── dev.db            Base de données de développement (données de test)
│   └── uploads/          Pièces jointes en développement
├── frontend/             L'interface
│   ├── src/
│   │   ├── pages/        Les 16 pages
│   │   ├── components/   ui/ (composants réutilisables), layout/, selectors/
│   │   ├── services/     Les 8 services qui appellent l'API
│   │   ├── schemas/      Validation des formulaires (zod)
│   │   ├── types/        Les types TypeScript
│   │   ├── constants.ts  Listes partagées (divisions, statuts…)
│   │   └── App.tsx       Les routes de l'application
│   └── vite.config.ts    Serveur de développement et proxy vers l'API
├── scripts/              Les outils de construction
│   ├── make-icon.js      Génère l'icône
│   ├── build-app.js      Prépare le paquet de production
│   ├── check-staged.js   Teste le paquet préparé
│   ├── check-migrations.cjs  Teste les migrations sur une base vide
│   └── check-icon.js     Valide l'icône
├── build/
│   ├── icon.png          Icône de l'application
│   └── app/              Copie de la version exacte qui sera installée
├── dist/                 Les fichiers d'installation
├── uploads/              Pièces jointes à la racine du projet
└── node_modules/
```

---

## 7. Lancer en développement

Trois terminaux, ou un seul avec trois commandes.

### 1. L'interface seule (http://localhost:5173)

```bash
cd frontend
npm run dev
```

Les requêtes vers `/api` et `/uploads` sont automatiquement redirigées vers le serveur.

### 2. Le serveur seul (http://localhost:3000)

```bash
cd backend
npm run dev
```

Le mode `--watch` redémarre le serveur à chaque modification.

### 3. L'application de bureau complète (le plus réaliste)

```bash
npm start
```

Ouvre la fenêtre Electron, qui démarre le serveur tout seul et affiche l'interface. C'est exactement ce que voit l'utilisateur final.

### Autres commandes utiles

| Commande | Effet |
|---|---|
| `cd frontend && npm run build` | Compile l'interface pour la production |
| `cd frontend && npm run lint` | Vérifie le code de l'interface |
| `npm run verifier` | Contrôle les migrations, l'icône et le paquet de production |
| `npm run dist:rapide` | Génère uniquement `dist\win-unpacked\DossiTrack.exe` (test, sans installateur) |

---

## 8. Construire les exécutables

Depuis la racine du projet :

```bash
npm run dist
```

Cette commande enchaîne 3 étapes :

| Étape | Ce qu'elle fait |
|---|---|
| `npm run icon` | Génère l'icône |
| `npm run stage` | Compile l'interface, copie tout dans `build\app` |
| `electron-builder --win --x64` | Fabrique l'installateur et la version portable |

**Résultat dans `dist\` :**

| Fichier | Usage |
|---|---|
| `DossiTrack-Setup-1.0.0.exe` | L'installateur, à distribuer |
| `DossiTrack-Portable-1.0.0.exe` | Sans installation, à lancer d'une clé USB |

`dist\win-unpacked\` est aussi généré : c'est le programme décompressé (`DossiTrack.exe`) pour test rapide, **pas un installateur**. Pour obtenir les deux `.exe` distribuables, utilisez bien `npm run dist` (et non `npm run dist:rapide`).

Comptez **3 à 5 minutes**, et environ **155 Mo** par fichier (voir [Limites connues](#17-limites-connues) pour comprendre pourquoi).

> **En cas d'erreur NSIS `Internal compiler error #12345: error creating mmap` ou `WebAssembly.Memory()` :** le disque `C:` manque de place (cache `electron-builder` et `%TEMP%`). Libérez de l'espace, ou redirigez le build vers un disque qui en a (exemple en PowerShell) :
>
> ```powershell
> $env:TEMP = "E:\dossitrack-build\tmp"
> $env:TMP = "E:\dossitrack-build\tmp"
> $env:ELECTRON_BUILDER_CACHE = "E:\dossitrack-build\cache"
> npm run dist
> ```

### Avant de livrer

```bash
npm run verifier
```

Vérifie que les migrations s'appliquent sur une base vide, que l'icône est valide, et que le paquet de production démarre correctement.

### Changer de version

Modifier `"version"` dans `package.json` (ex. `1.0.0` → `1.1.0`), puis relancer `npm run dist`. Le numéro de version est aussi envoyé à l'API, ce qui permet de savoir quelle version est installée.

---

## 9. Déployer sur les autres PC

### Mettre à jour un PC déjà équipé

1. L'utilisateur ferme l'application (important, sinon le fichier est verrouillé).
2. L'utilisateur lance le nouvel installateur par-dessus l'ancien.
3. Il rouvre l'application.

**Les données sont conservées**, et les nouvelles migrations s'appliquent automatiquement.

### Cycle complet d'une mise à jour

```
Développer  →  npm run verifier  →  npm run dist  →  tester l'installateur
                                                       ↓
                                   versionner dans git  →  distribuer le .exe
                                                       ↓
                              fermer l'application sur chaque PC  →  réinstaller
```

### Ce qu'il faut savoir

Il n'y a **pas de mise à jour automatique** aujourd'hui. Chaque version doit être installée manuellement sur chaque PC. C'est une organisation possible, mais fastidieuse si vous êtes plusieurs.

Trois options pour plus tard :

| Option | Avantage | Inconvénient |
|---|---|---|
| **Partage réseau** | Un seul `.exe` à copier | Chaque PC installe encore lui-même |
| **Mise à jour automatique Internet** | Plus rien à faire | Nécessite un serveur web accessible + code à écrire |
| **Disque réseau** | Données communes à tous les PC | Refonte de la base : SQLite → PostgreSQL |

À noter : même avec une mise à jour automatique, **chaque PC garde sa propre base**. Pour partager les données entre PC, il faut passer à un serveur central (voir [Limites connues](#17-limites-connues)).

---

## 10. Guide utilisateur

### Créer un état de besoin

`Documents` → `Nouvel état de besoin`.

1. Choisir l'**employé** demandeur (la division est remplie automatiquement).
2. Choisir le **motif** (seuls les motifs actifs sont proposés).
3. Cocher le ou les **types d'état** : achat, magasin, prestation, travaux.
4. Saisir la **date d'envoi** de la demande et la **date de réception** par le département.
5. Ajouter les **lignes de besoin** (désignation + quantité + observation).
6. Joindre les **pièces jointes** (devis, bon de commande…).
7. Enregistrer. Le document est créé en statut `EN_COURS`.

La **référence** est générée automatiquement, par exemple `EDB-2026-0001`.

### Créer une demande de domaine

`Documents` → `Nouvelle demande de domaine`. Même logique, avec en plus : service, département, poste de garde, domaine demandé, raison du changement (expiration, sécurité, omission, autre), visa du secteur et signature du demandeur.

### Traiter un document

`Documents` → ouvrir le document. Le bouton de statut permet de passer de `EN_COURS` à `TRAITER` ou `REFUSER`. Une fois `TRAITER`, le document devient consultable dans `Archives`.

> Un **document de départ** appartient toujours à la **division principale (`DIV1`)** : le champ Division est verrouillé sur `DIV1`, et le serveur refuse toute autre valeur.

### Créer une intervention

`Interventions` → `Nouvelle intervention`.

1. Si la demande vient d'un état de besoin, le sélectionner : les informations sont reprises automatiquement.
2. Renseigner qui signale, la structure, la division, le numéro de poste.
3. Décrire le défaut **signalé** et le défaut **constaté**.
4. Cocher **urgente** si l'intervention est prioritaire.
5. Ajouter les **tâches effectuées**.
6. Saisir le nom de l'intervenant et cocher les trois validations de matériel.
7. Sélectionner les **signatures** : intervenant, utilisateur, chef de département maintenance.
8. Enregistrer. Si vous avez renseigné la **date de fin d'intervention**, l'état de besoin lié passe automatiquement en `TRAITER`.

### Créer un formatage

`Interventions` → ouvrir une intervention → `Ajouter un formatage`. Ou créer une intervention sans état de besoin et lui ajouter un formatage.

1. Identifier le poste : utilisateur, division, numéro de poste.
2. Choisir la **cause** (panne/crash, mauvaise manipulation, dysfonctionnement du système, dysfonctionnement d'une application, autre).
3. Renseigner la **configuration** : processeur, RAM, disque SSD, partition, OS installé, licence, antivirus.
4. État réseau : connecté ou non, mode de connexion (utilisateur ou local).
5. **Application** à réinstaller et **licence** correspondante.
6. **Données sauvegardées** : documents utilisateur, fichiers de bureau, autre.
7. **Date d'entrée** et **date de sortie** du poste.
8. Cocher les **signatures** : RSSI, intervenant, utilisateur.

Le formatage est **facultatif** sur une intervention : on peut enregistrer une intervention sans formatage.

### Enregistrer un ordinateur

`Ordinateurs` → `Nouvel ordinateur`.

Le **numéro de série** est obligatoire et unique. Le **numéro d'inventaire**, l'**adresse MAC** sont facultatifs mais restent uniques s'ils sont renseignés. Le champ `stockage` est un texte libre ; pour plusieurs disques, utiliser la gestion des stockages de l'ordinateur.

### Affecter un ordinateur à un employé

Fiche de l'ordinateur → `Affecter` → choisir l'employé et la date de début.

L'ancienne affectation en cours est **terminée automatiquement** (sa date de fin prend la date de début de la nouvelle), et l'historique est conservé : le PC garde la trace de tous ses détenteurs successifs.

### Modifier un formulaire

Tous les formulaires disposent d'un bouton **« Ancienne valeur »** : il affiche la valeur qui était enregistrée avant la dernière modification, avec la date de la modification. Pratique pour savoir ce qu'un collègue a changé.

---

## 11. Architecture technique

### Le trajet d'un clic

L'utilisateur remplit le formulaire d'un état de besoin et clique sur **Enregistrer** :

```
1. Le navigateur intercepte le clic
2. documentService.createEtatDeBesoin(...) envoie un POST /api/documents/etat-de-besoin
3. Le serveur vérifie les règles métier (départ = DIV1, statut valide, champs obligatoires)
4. Prisma écrit dans dev.db et un fichier est enregistré dans uploads\
5. Le serveur répond en JSON avec le document créé
6. L'interface affiche le document et son identifiant
```

### La fenêtre Electron

`main.js` est responsable de :

- **Démarrer le serveur** et attendre qu'il réponde avant d'afficher la fenêtre (pas d'écran blanc).
- **Trouver un port libre** automatiquement si `3000` est déjà occupé.
- **Vérifier que le serveur est toujours vivant** (watchdog).
- **Ne fermer jamais tout seul** : si le serveur plante, la fenêtre affiche le problème au lieu de disparaître.
- **Refuser toute seconde instance** (double-clic = focus sur la fenêtre existante).
- **Ne jamais ouvrir de fenêtre externe** : tout lien vers un site tiers est ignoré, l'utilisateur reste dans l'application.

### Ports

| Port | Usage |
|---|---|
| `3000` | Le serveur local (choisit le premier port libre si occupé) |
| `5173` | L'interface en développement (`npm run dev` dans `frontend`) |
| `4173` | L'interface compilée, pour prévisualiser |

### Variables d'environnement

| Variable | Rôle | Défaut |
|---|---|---|
| `DATABASE_URL` | Chemin de la base SQLite | base dans le dossier de l'utilisateur |
| `APP_DATA_DIR` | Racine des données, uploads et journaux | `%APPDATA%\DossiTrack` |
| `PORT` | Port du serveur | `3000` |
| `APP_PORT` | Port imposé par Electron au serveur | choisi au démarrage |
| `APP_NODE` | Exécutable Node embarqué | inclus dans l'exécutable |
| `APP_PARENT_PID` | PID d'Electron, pour l'arrêt propre | absent en développement |

---

## 12. La base de données

22 tables, 16 énumérations, 12 migrations déjà appliquées.

### Les 22 modèles

| Modèle | Rôle |
|---|---|
| `Document` | Le document : référence unique, version, type, statut, division, dates |
| `EtatDeBesoin` | Détail d'un état de besoin : motif, employé, date d'envoi, date de réception |
| `EtatDeBesoinType` | Types d'un état de besoin (achat, magasin, prestation, travaux) |
| `Motif` | Motif justifiant un état de besoin, actif ou non |
| `ItemBesoin` | Une ligne de besoin : désignation, quantité, observation |
| `FichierDocument` | Une pièce jointe : nom, chemin, type MIME, taille, date |
| `FicheIntervention` | Une intervention : contexte, défauts, tâches, intervenant, validations |
| `TacheEffectue` | Une tâche réalisée lors de l'intervention |
| `SignatureIntervention` | Une signature d'intervention (intervenant, utilisateur, chef de département) |
| `FicheFormatage` | Un formatage : configuration, réseau, application, dates, licences |
| `SignatureFormatage` | Une signature de formatage (RSSI, intervenant, utilisateur) |
| `DonneeSauvegardeeFormatage` | Une donnée sauvegardée avant formatage |
| `DemandeDomaine` | Une demande de domaine : demandeur, poste de garde, raison, visa |
| `Employe` | La fiche d'un employé |
| `Ordinateur` | Un ordinateur du parc |
| `StockageOrdinateur` | Un disque d'un ordinateur (plusieurs possibles) |
| `Affectation` | Le lien entre un employé et un ordinateur, sur une période |
| `DocumentType` | Type de document configurable : nom, code, couleur, actif |
| `ChampDocument` | Champ personnalisé d'un type : clé, libellé, type, options, obligatoire, ordre |
| `ValeurChamp` | Valeur saisie pour un champ personnalisé sur un document |
| `RelationType` | Relation configurable entre deux types : libellé, sens, cardinalité |
| `LienDocument` | Lien concret entre deux documents selon une relation configurée |

### Les 16 énumérations

| Énumération | Valeurs |
|---|---|
| `TypeDocument` | `ARRIVEE`, `DEPART` |
| `Division` | `DIV1`, `DIV2`, `DIV3`, `DIV4`, `DIV5`, `DIV6`, `DIV7`, `DIV8`, `DIV9`, `DIV10`, `DIV11`, `DIV12`, `DIV13` |
| `StatutDocument` | `EN_COURS`, `TRAITER`, `REFUSER` |
| `TypeFichier` | `ETAT_DE_BESOIN`, `DEMANDE_DOMAINE`, `FICHE_INTERVENTION`, `FIXHE_FORMATAGE`, `DECHARGE`, `FACTURE`, `AUTRE` |
| `RaisonChangement` | `EXPIRATION`, `SECURITE`, `OMISSION`, `AUTRE` |
| `TypeEtat` | `ACHAT`, `MAGASIN`, `PRESTATION`, `TRAVEAUX` |
| `TypeMateriel` | `UNITE_CENTRALE`, `LAPTOP`, `IMPRIMANTE`, `MONITEUR`, `LOGICIEL`, `AUTRE` |
| `StatutOrdinateur` | `EN_SERVICE`, `EN_PANNE`, `EN_STOCK`, `REFORME`, `PERDU` |
| `ModeConnection` | `UTILISATEUR`, `LOCAL` |
| `Licence` | `OPEN_SOURCE`, `SANS_LICENCE`, `AVEC_LICENCE` |
| `DonneeSauvegardee` | `DOC_UTILISATEUR`, `FICHIER_BUREAUTIQUE`, `AUTRE` |
| `CauseFormatage` | `PANNE_CRASH`, `MAUVAISE_MANIPULATION`, `DYSFONCTIONNEMENT_OS`, `DYSFONCTIONNEMENT_APPLICATION`, `AUTRE` |
| `TypeSignatureIntervention` | `INTERVENANT`, `UTILISATEUR`, `CHEF_DEP_MAINTENANCE` |
| `TypeSignatureFormatage` | `RSSI`, `INTERVENANT`, `UTILISATEUR` |
| `StatutAffectation` | `ACTIVE`, `TERMINEE` |
| `Version` | `V1` à `V10` |

### Le schéma, en un coup d'œil

```
Employe ──┬── EtatDeBesoin ── Document ── FichierDocument
          ├── DemandeDomaine ─┘
          ├── FicheIntervention ── TacheEffectue
          │                   ── SignatureIntervention
          │                   ── FicheFormatage ── SignatureFormatage
          │                                        ── DonneeSauvegardeeFormatage
          └── Affectation ── Ordinateur ── StockageOrdinateur

Motif ── EtatDeBesoin

EtatDeBesoinType ── EtatDeBesoin
```

### Champs facultatifs

`numeroInventaire`, `adresseMac`, `email`, `telephone`, `service`, `departement`, `poste`, `observation`, et bien d'autres sont facultatifs (marqués `?` dans le schéma). Si le champ est laissé vide, l'application enregistre `null` — jamais une chaîne vide.

C'est important pour les requêtes : `WHERE numero_inventaire = '...'` ne ramène pas une ligne vide, il faut `IS NULL`.

### Ajouter une migration

Jamais à la main : **toujours** passer par Prisma.

```bash
cd backend
npx prisma migrate dev --name nom_de_la_migration
```

1. Modifier `schema.prisma`
2. Lancer la commande (Prisma génère le SQL et l'applique sur `dev.db`)
3. La migration est ajoutée dans `backend\prisma\migrations\`
4. Ne jamais éditer ni supprimer une migration déjà appliquée

Une migration appliquée sur un PC est irréversible dans le cas général : concevoir chaque migration pour qu'elle ne casse pas les données existantes.

### Les 12 migrations existantes

| Migration | Contenu |
|---|---|
| `20260921105905_init` | Structure initiale |
| `20260923154137_init` | Correction initiale |
| `20260923215326_single_motif_per_etat_de_besoin` | Un seul motif par état de besoin |
| `20260923222155_add_types_etat_besoin` | Ajout des types d'état de besoin |
| `20260923222500_drop_type_etat_column` | Suppression de l'ancienne colonne |
| `20260929120000_add_idemploye_to_fiche_intervention` | Employé sur l'intervention |
| `20260930120000_employe_relations_and_drop_signatures_etat` | Relations employé |
| `20261001053549_ordinateur_numero_inventaire_optionnel` | Numéro d'inventaire facultatif |
| `20261001120000_etat_besoin_date_reception` | Date de réception sur l'état de besoin |
| `20261001130000_formatage_employe` | Employé sur le formatage |
| `20261001140000_stockage_ordinateur` | Plusieurs stockages par ordinateur |
| `20261002000000_configurable_documents` | Types de documents, champs, valeurs et relations configurables |

---

## 13. L'API

Le serveur répond en JSON. Toutes les requêtes sont relatives à `/api`.

| Statut | Signification |
|---|---|
| `200` | Succès |
| `201` | Créé |
| `400` | Données invalides (règle métier non respectée) |
| `404` | Ressource introuvable |
| `409` | Conflit (doublon, ressource encore utilisée) |
| `500` | Erreur interne (consulter le journal) |

### Documents — `/api/documents`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste paginée et filtrée (type, statut, division, `documentType`, motif, employé, dates, recherche) |
| `GET` | `/meta` | Compteurs du tableau de bord |
| `GET` | `/:id` | Détail d'un document, avec ses fichiers, champs et liens |
| `POST` | `/etat-de-besoin` | Crée un état de besoin avec ses lignes et ses fichiers |
| `POST` | `/demande-domaine` | Crée une demande de domaine |
| `POST` | `/libres` | Crée un document d'un type configuré, avec valeurs et liens |
| `PATCH` | `/:id` | Modifie un document (statut, champs, type configuré ou valeurs) |
| `DELETE` | `/:id` | Supprime un document et ses fichiers |
| `POST` | `/:id/liens` | Ajoute un lien vers un autre document |
| `DELETE` | `/liens/:idLien` | Supprime un lien |
| `POST` | `/:id/fichiers` | Ajoute une pièce jointe |
| `DELETE` | `/fichiers/:idFichier` | Supprime une pièce jointe |

### Configuration — `/api/document-types`, `/api/champs`, `/api/relation-types`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/api/document-types` | Liste des types (filtre `actif`), avec champs et compteurs |
| `POST` | `/api/document-types` | Crée un type (champs initiaux possibles) |
| `PATCH` | `/api/document-types/:id` | Modifie un type (nom, description, couleur, actif) |
| `DELETE` | `/api/document-types/:id` | Supprime un type (documents détachés, champs et valeurs supprimés) |
| `POST` | `/api/document-types/:id/champs` | Ajoute un champ à un type |
| `PATCH` | `/api/champs/:id` | Modifie un champ |
| `DELETE` | `/api/champs/:id` | Supprime un champ et ses valeurs |
| `GET` | `/api/relation-types` | Liste des relations (filtre `actif`) |
| `POST` | `/api/relation-types` | Crée une relation entre deux types |
| `PATCH` | `/api/relation-types/:id` | Modifie une relation |
| `DELETE` | `/api/relation-types/:id` | Supprime une relation et ses liens |

### Interventions — `/api/interventions`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste, filtrable (recherche, avec/sans formatage, urgente) |
| `GET` | `/:id` | Détail d'une intervention |
| `POST` | `/` | Crée une intervention, son formatage éventuel et ses signatures |
| `PATCH` | `/:id` | Modifie une intervention |
| `DELETE` | `/:id` | Supprime une intervention |
| `POST` | `/:id/formatage` | Ajoute un formatage à une intervention |
| `PATCH` | `/formatage/:idFormatage` | Modifie un formatage |
| `DELETE` | `/formatage/:idFormatage` | Supprime un formatage |

### Ordinateurs — `/api/ordinateurs`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste, filtrable (recherche, statut) |
| `GET` | `/:id` | Détail d'un ordinateur |
| `POST` | `/` | Crée un ordinateur |
| `PATCH` | `/:id` | Modifie un ordinateur |
| `DELETE` | `/:id` | Supprime un ordinateur |
| `POST` | `/:id/affectations` | Affecte un ordinateur à un employé (termine l'ancienne affectation) |
| `PATCH` | `/affectations/:idAffectation` | Modifie ou termine une affectation |

### Employés — `/api/employes`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste, avec recherche |
| `GET` | `/:id` | Détail d'un employé |
| `POST` | `/` | Crée un employé |
| `PATCH` | `/:id` | Modifie un employé |
| `DELETE` | `/:id` | Supprime un employé |

### Motifs — `/api/motifs`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste, filtrable sur les motifs actifs |
| `POST` | `/` | Crée un motif |
| `PATCH` | `/:id` | Renomme un motif ou l'active / désactive |
| `DELETE` | `/:id` | Supprime un motif inutilisé |

### Système

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/api/health` | Vérifie que le serveur répond |

---

## 14. Le frontend

React + TypeScript + Vite, avec Tailwind CSS pour le style.

### Les 17 routes et la redirection par défaut

16 pages distinctes : la page de création d'intervention sert aussi à la modification.

| Route | Page | Rôle |
|---|---|---|
| `/` | Tableau de bord | Compteurs et vue d'ensemble |
| `/documents` | Documents | Liste filtrable des documents |
| `/documents/nouveau` | Nouveau document | Choix du type de document |
| `/documents/nouveau/etat-de-besoin` | Créer un état de besoin | Formulaire complet |
| `/documents/nouveau/demande-domaine` | Créer une demande de domaine | Formulaire complet |
| `/documents/nouveau/personnalise` | Créer un document personnalisé | Type configurable, champs et liens |
| `/documents/:id` | Détail d'un document | Consultation, champs, liens et statut |
| `/documents/:id/modifier` | Modifier un document | Modification avec historique |
| `/interventions` | Interventions | Liste des interventions |
| `/interventions/nouveau` | Créer une intervention | Formulaire complet |
| `/interventions/:id` | Détail d'une intervention | Consultation et formatage |
| `/interventions/:id/modifier` | Créer une intervention | La même page sert à la modification |
| `/ordinateurs` | Ordinateurs | Inventaire et affectations |
| `/employes` | Employés | Fichier du personnel |
| `/motifs` | Motifs | Motifs d'état de besoin |
| `/archives` | Archives | Documents traités |
| `/configuration` | Configuration des documents | Types, champs et relations configurables |
| `*` | — | Redirige vers l'accueil |

### Les 12 composants réutilisables

| Composant | Rôle |
|---|---|
| `Button.tsx` | Bouton avec variantes |
| `Card.tsx` | Carte de contenu |
| `Badge.tsx` | Étiquette colorée (statuts) |
| `Field.tsx` | Champ de formulaire avec libellé et erreur |
| `inputs.tsx` | Champs de saisie (texte, date, nombre, sélection) |
| `Modal.tsx` | Fenêtre modale |
| `ConfirmDialog.tsx` | Confirmation avant une action destructive |
| `states.tsx` | États vides, chargement, erreur |
| `MissingSignatures.tsx` | Alerte sur les signatures manquantes |
| `AncienneValeur.tsx` | Affiche la valeur avant modification |
| `ChampControl.tsx` | Saisie d'un champ personnalisé selon son type |
| `layout/` | Barre latérale, en-tête, navigation |

### Les 8 services

Chaque service regroupe les appels d'API d'un module : `documentService`, `documentTypeService`, `champService`, `relationTypeService`, `interventionService`, `ordinateurService`, `employeService`, `motifService`. Les pages n'appellent jamais l'API directement.

### Les conventions

- **Validation** avec `zod` dans `frontend\src\schemas`, combinée à `react-hook-form` pour l'affichage des erreurs.
- **Types** centralisés dans `frontend\src\types\index.ts`.
- **Listes partagées** (divisions, statuts) dans `frontend\src\constants.ts`.
- **Styles** avec Tailwind, pas de CSS écrit à la main.

---

## 15. Règles métier

Les règles appliquées par le serveur, à connaître :

| Règle | Effet |
|---|---|
| Un document de départ appartient **toujours** à la division principale (`DIV1`) | Toute autre division est refusée avec un message explicite |
| Les seuls statuts possibles sont `EN_COURS`, `TRAITER`, `REFUSER` | Toute autre valeur est rejetée |
| Un motif déjà utilisé par un état de besoin ne peut pas être supprimé | Le supprimer renverrait une erreur : le désactiver suffit |
| Un numéro de série est unique et obligatoire | Un doublon est refusé |
| Le numéro d'inventaire est facultatif mais unique s'il est renseigné | Idem pour l'adresse MAC |
| Un ordinateur n'a qu'**une seule affectation active** | La nouvelle affectation **termine automatiquement** l'ancienne (date de fin = date de début de la nouvelle) |
| Un ordinateur peut avoir **plusieurs stockages** | La table `stockage_ordinateur` est séparée |
| Une intervention peut avoir **plusieurs tâches et plusieurs signatures** | Ce sont des tables liées, pas des colonnes |
| Un formatage est **facultatif** sur une intervention | Une intervention sans formatage reste valide |
| L'état de besoin lié à une intervention passe en `TRAITER` | Uniquement si la **date de fin d'intervention** est renseignée |
| Le statut d'un ordinateur suit les validations de l'intervention | Matériel testé en panne → `EN_PANNE`, reçu par l'utilisateur → `EN_SERVICE` |
| Les champs laissés vides sont enregistrés comme `null` | Jamais une chaîne vide, pour les requêtes SQL |

---

## 16. Dépannage

### Le journal technique

```
%APPDATA%\DossiTrack\logs\serveur.log
```

C'est le fichier à envoyer en premier pour toute demande d'aide. Il contient les erreurs détaillées, avec leur origine.

### Problèmes courants

| Symptôme | Cause probable | Solution |
|---|---|---|
| « Le port 3000 est déjà utilisé » | Un autre programme occupe le port, ou une instance de l'application traîne | Fermer l'application, puis relancer. Si l'erreur persiste, l'application cherche un autre port automatiquement |
| Page blanche au démarrage | Le serveur n'a pas démarré | Consulter `serveur.log`, vérifier que l'Antivirus ne bloque pas `DossiTrack.exe` |
| « Impossible de créer le fichier de base de données » | Le dossier `%APPDATA%\DossiTrack\data` est en lecture seule | Vérifier les droits du dossier |
| Base créée mais vide après réinstallation | La base a été supprimée entre-temps | Restaurer une sauvegarde de `%APPDATA%\DossiTrack\data` |
| Pièce jointe introuvable | Le dossier `uploads` a été supprimé ou déplacé | Ne jamais déplacer `uploads` seul |
| Un motif ne s'affiche pas dans le formulaire | Le motif est désactivé | Le réactiver dans `Motifs` |
| Erreur « numéro de série déjà utilisé » | Doublon dans l'inventaire | Chercher l'ordinateur existant, ou corriger la saisie |
| L'application ne se met pas à jour | L'ancienne version est encore lancée | Fermer complètement l'application, puis relancer l'installateur |
| Erreur `EADDRINUSE` en développement | Le serveur `backend` tourne déjà | Fermer le terminal précédent, ou utiliser un autre port |

### Codes d'erreur à reconnaître

| Code | Ce que ça veut dire |
|---|---|
| `400` | Un champ est manquant ou une règle métier est violée — lire le message |
| `404` | L'enregistrement n'existe pas ou a été supprimé |
| `409` | Doublon : numéro de série, référence, ou ressource encore utilisée |
| `500` | Erreur technique — consulter `serveur.log` |

### Repartir de zéro

Pour repartir sur une base neuve **locale** (attention, cela efface les données de développement) :

```bash
cd backend
npx prisma migrate reset
```

---

## 17. Limites connues

À lire avant de décider d'étendre l'application.

### Aucune authentification

**L'application n'a pas de connexion, pas de mot de passe, et ne demande pas qui est l'utilisateur.** Toute personne qui ouvre l'application voit et modifie toutes les données.

C'est acceptable si l'application est installée sur un poste unique et que l'accès à Windows est déjà contrôlé. Si plusieurs personnes utilisent le même PC, ou si des données confidentielles sont enregistrées, il faut ajouter une authentification.

### Une base par PC

Chaque installation a **sa propre base de données**. Deux PC ne voient pas les mêmes données : ce qui est saisi sur le PC du bureau A n'apparaît pas sur le PC du bureau B.

Pour travailler à plusieurs sur les mêmes données, il faut un serveur central et une base partagée (SQLite → PostgreSQL). C'est un chantier important, pas un réglage.

### Pas de mise à jour automatique

Chaque nouvelle version doit être installée manuellement sur chaque PC. Voir [Déployer sur les autres PC](#9-déployer-sur-les-autres-pc).

### 155 Mo par fichier

Ce n'est pas un bug. `better-sqlite3` est compilé pour Node.js et ne fonctionne pas tel quel dans Electron ; il faut embarquer le runtime Node complet dans l'exécutable, ce qui ajoute environ 100 Mo. C'est le prix de l'installation en un clic.

### Divers

- Pas de mode multi-langue : toute l'interface est en français.
- Pas d'envoi d'e-mails ni de notifications.
- Pas d'export vers Excel ou PDF.
- Les pièces jointes ne sont pas analysées : leur type est enregistré tel quel.
- Pas de recherche en texte intégral : la recherche porte sur les champs indexés.

---

## Résumé express

| Question | Réponse |
|---|---|
| Comment l'installer ? | Double-clic sur `DossiTrack-Setup-1.0.0.exe` |
| Où sont mes données ? | `%APPDATA%\DossiTrack\data` |
| Comment les sauvegarder ? | Copier le dossier `data` |
| Comment la mettre à jour ? | Fermer l'application, relancer le nouvel installateur |
| Comment rajouter un champ ? | Modifier `schema.prisma`, puis `npx prisma migrate dev --name ...` |
| Comment changer le nom de l'application ? | `package.json` (`productName`), `main.js` (`APP_NAME`), `index.html` (`<title>`) |
| Comment changer les divisions ? | `schema.prisma`, `types\index.ts`, `constants.ts`, puis une migration |
| Comment rajouter une page ? | Ajouter le fichier dans `pages`, la route dans `App.tsx`, le service dans `services` |
| Comment fabriquer les `.exe` ? | `npm run dist` depuis la racine |
| Peut-on travailler à plusieurs sur la même base ? | Non, chaque PC a sa propre base |

---

*Documentation établie sur la version 1.0.0. À mettre à jour à chaque version majeure.*
---

## Contribution

Les contributions sont les bienvenues.

1. Forkez le dépôt et créez une branche : `git checkout -b feat/ma-fonctionnalite`.
2. Installez les dépendances (`npm install` à la racine, `backend/`, `frontend/`).
3. Générez le client Prisma : `cd backend && npx prisma generate`.
4. Faites vos changements (voir [Ajouter une migration](#ajouter-une-migration) pour le schéma).
5. Vérifiez avant PR :
   - `cd frontend && npm run build`
   - `node scripts/check-migrations.cjs` (depuis la racine)
   - `npm run verifier` (avant packaging)
6. Ouvrez une Pull Request avec une description claire du besoin et du comportement.

Conventions :
- Pas de secrets dans le code ou les commits (`.env`, `dev.db`, `uploads/` sont ignorés).
- Préserver la compatibilité des migrations existantes (ne jamais modifier une migration appliquée).
- Garder l'application 100 % locale / hors-ligne par défaut.

## Sécurité

- L'application est conçue pour un usage **local** sur un poste Windows. Elle n'embarque pas d'authentification ni de contrôle d'accès réseau.
- Ne pas exposer le serveur local sur un réseau non fiable.
- Ne pas commiter `backend/.env`, `backend/dev.db`, ni le dossier `uploads/`.
- Pour signaler une vulnérabilité, évitez un ticket public contenant des détails exploitables : contactez les mainteneurs en privé, ou ouvrez un issue minimal demandant un canal privé.

## Licence

Distribué sous licence [MIT](LICENSE). Voir le fichier `LICENSE`.
