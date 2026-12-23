export type TypeDocument = 'ARRIVEE' | 'DEPART'
export type StatutDocument = 'EN_COURS' | 'TRAITER' | 'REFUSER'
export type Version = 'V1' | 'V2' | 'V3' | 'V4' | 'V5' | 'V6' | 'V7' | 'V8' | 'V9' | 'V10'
export type TypeEtat = 'ACHAT' | 'MAGASIN' | 'PRESTATION' | 'TRAVEAUX'
export type TypeSignatureIntervention = 'INTERVENANT' | 'UTILISATEUR' | 'CHEF_DEP_MAINTENANCE'
export type TypeSignatureFormatage = 'RSSI' | 'INTERVENANT' | 'UTILISATEUR'
export type TypeFichier =
  | 'ETAT_DE_BESOIN'
  | 'DEMANDE_DOMAINE'
  | 'FICHE_INTERVENTION'
  | 'FIXHE_FORMATAGE'
  | 'DECHARGE'
  | 'FACTURE'
  | 'AUTRE'
export type RaisonChangement = 'EXPIRATION' | 'SECURITE' | 'OMISSION' | 'AUTRE'
export type StatutOrdinateur = 'EN_SERVICE' | 'EN_PANNE' | 'EN_STOCK' | 'REFORME' | 'PERDU'
export type TypeMateriel = 'UNITE_CENTRALE' | 'LAPTOP' | 'IMPRIMANTE' | 'MONITEUR' | 'LOGICIEL' | 'AUTRE'
export type CauseFormatage =
  | 'PANNE_CRASH'
  | 'MAUVAISE_MANIPULATION'
  | 'DYSFONCTIONNEMENT_OS'
  | 'DYSFONCTIONNEMENT_APPLICATION'
  | 'AUTRE'
export type ModeConnection = 'UTILISATEUR' | 'LOCAL'
export type Licence = 'OPEN_SOURCE' | 'SANS_LICENCE' | 'AVEC_LICENCE'
export type DonneeSauvegardee = 'DOC_UTILISATEUR' | 'FICHIER_BUREAUTIQUE' | 'AUTRE'
export type StatutAffectation = 'ACTIVE' | 'TERMINEE'
export type Division =
  | 'DPAN'
  | 'DIV1'
  | 'DMT'
  | 'DAG'
  | 'DMG'
  | 'DFC'
  | 'DDA'
  | 'DRHF'
  | 'DSNR'
  | 'DR'
  | 'DTC'
  | 'DEQM'
  | 'DGPMN'

export interface ApiError {
  error: string
}

export interface Motif {
  idMotif: number
  nom: string
  actif: boolean
  dateCreation: string
  dateModification: string
  _count?: { etatsDeBesoin: number }
}

export interface ItemBesoin {
  idItem?: number
  designation: string
  quantite: number
  observation?: string | null
}

export interface SignatureIntervention {
  idSignature?: number
  typeSignature: TypeSignatureIntervention
}

export interface SignatureFormatage {
  idSignature?: number
  typeSignature: TypeSignatureFormatage
}

export interface TacheEffectue {
  idTache?: number
  nomTache: string
}

export interface DonneeSauvegardeeFormatage {
  idDonnee?: number
  typeDonnee: DonneeSauvegardee
  autreDonnee?: string | null
}

export interface FicheFormatage {
  idFormatage: number
  idIntervention: number
  idOrdinateur?: number | null
  ordinateur?: Ordinateur | null
  idEmploye?: number | null
  employe?: EmployeBrief | null
  nomUtilisateur: string
  prenomUtilisateur: string
  division: Division
  numeroPoste: string
  causeFormatage: CauseFormatage
  autreCause?: string | null
  motif?: string | null
  intervenantInformatique: boolean
  nomIntervenant?: string | null
  utilisateur: boolean
  marqueEtModel: string
  numSerie: string
  precesseur?: string | null
  ram?: string | null
  disqueSsd?: string | null
  partitionOs?: string | null
  osInstalle?: string | null
  licenceOs?: string | null
  antivirusInstalle?: string | null
  pcConnecterReseau: boolean
  modeConnection: ModeConnection
  nomApplication?: string | null
  licence?: Licence | null
  donneesSauvegardees: DonneeSauvegardeeFormatage[]
  dateCreation: string
  dateModification: string
  dateEntree: string
  dateSortie?: string | null
  signateur: SignatureFormatage[]
}

export interface FicheInterventionBrief {
  idIntervention: number
  dateDebutIntervention: string
  dateFinIntervention?: string | null
  typeMateriel: TypeMateriel
  statut?: never
}

export interface FicheInterventionRow {
  idIntervention: number
  interventionUrgente: boolean
  signalePar: string
  typeMateriel: TypeMateriel
  utilisateur: string
  structure: string
  division: Division
  numeroPoste: string
  marqueModele: string
  numeroSerie: string
  nomIntervenant: string
  dateDebutIntervention: string
  dateFinIntervention?: string | null
  etatDeBesoin?: { document?: { reference: string; typeDocument: TypeDocument } } | null
  employe?: EmployeBrief | null
  formatage?: { idFormatage: number } | null
  _count?: { taches: number }
}

export interface FicheIntervention {
  idIntervention: number
  idEtat: number
  interventionUrgente: boolean
  signalePar: string
  apresEtatBesoin: boolean
  typeMateriel: TypeMateriel
  utilisateur: string
  structure: string
  division: Division
  numeroPoste: string
  marqueModele: string
  numeroSerie: string
  defautSignale: string
  defautConstater: string
  taches: TacheEffectue[]
  nomIntervenant: string
  materielTesterEnEtatMarche: boolean
  materielEnvoierParSuitMaintenance: boolean
  materielRecuParUtilisateur: boolean
  idOrdinateur?: number | null
  idEmploye?: number | null
  dateCreation: string
  dateModification: string
  dateDebutIntervention: string
  dateFinIntervention?: string | null
  etatDeBesoin?: EtatDeBesoin
  ordinateur?: Ordinateur | null
  employe?: EmployeBrief | null
  signatures: SignatureIntervention[]
  formatage?: FicheFormatage | null
}

export interface InterventionInput {
  idEtat: number
  interventionUrgente: boolean
  signalePar: string
  apresEtatBesoin: boolean
  typeMateriel: TypeMateriel
  utilisateur: string
  idEmploye: number
  structure: string
  division: Division
  numeroPoste: string
  marqueModele: string
  numeroSerie: string
  defautSignale: string
  defautConstater: string
  nomIntervenant: string
  materielTesterEnEtatMarche: boolean
  materielEnvoierParSuitMaintenance: boolean
  materielRecuParUtilisateur: boolean
  idOrdinateur: number | null
  ordinateur?: OrdinateurInput | null
  dateDebutIntervention: string
  dateFinIntervention: string | null
  taches: { nomTache: string }[]
  signateurs: TypeSignatureIntervention[]
}

export interface EtatDeBesoin {
  idEtat: number
  idDocument: number
  idMotif: number
  typesEtatBesoin: { typeEtat: TypeEtat }[]
  date: string
  dateReception: string
  employe?: EmployeBrief | null
  motif: Motif
  items: ItemBesoin[]
  document?: Document
  intervention?: FicheIntervention | null
}

export interface FichierDocument {
  idFichier: number
  idDocument: number
  nomFichier: string
  cheminFichier: string
  typeMime?: string | null
  taille?: number | null
  dateAjout: string
}

export interface EmployeBrief {
  idEmploye: number
  nom: string
  prenom: string
  poste?: string | null
  structure?: string | null
  service?: string | null
  numeroPoste?: string | null
  division?: Division | null
  telephone?: string | null
  email?: string | null
  _count?: { demandesDomaine: number; affectations: number }
}

export interface Employe extends EmployeBrief {
  dateCreation: string
  dateModification: string
  demandesDomaine?: DemandeDomaine[]
  etatsDeBesoin?: EtatDeBesoin[]
  affectations?: Affectation[]
  interventions?: FicheIntervention[]
}

export interface EmployeInput {
  nom: string
  prenom: string
  poste?: string
  structure?: string
  service?: string
  numeroPoste?: string
  division?: Division
  telephone?: string
  email?: string
}

export interface OrdinateurInput {
  numeroInventaire?: string
  numeroSerie?: string
  marque?: string
  modele?: string
  marqueModele?: string
  processeur?: string
  ram?: string
  stockage?: string
  systemeExploitation?: string
  adresseMac?: string
  adresseIp?: string
  domaine?: string
  observation?: string
}

export interface DemandeDomaine {
  idDemande: number
  idDocument: number
  idEmploye: number
  nomDemandeur: string
  prenomDemandeur: string
  division: Division
  service?: string | null
  departement?: string | null
  posteGarde?: string | null
  domaine?: string | null
  raisonChangement: RaisonChangement
  raisonAutre?: string | null
  visaSecteur: boolean
  signatureDemandeur: boolean
  dateDemande: string
  employe?: EmployeBrief
}

export interface Affectation {
  idAffectation: number
  idEmploye: number
  idOrdinateur: number
  dateDebut: string
  dateFin?: string | null
  statut: StatutAffectation
  observation?: string | null
  dateCreation: string
  employe?: EmployeBrief
  ordinateur?: OrdinateurBrief
}

export interface OrdinateurBrief {
  idOrdinateur: number
  numeroInventaire?: string | null
  numeroSerie: string
  marque: string
  modele: string
  statut: StatutOrdinateur
  _count?: { interventions: number }
}

export interface StockageOrdinateur {
  idStockage?: number
  type?: string | null
  capacite?: string | null
  observation?: string | null
}

export interface Ordinateur {
  idOrdinateur: number
  numeroInventaire?: string | null
  numeroSerie: string
  marque: string
  modele: string
  processeur?: string | null
  ram?: string | null
  stockage?: string | null
  systemeExploitation?: string | null
  adresseMac?: string | null
  adresseIp?: string | null
  domaine?: string | null
  statut: StatutOrdinateur
  observation?: string | null
  dateCreation: string
  dateModification: string
  affectations?: Affectation[]
  affectationActuelle?: Affectation | null
  interventions?: FicheIntervention[]
  stockages?: StockageOrdinateur[]
  _count?: { interventions: number }
}

export interface DocumentBrief {
  idDocument: number
  reference: string
  version: Version
  typeDocument: TypeDocument
  typeFichier: TypeFichier
  statut: StatutDocument
  division: Division
  dateCreation: string
  dateModification: string
  fichiers?: { idFichier: number }[]
  etatDeBesoin?: { idEtat: number; idMotif: number; typesEtatBesoin: { typeEtat: TypeEtat }[]; date: string; dateReception: string; motif?: { nom: string } | null } | null
  demandeDomaine?: { idDemande: number; nomDemandeur: string; prenomDemandeur: string } | null
}

export interface Document {
  idDocument: number
  reference: string
  version: Version
  typeDocument: TypeDocument
  typeFichier: TypeFichier
  statut: StatutDocument
  division: Division
  dateCreation: string
  dateModification: string
  fichiers: FichierDocument[]
  etatDeBesoin?: EtatDeBesoin | null
  demandeDomaine?: DemandeDomaine | null
}

export interface DocumentListResponse {
  data: DocumentBrief[]
  total: number
  page: number
  limit: number
}

export interface DashboardMeta {
  total: number
  arrivees: number
  departs: number
  enCours: number
  traites: number
  refuses: number
  motifs: number
  ordinateurs: number
  employes: number
  interventions: number
  urgents: number
}