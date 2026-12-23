# Guide de configuration des documents

Ce guide explique comment personnaliser **DossiTrack** sans modifier le code : créer des types de documents, leurs champs et les relations entre eux, puis s'en servir au quotidien.

> Les modules spécialisés (états de besoin, demandes de domaine, interventions, formatage, ordinateurs, employés, motifs) restent inchangés. La configuration s'y ajoute.

## 1. Principes généraux

| Concept | Rôle |
|---|---|
| **Type de document** | Modèle : nom, code, couleur, description, état actif/inactif |
| **Champ personnalisé** | donnée supplémentaire portée par un document de ce type |
| **Valeur de champ** | valeur saisie sur un document donné |
| **Type de relation** | règle reliant deux types de documents (libellé, sens, cardinalité) |
| **Lien de document** | instance concrète entre deux documents existants |

Un document personnalisé conserve aussi les champs communs de tout document : `reference`, `version` (`V1`–`V10`), `typeDocument` (`ARRIVEE` / `DEPART`), `division` (`DIV1`–`DIV13`), `statut` (`EN_COURS` / `TRAITER` / `REFUSER`) et pièces jointes.

> Règle héritée de l'application : un document `DEPART` appartient toujours à `DIV1`.

## 2. Accéder à la configuration

Dans la barre latérale : **Configuration** (`/configuration`).

Trois onglets :

1. **Types de documents**
2. **Champs personnalisés**
3. **Relations entre types**

## 3. Créer un type de document

1. Onglet **Types de documents** → formulaire « Nouveau type ».
2. Renseignez :
   - **Nom** (obligatoire) : ex. `Contrat de maintenance`.
   - **Code** (facultatif) : généré automatiquement à partir du nom en majuscules si vide, ex. `CONTRAT_DE_MAINTENANCE`.
   - **Description** (facultative).
   - **Couleur** (facultative, défaut `#2563eb`).
3. Cliquez sur **Créer le type**.

### Activer / désactiver

Un type actif peut être choisi lors de la création d'un document. Désactiver un type :

- empêche **les nouvelles créations** avec ce type ;
- **ne supprime rien** : les documents existants restent consultables, modifiables et archivables.

Utilisez la désactivation plutôt que la suppression pour préserver l'historique.

### Supprimer

La suppression d'un type :

- détache ses documents (`idDocumentType = null`, affichés « sans type ») ;
- supprime ses champs **et toutes les valeurs** associées ;
- supprime les relations configurées qui référencent ce type et les liens correspondants.

Cette action est irréversible : une confirmation est demandée.

## 4. Ajouter des champs personnalisés

1. Onglet **Champs personnalisés**.
2. Sélectionnez le type de document dans la liste déroulante.
3. Renseignez le formulaire :

| Champ | Règle |
|---|---|
| **Nom du champ** | Obligatoire. Libellé affiché dans le formulaire et la fiche |
| **Clé (`cle`)** | Générée automatiquement depuis le nom (normalisation ASCII, minuscules, `_`) ; utilisée dans l'API |
| **Type de valeur** | `TEXTE`, `TEXTE_LONG`, `NOMBRE`, `DATE`, `BOOLEEN`, `LISTE` |
| **Valeurs possibles** | Obligatoire pour `LISTE` : valeurs séparées par des virgules, ex. `Brouillon, Validé, Archivé` |
| **Ordre d'affichage** | Nombre entier ; les champs sont triés par ordre croissant |
| **Obligatoire** | Si coché, la valeur doit être renseignée à la création **et** à chaque modification |

### Types de champs

| Type | Saisie | Stockage / validation |
|---|---|---|
| `TEXTE` | Champ texte court | Chaîne de texte trimée |
| `TEXTE_LONG` | Zone de texte multiligne | Chaîne de texte trimée |
| `NOMBRE` | Champ numérique | La valeur doit être un nombre fini ; stockée sous forme de chaîne normalisée |
| `DATE` | Sélecteur de date | Date valide, normalisée `AAAA-MM-JJ` |
| `BOOLEEN` | Case à cocher | `"true"` ou `"false"` |
| `LISTE` | Liste déroulante | La valeur doit appartenir exactement aux options définies |

### Modifier ou supprimer un champ

- **Modifier** : le libellé, le type, les options, l'ordre et le caractère obligatoire sont modifiables. Changer le type d'un champ existant peut rendre certaines valeurs anciennes invalides lors de la prochaine sauvegarde du document.
- **Supprimer** : supprime le champ **et les valeurs** déjà saisies sur tous les documents de ce type.

### Exemple complet

Type `Bon de commande` (`CODE: BON_COMMANDE`) :

| Nom | Clé | Type | Options | Obligatoire |
|---|---|---|---|---|
| Numéro de commande | `numero_de_commande` | `TEXTE` | — | oui |
| Date de livraison | `date_de_livraison` | `DATE` | — | non |
| Montant HT | `montant_ht` | `NOMBRE` | — | non |
| Statut d'approbation | `statut_d_approbation` | `LISTE` | `Brouillon, En attente, Approuvé, Rejeté` | oui |
| Livraison complète | `livraison_complete` | `BOOLEEN` | — | non |

## 5. Configurer les relations entre types

1. Onglet **Relations entre types**.
2. Il faut au moins **deux types** distincts.
3. Renseignez :
   - **Type source** et **Type cible** (deux types différents) ;
   - **Libellé** : verbe ou expression, ex. `justifie`, `corrige`, `remplace` ;
   - **Sens** :
     - `UNIDIRECTIONNEL` : seul le lien `source → cible` est autorisé ;
     - `BIDIRECTIONNEL` : le lien peut être créé depuis l'un ou l'autre type ; DossiTrack normalise alors automatiquement l'orientation `source → cible` ;
   - **Cardinalité** :
     - `PLUSIEURS` : un document source peut avoir plusieurs liens de ce type ;
     - `UN` : au plus **un** lien par document source (conflit `409` sinon).

### Exemple

| Source | Cible | Libellé | Sens | Cardinalité |
|---|---|---|---|---|
| `Bon de commande` | `Facture` | `est facturé par` | `UNIDIRECTIONNEL` | `UN` |
| `Facture` | `Bon de commande` | `justifie` | `BIDIRECTIONNEL` | `PLUSIEURS` |

Avec une relation bidirectionnelle, vous pouvez ajouter le lien depuis la fiche de la facture **ou** depuis la fiche du bon de commande : une seule ligne est stockée, orientée selon la définition de la relation.

### Suppression d'une relation

Supprime la définition **et tous les liens** créés avec elle. Les documents eux-mêmes ne sont pas touchés.

## 6. Créer un document personnalisé

Deux chemins :

- **Nouveau document** (`/documents/nouveau`) → **Document personnalisé** → **Continuer** ;
- ou directement **Document personnalisé** dans la section « Nouveau » de la barre latérale (`/documents/nouveau/personnalise`).

Formulaire :

1. **Informations générales** : type, référence, version, sens (`ARRIVEE`/`DEPART`), division, statut.
2. **Champs personnalisés** : générés dynamiquement selon le type choisi ; changer de type réinitialise les champs et les liens proposés.
3. **Liens avec d'autres documents** (facultatif) : pour chaque relation applicable au type, choisissez un document cible parmi ceux du type attendu.

À l'enregistrement, le serveur valide **tout** dans une transaction : champs obligatoires, types de valeurs, options de liste, relations et cardinalités. En cas d'erreur, aucun document n'est créé.

## 7. Consulter et modifier après création

Sur la fiche d'un document (`/documents/:id`) :

- un badge affiche le **type configuré** ;
- la carte **Champs personnalisés** affiche les valeurs ; bouton **Modifier** pour les mettre à jour ;
- la carte **Documents liés** liste les liens entrants et sortants (avec libellé de la relation et lien cliquable), permet d'en ajouter et d'en supprimer ;
- les pièces jointes et le changement de statut fonctionnent comme pour les autres documents.

> Changer le type d'un document depuis la page de modification efface ses valeurs de champs : le formulaire des nouveaux champs s'applique alors.

## 8. Règles de validation et messages courants

| Message | Cause | Correction |
|---|---|---|
| `Le nom du type est requis.` | Nom vide | Renseigner un nom |
| `Type de champ invalide.` | Type hors liste | Choisir un des 6 types |
| `Une liste de valeurs est requise pour un champ de type LISTE.` | Champ `LISTE` sans options | Ajouter des valeurs séparées par des virgules |
| `Clé de champ dupliquée : ...` | Deux champs avec la même clé | Renommer un champ |
| `Choisissez deux types de documents différents.` | Source = cible | Sélectionner deux types distincts |
| `Option de relation invalide.` | `sens` ou `cardinalite` inconnu | Utiliser les valeurs de l'interface |
| `Le champ « ... » est obligatoire.` | Valeur manquante | Renseigner le champ |
| `Le champ « ... » doit être un nombre.` | `NOMBRE` non numérique | Saisir un nombre |
| `Le champ « ... » doit être une date valide.` | `DATE` invalide | Choisir une date valide |
| `Valeur invalide pour « ... ».` | Valeur absente des options `LISTE` | Choisir une option proposée |
| `Champ inconnu : ...` | Clé non déclarée dans le type | Aligner le payload sur les champs du type |
| `La relation « ... » ne s'applique pas à ces types de documents.` | Types source/cible incompatibles | Vérifier la relation configurée |
| `Une relation « ... » existe déjà pour ce document.` | Cardinalité `UN` déjà respectée | Supprimer le lien existant ou passer en `PLUSIEURS` |
| `Type de document introuvable ou inactif.` | Type désactivé/supprimé | Réactiver ou choisir un autre type |

## 9. Correspondance API

Toutes les routes sont préfixées par `/api`. Voir [API.md](API.md) pour les payloads complets.

| Interface | Route |
|---|---|
| Onglet Types | `GET/POST /document-types`, `PATCH/DELETE /document-types/:id` |
| Onglet Champs | `POST /document-types/:id/champs`, `PATCH/DELETE /champs/:id` |
| Onglet Relations | `GET/POST /relation-types`, `PATCH/DELETE /relation-types/:id` |
| Création personnalisée | `POST /documents/libres` |
| Édition des valeurs | `PATCH /documents/:id` avec `{ "valeurs": { ... } }` |
| Ajout / retrait de lien | `POST /documents/:id/liens`, `DELETE /documents/liens/:idLien` |

## 10. Bonnes pratiques

- **Préfixez les libellés** de champs par le contexte si un type partage des concepts avec un autre (`date_livraison`, `date_facturation`).
- **Évitez de changer le type d'un champ** déjà renseigné : créez un nouveau champ et désactivez l'ancien si possible.
- **Utilisez `UN` uniquement** quand la règle métier est réellement exclusive (ex. une facture d'origine pour un bon de commande).
- **Désactivez** un type ou une relation avant de le supprimer pour vérifier l'impact sans perte de données.
- **Sauvegardez** `%APPDATA%\DossiTrack\data` avant toute reconfiguration importante (voir le README, section 5).
