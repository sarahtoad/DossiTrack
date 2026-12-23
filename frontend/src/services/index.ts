import type {
  Affectation,
  ChampDocument,
  DashboardMeta,
  Document,
  DocumentListResponse,
  DocumentType,
  Employe,
  EmployeBrief,
  FichierDocument,
  FicheIntervention,
  FicheInterventionRow,
  InterventionInput,
  Motif,
  Ordinateur,
  RelationType,
  StatutDocument,
  TypeDocument,
} from '../types'
import { api } from './api'

export const documentService = {
  list: (params?: {
    type?: TypeDocument | 'TOUS'
    statut?: StatutDocument | 'TOUS'
    division?: string
    documentType?: number | string
    motif?: string
    search?: string
    employe?: number | 'TOUS'
    dateDebut?: string
    dateFin?: string
    page?: number
    limit?: number
  }) => api.get<DocumentListResponse>('/documents', params),

  meta: () => api.get<DashboardMeta>('/documents/meta'),

  get: (id: number) => api.get<Document>(`/documents/${id}`),

  createEtatDeBesoin: (payload: unknown) => api.post<Document>('/documents/etat-de-besoin', payload),

  createDemandeDomaine: (payload: unknown) => api.post<Document>('/documents/demande-domaine', payload),

  createLibre: (payload: unknown) => api.post<Document>('/documents/libres', payload),

  addLien: (id: number, payload: { idRelationType: number; idDocumentCible: number }) =>
    api.post<unknown>(`/documents/${id}/liens`, payload),

  removeLien: (idLien: number) => api.delete(`/documents/liens/${idLien}`),

  updateStatut: (id: number, statut: StatutDocument) => api.patch<Document>(`/documents/${id}`, { statut }),

  update: (id: number, payload: unknown) => api.patch<Document>(`/documents/${id}`, payload),

  remove: (id: number) => api.delete(`/documents/${id}`),

  uploadFichier: (id: number, form: FormData) => api.upload<FichierDocument>(`/documents/${id}/fichiers`, form),

  removeFichier: (idFichier: number) => api.delete(`/documents/fichiers/${idFichier}`),
}

export const documentTypeService = {
  list: (actif?: boolean) => api.get<DocumentType[]>('/document-types', { actif }),
  create: (payload: {
    nom: string
    code?: string
    description?: string
    couleur?: string
    champs?: Array<{ nom: string; cle?: string; type: string; options?: string; obligatoire?: boolean; ordre?: number }>
  }) => api.post<DocumentType>('/document-types', payload),
  update: (id: number, payload: Partial<DocumentType>) => api.patch<DocumentType>(`/document-types/${id}`, payload),
  remove: (id: number) => api.delete(`/document-types/${id}`),
}

export const champService = {
  create: (
    idDocumentType: number,
    payload: { nom: string; cle?: string; type: string; options?: string; obligatoire?: boolean; ordre?: number },
  ) => api.post<ChampDocument>(`/document-types/${idDocumentType}/champs`, payload),
  update: (
    id: number,
    payload: Partial<Pick<ChampDocument, 'nom' | 'cle' | 'type' | 'options' | 'obligatoire' | 'ordre'>>,
  ) => api.patch<ChampDocument>(`/champs/${id}`, payload),
  remove: (id: number) => api.delete(`/champs/${id}`),
}

export const relationTypeService = {
  list: (actif?: boolean) => api.get<RelationType[]>('/relation-types', { actif }),
  create: (payload: {
    idTypeSource: number
    idTypeCible: number
    libelle: string
    sens?: string
    cardinalite?: string
  }) => api.post<RelationType>('/relation-types', payload),
  update: (id: number, payload: Partial<RelationType>) => api.patch<RelationType>(`/relation-types/${id}`, payload),
  remove: (id: number) => api.delete(`/relation-types/${id}`),
}

export const motifService = {
  list: (actif?: boolean) => api.get<Motif[]>('/motifs', { actif }),
  create: (nom: string) => api.post<Motif>('/motifs', { nom }),
  update: (id: number, payload: { nom?: string; actif?: boolean }) => api.patch<Motif>(`/motifs/${id}`, payload),
  remove: (id: number) => api.delete(`/motifs/${id}`),
}

export const employeService = {
  list: (search?: string) => api.get<EmployeBrief[]>('/employes', { search }),
  get: (id: number) => api.get<Employe>(`/employes/${id}`),
  create: (payload: unknown) => api.post<Employe>('/employes', payload),
  update: (id: number, payload: Partial<Employe>) => api.patch<Employe>(`/employes/${id}`, payload),
  remove: (id: number) => api.delete(`/employes/${id}`),
}

export const ordinateurService = {
  list: (params?: { search?: string; statut?: string }) =>
    api.get<Ordinateur[]>('/ordinateurs', params),
  get: (id: number) => api.get<Ordinateur>(`/ordinateurs/${id}`),
  create: (payload: unknown) => api.post<Ordinateur>('/ordinateurs', payload),
  update: (id: number, payload: Partial<Ordinateur>) => api.patch<Ordinateur>(`/ordinateurs/${id}`, payload),
  remove: (id: number) => api.delete(`/ordinateurs/${id}`),
  assign: (id: number, payload: { idEmploye: number; dateDebut: string; observation?: string | null }) =>
    api.post<Affectation>(`/ordinateurs/${id}/affectations`, payload),
  updateAffectation: (idAffectation: number, payload: { dateFin?: string; observation?: string }) =>
    api.patch<Affectation>(`/ordinateurs/affectations/${idAffectation}`, payload),
}

export const interventionService = {
  list: (params?: { search?: string; formatage?: 'TOUS' | 'avec' | 'sans'; urgent?: '1' | '0' }) =>
    api.get<FicheInterventionRow[]>('/interventions', params),
  get: (id: number) => api.get<FicheIntervention>(`/interventions/${id}`),
  create: (payload: InterventionInput) => api.post<FicheIntervention>('/interventions', payload),
  update: (id: number, payload: Partial<InterventionInput>) =>
    api.patch<FicheIntervention>(`/interventions/${id}`, payload),
  remove: (id: number) => api.delete(`/interventions/${id}`),
  createFormatage: (id: number, payload: unknown) => api.post<unknown>(`/interventions/${id}/formatage`, payload),
  updateFormatage: (idFormatage: number, payload: unknown) =>
    api.patch<unknown>(`/interventions/formatage/${idFormatage}`, payload),
  removeFormatage: (idFormatage: number) => api.delete(`/interventions/formatage/${idFormatage}`),
}