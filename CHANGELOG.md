# Historique des versions — DossiTrack

Format : Keep a Changelog 1.1.0, versioning sémantique.

## [Unreleased]

- Documentation GitHub enrichie : `docs/CONFIGURATION_GUIDE.md`, `docs/API.md`, `docs/ARCHITECTURE.md`, `CONTRIBUTING.md`, `SECURITY.md` et templates d'issues/PR.
- Section « Installation » corrigée et détaillée : téléchargement depuis les Releases, installateur NSIS, version portable, test `win-unpacked`, build depuis les sources, mise à jour et désinstallation.

## [1.0.0] — 2026-10-02

### Ajouté

- **Types de documents configurables** (`DocumentType`) : nom, code, description, couleur, activation.
- **Champs personnalisés** (`ChampDocument`, `ValeurChamp`) : `TEXTE`, `TEXTE_LONG`, `NOMBRE`, `DATE`, `BOOLEEN`, `LISTE` ; options, ordre, obligation.
- **Relations configurables** (`RelationType`, `LienDocument`) : sens unidirectionnel/bidirectionnel, cardinalité `UN`/`PLUSIEURS`, validation des types et normalisation de l'orientation.
- Page **Configuration** (`/configuration`) : gestion des types, champs et relations sans code.
- Page **Document personnalisé** (`/documents/nouveau/personnalise`) : création dynamique selon le type, champs et liens initiaux.
- Fiche document : consultation/édition des champs personnalisés, liste/ajout/suppression des liens, badge du type configuré, filtre `documentType` sur la liste.
- API : `/api/document-types`, `/api/champs`, `/api/relation-types`, `/api/documents/libres`, `/api/documents/:id/liens`, `DELETE /api/documents/liens/:idLien`.
- Migration `20261002000000_configurable_documents` (5 tables).
- Licence `LICENSE` (MIT), `README.md` complet et vérifications `scripts/check-migrations.cjs`.

### Modifié

- **Renommage de la plateforme en DossiTrack** : `productName`, `appId` (`com.example.dossitrack`), artefacts `DossiTrack-Setup-*.exe` / `DossiTrack-Portable-*.exe`, dossier `%APPDATA%\DossiTrack`, titre de fenêtre, documentation.
- Neutralisation complète de l'application : divisions `DIV1`–`DIV13`, variables d'environnement génériques (`APP_DATA_DIR`, `APP_PARENT_PID`, `APP_NODE`, `APP_MIGRATIONS_DIR`, `APP_PORT`), suppression de toute référence organisationnelle.
- Alignement du dossier `uploads` sur `%APPDATA%\DossiTrack\data\uploads` pour cohérence avec la sauvegarde du dossier `data`.
- README mis à jour : 22 tables, 16 énumérations, 12 migrations, 17 routes, 8 services, guide de configuration et référence API.

### Supprimé

- Migration spécifique à une organisation (`20261002000000_division_dic_vers_dfc`) remplacée par l'énumération neutre `DIV1`–`DIV13`.
- Fichiers locaux de développement (base `dev.db`, `uploads/`, `dist/`, `build/app/`) exclus du dépôt via `.gitignore`.

### Conservé

- Tous les modules existants : états de besoin, demandes de domaine, interventions, formatage, ordinateurs/stockages/affectations, employés, motifs, archives, tableau de bord.
