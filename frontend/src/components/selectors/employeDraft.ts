import type { Division, EmployeBrief } from '../../types'

export type ModeEmploye = 'EXISTANT' | 'NOUVEAU'

export interface EmployeDraft {
  idEmploye?: number
  employe?: EmployeBrief | null
  nom: string
  prenom: string
  poste: string
  structure: string
  service: string
  numeroPoste: string
  division: Division | ''
  telephone: string
  email: string
}

export const employeVide = (): EmployeDraft => ({
  idEmploye: undefined,
  employe: null,
  nom: '',
  prenom: '',
  poste: '',
  structure: '',
  service: '',
  numeroPoste: '',
  division: '',
  telephone: '',
  email: '',
})

/** Champs d'un employé prêts à être envoyés à l'API. */
export function employeVersPayload(draft: EmployeDraft) {
  return {
    poste: draft.poste || undefined,
    structure: draft.structure || undefined,
    service: draft.service || undefined,
    numeroPoste: draft.numeroPoste || undefined,
    division: (draft.division || undefined) as Division | undefined,
    telephone: draft.telephone || undefined,
    email: draft.email || undefined,
  }
}

/** Reconstruit une saisie à partir d'un employé enregistré. */
export function draftDepuisEmploye(employe: EmployeBrief): EmployeDraft {
  return {
    idEmploye: employe.idEmploye,
    employe,
    nom: employe.nom,
    prenom: employe.prenom,
    poste: employe.poste ?? '',
    structure: employe.structure ?? '',
    service: employe.service ?? '',
    numeroPoste: employe.numeroPoste ?? '',
    division: employe.division ?? '',
    telephone: employe.telephone ?? '',
    email: employe.email ?? '',
  }
}