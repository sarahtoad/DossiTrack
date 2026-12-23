import type {
  CauseFormatage,
  Division,
  DonneeSauvegardee,
  Licence,
  ModeConnection,
  RaisonChangement,
  StatutAffectation,
  StatutDocument,
  StatutOrdinateur,
  TypeDocument,
  TypeEtat,
  TypeFichier,
  TypeMateriel,
  TypeSignatureFormatage,
  TypeSignatureIntervention,
  Version,
} from '../types'

export const TYPE_DOCUMENT: Record<TypeDocument, string> = {
  ARRIVEE: 'Arrivée',
  DEPART: 'Départ',
}

export const STATUT_DOCUMENT: Record<StatutDocument, string> = {
  EN_COURS: 'En cours',
  TRAITER: 'Traité',
  REFUSER: 'Refusé',
}

export const STATUT_DOCUMENT_STYLES: Record<StatutDocument, string> = {
  EN_COURS: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  TRAITER: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  REFUSER: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

export const VERSIONS = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6', 'V7', 'V8', 'V9', 'V10'] as const satisfies readonly Version[]

export const TYPE_ETAT: Record<TypeEtat, string> = {
  ACHAT: 'Achat',
  MAGASIN: 'Magasin',
  PRESTATION: 'Prestation',
  TRAVEAUX: 'Travaux',
}

export const TYPE_ETAT_OPTIONS = Object.keys(TYPE_ETAT) as TypeEtat[]

export const SIGNATURE_INTERVENTION: Record<TypeSignatureIntervention, string> = {
  INTERVENANT: 'Intervenant',
  UTILISATEUR: 'Utilisateur',
  CHEF_DEP_MAINTENANCE: "Chef dép. maintenance",
}

export const SIGNATURE_FORMATAGE: Record<TypeSignatureFormatage, string> = {
  RSSI: 'RSSI',
  INTERVENANT: 'Intervenant',
  UTILISATEUR: 'Utilisateur',
}

export const DIVISIONS = [
  'DIV1',
  'DIV2',
  'DIV3',
  'DIV4',
  'DIV5',
  'DIV6',
  'DIV7',
  'DIV8',
  'DIV9',
  'DIV10',
  'DIV11',
  'DIV12',
  'DIV13',
] as const satisfies readonly Division[]

export const TYPE_FICHIER: Record<TypeFichier, string> = {
  ETAT_DE_BESOIN: 'État de besoin',
  DEMANDE_DOMAINE: 'Demande de mot de passe de domaine',
  FICHE_INTERVENTION: "Fiche d'intervention",
  FIXHE_FORMATAGE: 'Fiche de formatage',
  DECHARGE: 'Décharge',
  FACTURE: 'Facture',
  AUTRE: 'Autre',
}

export const TYPE_MATERIEL: Record<TypeMateriel, string> = {
  UNITE_CENTRALE: 'Unité centrale',
  LAPTOP: 'Laptop',
  IMPRIMANTE: 'Imprimante',
  MONITEUR: 'Moniteur',
  LOGICIEL: 'Logiciel',
  AUTRE: 'Autre',
}

export const STATUT_ORDINATEUR: Record<StatutOrdinateur, string> = {
  EN_SERVICE: 'En service',
  EN_PANNE: 'En panne',
  EN_STOCK: 'En stock',
  REFORME: 'Réformé',
  PERDU: 'Perdu',
}

export const STATUT_ORDINATEUR_STYLES: Record<StatutOrdinateur, string> = {
  EN_SERVICE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  EN_PANNE: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  EN_STOCK: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  REFORME: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  PERDU: 'bg-orange-50 text-orange-700 ring-orange-600/20',
}

export const RAISON_CHANGEMENT: Record<RaisonChangement, string> = {
  EXPIRATION: 'Expiration',
  SECURITE: 'Sécurité',
  OMISSION: 'Omission',
  AUTRE: 'Autre',
}

export const CAUSE_FORMATAGE: Record<CauseFormatage, string> = {
  PANNE_CRASH: 'Panne / crash',
  MAUVAISE_MANIPULATION: 'Mauvaise manipulation',
  DYSFONCTIONNEMENT_OS: 'Dysfonctionnement OS',
  DYSFONCTIONNEMENT_APPLICATION: "Dysfonctionnement d'application",
  AUTRE: 'Autre',
}

export const MODE_CONNECTION: Record<ModeConnection, string> = {
  UTILISATEUR: 'Utilisateur',
  LOCAL: 'Local',
}

export const LICENCE: Record<Licence, string> = {
  OPEN_SOURCE: 'Open source',
  SANS_LICENCE: 'Sans licence',
  AVEC_LICENCE: 'Avec licence',
}

export const DONNEE_SAUVEGARDEE: Record<DonneeSauvegardee, string> = {
  DOC_UTILISATEUR: 'Documents utilisateur',
  FICHIER_BUREAUTIQUE: 'Fichiers bureautiques',
  AUTRE: 'Autre',
}

export const STATUT_AFFECTATION: Record<StatutAffectation, string> = {
  ACTIVE: 'Active',
  TERMINEE: 'Terminée',
}

export const SIGNATURE_INTERVENTION_OPTIONS = Object.keys(SIGNATURE_INTERVENTION) as TypeSignatureIntervention[]
export const SIGNATURE_FORMATAGE_OPTIONS = Object.keys(SIGNATURE_FORMATAGE) as TypeSignatureFormatage[]