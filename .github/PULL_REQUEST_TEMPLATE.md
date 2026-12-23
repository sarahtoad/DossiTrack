## Résumé

Décrivez en quelques lignes le changement et le problème résolu.

## Issue liée

Closes #

## Type de changement

- [ ] Correction de bug
- [ ] Nouvelle fonctionnalité
- [ ] Refactor / maintenance
- [ ] Documentation
- [ ] Build / packaging / CI

## Détails techniques

- Fichiers principaux modifiés :
- Schéma / migration ajoutée : (oui / non, nom de la migration)
- API ajoutée ou modifiée : (routes)
- Impact sur les données existantes :

## Vérifications effectuées

- [ ] `cd frontend && npm run build`
- [ ] `node scripts/check-migrations.cjs`
- [ ] `npm run verifier` (si packaging)
- [ ] Test manuel du parcours concerné dans `npm start`

## Checklist

- [ ] Aucun secret, fichier `.env`, `dev.db`, `uploads/` ou `dist/` committé
- [ ] Aucune référence à une organisation spécifique introduite
- [ ] Documentation mise à jour (`README.md`, `docs/`, `CHANGELOG.md` si pertinent)
- [ ] Migration compatible avec les bases déjà appliquées (le cas échéant)
