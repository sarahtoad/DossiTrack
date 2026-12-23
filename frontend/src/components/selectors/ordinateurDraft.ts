import type { Ordinateur } from '../../types'

export interface OrdinateurDraft {
  idOrdinateur?: number
  ordinateur?: Ordinateur | null
  /** Saisie rapide pour créer un ordinateur absent de l'inventaire. */
  marque: string
  modele: string
  numeroSerie: string
  stockage: string
  processeur: string
  ram: string
  systemeExploitation: string
}

export const ordinateurVide = (): OrdinateurDraft => ({
  idOrdinateur: undefined,
  ordinateur: null,
  marque: '',
  modele: '',
  numeroSerie: '',
  stockage: '',
  processeur: '',
  ram: '',
  systemeExploitation: '',
})

export function draftDepuisOrdinateur(o: Ordinateur): OrdinateurDraft {
  return {
    idOrdinateur: o.idOrdinateur,
    ordinateur: o,
    marque: o.marque,
    modele: o.modele,
    numeroSerie: o.numeroSerie,
    stockage: o.stockage ?? '',
    processeur: o.processeur ?? '',
    ram: o.ram ?? '',
    systemeExploitation: o.systemeExploitation ?? '',
  }
}

export function ordinateurVersPayload(d: OrdinateurDraft) {
  return {
    marque: d.marque.trim(),
    modele: d.modele.trim(),
    numeroSerie: d.numeroSerie.trim(),
    stockage: d.stockage.trim() || undefined,
    processeur: d.processeur.trim() || undefined,
    ram: d.ram.trim() || undefined,
    systemeExploitation: d.systemeExploitation.trim() || undefined,
  }
}