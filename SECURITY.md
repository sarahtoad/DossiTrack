# Politique de sécurité — DossiTrack

## Portée

DossiTrack est une **application de bureau locale** pour Windows. Elle stocke toutes les données dans un fichier SQLite et des pièces jointes sur le poste de l'utilisateur (`%APPDATA%\DossiTrack\data`). Elle ne nécessite ni compte, ni serveur distant, ni connexion Internet.

## Modèle de confiance

- Le serveur Express écoute uniquement sur `127.0.0.1`.
- **Aucune authentification ni autorisation** n'est implémentée : tout processus local capable d'appeler le port peut lire et modifier les données.
- L'application n'est pas conçue pour être exposée sur un réseau (LAN ou Internet), ni pour être utilisée par plusieurs utilisateurs sur un même poste.

## Recommandations d'exploitation

- Utilisez DossiTrack sur un poste de confiance, dans un profil Windows protégé par mot de passe.
- Ne redirigez pas le port local et ne le publiez pas derrière un proxy ou un partage réseau.
- Sauvegardez régulièrement `%APPDATA%\DossiTrack\data` (base + `uploads\`).
- Ne placez pas de secrets (mots de passe, clés API, jetons) dans les champs personnalisés ou les pièces jointes : la base n'est pas chiffrée.
- Avant de céder ou de recycler un poste, supprimez `%APPDATA%\DossiTrack`.

## Bonnes pratiques pour les contributeurs

- Ne commitez jamais `backend/.env`, `backend/dev.db`, `uploads/`, `*.log`, ni de données réelles.
- Échappez/validez toutes les entrées utilisateur côté serveur (voir `backend/src/documentConfig.js` et les routeurs).
- Ne désactivez pas les contraintes de clés étrangères SQLite (`PRAGMA foreign_keys = ON` dans `migrate.js`).
- Toute nouvelle route qui écrit en base doit utiliser une transaction et valider les énumérations/identifiants.
- Signalez une vulnérabilité potentielle avant toute publication publique de détails exploitables.

## Signaler une vulnérabilité

N'ouvrez pas une issue publique contenant une démonstration d'exploitation ou des données sensibles. Utilisez le canal privé de signalement de vulnérabilités de GitHub (« Report a vulnerability ») sur le dépôt, ou contactez les mainteneurs en privé en décrivant :

1. la version concernée ;
2. le composant (Electron, API, migrations, frontend) ;
3. les étapes minimales de reproduction ;
4. l'impact attendu et une proposition de correction si vous en avez une.

## Versions prises en charge

| Version | Statut |
|---|---|
| `1.0.0` | Version initiale publique |
