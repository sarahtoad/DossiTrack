# Référence de l'API REST — DossiTrack

Le serveur Express est lancé par Electron sur `http://localhost:<port>` (port choisi automatiquement, ou `PORT` en développement ; par défaut `3000`). Toutes les routes métier sont préfixées par `/api`.

> **Aucune authentification** : l'API est destinée à un usage local sur le poste où tourne l'application. Ne pas exposer le port sur un réseau non fiable.

## Conventions

### Formats

- Corps JSON : `Content-Type: application/json` (limite `25mb`).
- Pièces jointes : `multipart/form-data`, champ `file` (limite `100 Mo`).
- Dates : chaînes ISO (`AAAA-MM-JJ` ou `AAAA-MM-JJTHH:mm:ss.sssZ`).
- Booléens : `true` / `false`.
- Identifiants : entiers positifs.

### Codes de réponse

| Code | Signification |
|---|---|
| `200` | Succès (lecture, mise à jour) |
| `201` | Ressource créée |
| `204` | Suppression réussie (corps vide) |
| `400` | Données invalides ou règle métier non respectée |
| `404` | Ressource introuvable |
| `409` | Doublon (`P2002`), référence encore utilisée (`P2003`) ou cardinalité dépassée |
| `500` | Erreur interne (journal technique) |

### Format d'erreur

```json
{ "error": "Le champ « Numéro de contrat » est obligatoire." }
```

Mapping Prisma dans `backend/index.js` :

| Code Prisma | HTTP | Message |
|---|---|---|
| `P2002` | `409` | `Duplicate value for a unique field.` |
| `P2025` | `404` | `Record not found.` |
| `P2003` | `409` | `This record is referenced by other data.` |

### Système

| Méthode | Chemin | Réponse |
|---|---|---|
| `GET` | `/api/health` | `{ "status": "ok" }` |
| `GET` | `/uploads/:fichier` | Fichier joint statique |

---

## 1. Configuration des documents

### Types de document — `/api/document-types`

#### `GET /api/document-types`

Liste triée par nom. Query : `actif=true` pour ne garder que les types actifs.

Inclut `champs` (triés par `ordre`), `relationsDepuis`, `relationsVers` et `_count.documents`.

```json
[
  {
    "idDocumentType": 1,
    "code": "BON_COMMANDE",
    "nom": "Bon de commande",
    "description": "Commande fournisseur",
    "couleur": "#2563eb",
    "actif": true,
    "champs": [
      {
        "idChamp": 1,
        "idDocumentType": 1,
        "cle": "numero_de_commande",
        "nom": "Numéro de commande",
        "type": "TEXTE",
        "options": null,
        "obligatoire": true,
        "ordre": 0
      }
    ],
    "relationsDepuis": [],
    "relationsVers": [],
    "_count": { "documents": 3 },
    "dateCreation": "2026-10-02T00:00:00.000Z",
    "dateModification": "2026-10-02T00:00:00.000Z"
  }
]
```

#### `POST /api/document-types`

| Propriété | Type | Requis | Règle |
|---|---|---|---|
| `nom` | string | oui | Non vide |
| `code` | string | non | Normalisé en majuscules ; généré depuis `nom` si absent |
| `description` | string | non | Trimée, `null` si vide |
| `couleur` | string | non | Trimée |
| `actif` | boolean | non | `true` par défaut |
| `champs` | array | non | Créés dans la même transaction (voir `normalizeChamp`) |

```json
{
  "nom": "Bon de commande",
  "description": "Commande fournisseur",
  "couleur": "#2563eb",
  "champs": [
    { "nom": "Numéro de commande", "type": "TEXTE", "obligatoire": true, "ordre": 0 },
    { "nom": "Statut d'approbation", "type": "LISTE", "options": ["Brouillon", "Approuvé"], "obligatoire": true, "ordre": 1 }
  ]
}
```

Réponse `201` : l'objet `DocumentType` complet. Erreur `400` si clé de champ dupliquée.

#### `PATCH /api/document-types/:id`

Champs modifiables : `nom`, `code`, `description`, `couleur`, `actif` (booléen strict). Réponse `200` : type mis à jour.

#### `DELETE /api/document-types/:id`

Réponse `204`. Détache les documents (`idDocumentType = null`), supprime les champs/valeurs et les relations associées.

### Champs — `/api/champs`

#### `POST /api/document-types/:id/champs`

Crée un champ sur le type `:id`. Réponse `201`.

| Propriété | Type | Requis | Règle |
|---|---|---|---|
| `nom` | string | oui | Non vide |
| `cle` | string | non | Générée depuis `nom` (slug ASCII) |
| `type` | string | non | `TEXTE` (défaut), `TEXTE_LONG`, `NOMBRE`, `DATE`, `BOOLEEN`, `LISTE` |
| `options` | array ou JSON string | pour `LISTE` | Au moins une valeur ; sérialisée en JSON |
| `obligatoire` | boolean | non | `false` par défaut |
| `ordre` | number | non | `0` par défaut |

`normalizeChamp` (dans `backend/src/routes/document-types.js`) :

- `cle` = slug ASCII minuscule + `_`, ex. `Numéro de commande` → `numero_de_commande` ;
- `options` acceptent `["A", "B"]` **ou** `'["A","B"]'` ;
- `type === "LISTE"` sans options → `400 Une liste de valeurs est requise pour un champ de type LISTE.` ;
- pour les autres types, `options` est mis à `null`.

#### `PATCH /api/champs/:id`

Modification partielle ; les champs absents conservent leur valeur actuelle. Mêmes règles que la création. Réponse `200`.

#### `DELETE /api/champs/:id`

Réponse `204`. Supprime aussi les `ValeurChamp` associées (cascade).

### Relations — `/api/relation-types`

#### `GET /api/relation-types`

Query : `actif=true`. Inclut `source`, `cible` et `_count.liens`.

#### `POST /api/relation-types`

| Propriété | Type | Requis | Règle |
|---|---|---|---|
| `idTypeSource` | number | oui | Type existant |
| `idTypeCible` | number | oui | Type existant, **différent** de la source |
| `libelle` | string | oui | Non vide |
| `sens` | string | non | `UNIDIRECTIONNEL` (défaut) ou `BIDIRECTIONNEL` |
| `cardinalite` | string | non | `PLUSIEURS` (défaut) ou `UN` |
| `actif` | boolean | non | `true` par défaut |

```json
{
  "idTypeSource": 1,
  "idTypeCible": 2,
  "libelle": "est facturé par",
  "sens": "BIDIRECTIONNEL",
  "cardinalite": "UN"
}
```

Réponse `201`. Erreurs `400` si types identiques, libellé vide ou option invalide ; `404` si un type n'existe pas.

#### `PATCH /api/relation-types/:id`

Modifiables : `libelle`, `sens`, `cardinalite`, `actif`. Réponse `200`.

#### `DELETE /api/relation-types/:id`

Réponse `204`. Supprime aussi les `LienDocument` associés (cascade).

---

## 2. Documents

### `GET /api/documents`

Liste paginée triée par `dateCreation` décroissante. Réponse :

```json
{ "data": [ /* DocumentBrief[] */ ], "total": 42, "page": 1, "limit": 20 }
```

| Query | Description |
|---|---|
| `type` | `ARRIVEE`, `DEPART` ou `TOUS` |
| `statut` | `EN_COURS`, `TRAITER`, `REFUSER` ou `TOUS` |
| `division` | `DIV1`..`DIV13` ou `TOUS` |
| `documentType` | Identifiant d'un type configuré (`idDocumentType`) |
| `motif` | Identifiant d'un motif (`idMotif`) |
| `employe` | Identifiant d'un employé |
| `search` | Recherche partielle sur `reference` |
| `dateDebut`, `dateFin` | bornes sur `dateCreation` |
| `page` | défaut `1` |
| `limit` | défaut `20`, max `100` |

Chaque `DocumentBrief` inclut `documentType` (résumé), `_count` (`liensDepuis`, `liensVers`, `valeursChamp`), `fichiers` (ids), `etatDeBesoin` et `demandeDomaine` (résumés).

### `GET /api/documents/meta`

Compteurs du tableau de bord : `total`, `arrivees`, `departs`, `enCours`, `traites`, `refuses`, `motifs`, `ordinateurs`, `employes`, `interventions`, `urgents`.

### `GET /api/documents/:id`

Détail complet : `fichiers`, `etatDeBesoin` (avec `typesEtatBesoin`, `motif`, `items`, `employe`, `intervention`…), `demandeDomaine`, `documentType` (avec `champs` triés), `valeursChamp` (avec `champ`), `liensDepuis` et `liensVers` (avec `relationType` et l'autre document).

### `POST /api/documents/etat-de-besoin`

Crée un état de besoin. Voir `backend/src/routes/documents.js:230` pour le schéma complet (`reference`, `version`, `typeDocument`, `division`, `statut`, `etatDeBesoin: { date, dateReception, idMotif, employe / idEmploye / nomComplet, items[] }`). Réponse `201`.

### `POST /api/documents/demande-domaine`

Crée une demande de domaine avec `demandeDomaine` (employé, poste de garde, domaine, raison, visa, signature). Réponse `201`.

### `POST /api/documents/libres`

Crée un document d'un type configuré. Voir [CONFIGURATION_GUIDE.md](CONFIGURATION_GUIDE.md).

| Propriété | Type | Requis | Règle |
|---|---|---|---|
| `reference` | string | oui | Non vide |
| `version` | string | non | `V1`..`V10` (défaut `V1`) |
| `typeDocument` | string | non | `ARRIVEE` (défaut) ou `DEPART` |
| `division` | string | non | `DIV1`..`DIV13` (défaut `DIV1`) ; `DEPART` ⇒ `DIV1` |
| `statut` | string | non | `EN_COURS` (défaut), `TRAITER`, `REFUSER` |
| `idDocumentType` | number | oui | Type existant **et actif** |
| `valeurs` | object | non | `{ "<cle_champ>": "<valeur>" }` |
| `liens` | array | non | `[{ idRelationType, idDocumentCible, inverse? }]` |

`typeFichier` est fixé à `AUTRE`. `enregistrerValeurs` et `creerLien` s'exécutent dans la **même transaction** que la création : en cas d'erreur de validation, rien n'est créé.

```json
{
  "reference": "BC-2026-001",
  "version": "V1",
  "typeDocument": "ARRIVEE",
  "division": "DIV1",
  "statut": "EN_COURS",
  "idDocumentType": 1,
  "valeurs": {
    "numero_de_commande": "BC-2026-001",
    "date_de_livraison": "2026-11-15",
    "montant_ht": "1250.5",
    "statut_d_approbation": "Approuvé",
    "livraison_complete": "false"
  },
  "liens": [
    { "idRelationType": 3, "idDocumentCible": 12 }
  ]
}
```

Réponse `201` : le document complet (avec `valeursChamp`, `liensDepuis`, `liensVers`).

**Valeurs** (`enregistrerValeurs` dans `backend/src/documentConfig.js`) :

- clés inconnues ⇒ `400 Champ inconnu : <cle>` ;
- toutes les valeurs existantes sont remplacées ;
- champ `obligatoire` vide ⇒ `400 Le champ « ... » est obligatoire.` ;
- `NOMBRE` ⇒ `Number.isFinite(Number(brut))`, stocké `String(n)` ;
- `DATE` ⇒ `Date.parse` valide, stocké `AAAA-MM-JJ` ;
- `BOOLEEN` ⇒ `"true"`, `"1"`, `"oui"`, `"yes"` (insensible à la casse) → `"true"`, sinon `"false"` ;
- `LISTE` ⇒ doit appartenir exactement aux options.

### `PATCH /api/documents/:id`

Met à jour tout ou partie d'un document. Propriétés acceptées : `reference`, `statut`, `typeDocument`, `version`, `division`, `idDocumentType` (`null` pour détacher), `etatDeBesoin`, `demandeDomaine`, `valeurs`.

- Règle `DEPART` ⇒ `DIV1` réappliquée sur la combinaison effective.
- Si `idDocumentType` change, les `ValeurChamp` existantes sont **effacées** avant d'enregistrer `body.valeurs`.
- `body.valeurs` sans type configuré ⇒ `400 Choisissez un type de document pour renseigner ses champs.`

```json
{ "valeurs": { "statut_d_approbation": "Rejeté", "livraison_complete": "true" } }
```

Réponse `200` : document complet. `404` si introuvable.

### `DELETE /api/documents/:id`

Réponse `204`. Supprime le document, ses fichiers physiques et ses données liées (cascade).

### Liens entre documents

#### `POST /api/documents/:id/liens`

```json
{ "idRelationType": 3, "idDocumentCible": 12 }
```

`creerLien` (`backend/src/documentConfig.js`) vérifie :

1. documents distincts, existants ;
2. relation active ;
3. compatibilité des types : `source → cible` direct, ou inverse **uniquement** si `sens === "BIDIRECTIONNEL"` (dans ce cas l'orientation est normalisée `source → cible`) ;
4. cardinalité `UN` : au plus un lien par `(idRelationType, idDocumentSource)` → `409` sinon.

Réponse `201` : objet `LienDocument`.

#### `DELETE /api/documents/liens/:idLien`

Réponse `204`.

### Pièces jointes

| Méthode | Chemin | Détail |
|---|---|---|
| `POST` | `/api/documents/:id/fichiers` | `multipart/form-data`, champ `file` ; `201` avec `FichierDocument`, accessible via `/uploads/<nom>` |
| `DELETE` | `/api/documents/fichiers/:idFichier` | `204`, supprime aussi le fichier physique |

---

## 3. Autres modules

Les détails complets des payloads se trouvent dans les routes correspondantes (`backend/src/routes/`). Résumé :

### Interventions — `/api/interventions`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste (query `search`, `formatage=TOUS\|avec\|sans`, `urgent=1\|0`) |
| `GET` | `/:id` | Fiche complète avec tâches, signatures, ordinateur, employé, formatage |
| `POST` | `/` | Crée une intervention rattachée à un état de besoin |
| `PATCH` | `/:id` | Met à jour l'intervention |
| `DELETE` | `/:id` | Supprime l'intervention |
| `POST` | `/:id/formatage` | Crée le formatage |
| `PATCH` | `/formatage/:idFormatage` | Met à jour le formatage |
| `DELETE` | `/formatage/:idFormatage` | Supprime le formatage |

### Ordinateurs — `/api/ordinateurs`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste (query `search`, `statut`) |
| `GET` | `/:id` | Détail avec stockages et affectations |
| `POST` | `/` | Crée un ordinateur |
| `PATCH` | `/:id` | Met à jour |
| `DELETE` | `/:id` | Supprime |
| `POST` | `/:id/affectations` | Affecte à un employé (`idEmploye`, `dateDebut`, `observation`) |
| `PATCH` | `/affectations/:idAffectation` | Clôture / modifie une affectation (`dateFin`, `observation`) |

### Employés — `/api/employes`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste (query `search`) |
| `GET` | `/:id` | Fiche complète (documents, interventions, affectations) |
| `POST` | `/` | Crée un employé |
| `PATCH` | `/:id` | Met à jour |
| `DELETE` | `/:id` | Supprime |

### Motifs — `/api/motifs`

| Méthode | Chemin | Rôle |
|---|---|---|
| `GET` | `/` | Liste (query `actif=true`) |
| `POST` | `/` | Crée un motif (`{ "nom": "..." }`) |
| `PATCH` | `/:id` | Met à jour (`nom`, `actif`) |
| `DELETE` | `/:id` | Supprime (`409` si utilisé par un état de besoin) |

---

## 4. Exemple de parcours complet (curl)

```bash
# 1. Créer deux types
curl -X POST http://localhost:3000/api/document-types \
  -H "Content-Type: application/json" \
  -d '{"nom":"Bon de commande","champs":[{"nom":"Numéro","type":"TEXTE","obligatoire":true}]}'

curl -X POST http://localhost:3000/api/document-types \
  -H "Content-Type: application/json" \
  -d '{"nom":"Facture"}'

# 2. Ajouter une relation bidirectionnelle (ids à adapter)
curl -X POST http://localhost:3000/api/relation-types \
  -H "Content-Type: application/json" \
  -d '{"idTypeSource":1,"idTypeCible":2,"libelle":"justifie","sens":"BIDIRECTIONNEL","cardinalite":"PLUSIEURS"}'

# 3. Créer un document personnalisé
curl -X POST http://localhost:3000/api/documents/libres \
  -H "Content-Type: application/json" \
  -d '{"reference":"BC-2026-001","idDocumentType":1,"valeurs":{"numero":"BC-2026-001"}}'

# 4. Créer une facture et la lier au bon de commande
curl -X POST http://localhost:3000/api/documents/libres \
  -H "Content-Type: application/json" \
  -d '{"reference":"FAC-2026-001","idDocumentType":2}'

curl -X POST http://localhost:3000/api/documents/3/liens \
  -H "Content-Type: application/json" \
  -d '{"idRelationType":1,"idDocumentCible":1}'

# 5. Filtrer les documents par type configuré
curl 'http://localhost:3000/api/documents?documentType=1'
```
