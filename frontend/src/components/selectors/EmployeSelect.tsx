import { useEffect, useMemo, useState } from 'react'
import { Input, Select } from '../ui/inputs'
import { employeService } from '../../services'
import type { EmployeBrief } from '../../types'
import { DIVISIONS } from '../../utils/constants'
import type { Division } from '../../types'
import { draftDepuisEmploye, employeVide, type EmployeDraft, type ModeEmploye } from './employeDraft'

function libelle(e: EmployeBrief) {
  const poste = e.poste ? ` — ${e.poste}` : ''
  const service = e.service ? ` (${e.service})` : ''
  return `${e.nom} ${e.prenom}${poste}${service}`
}

/**
 * Sélecteur d'employé réutilisable : choisit un employé déjà enregistré ou saisit
 * un nouvel employé. Utilisé par tous les formulaires pour éviter de dupliquer la
 * logique de sélection ; la déduplication reste assurée par l'API.
 */
export function EmployeSelect({
  value,
  onChange,
  mode,
  onModeChange,
  error,
  nomLabel = 'Nom',
  prenomLabel = 'Prénom',
}: {
  value: EmployeDraft
  onChange: (draft: EmployeDraft) => void
  mode: ModeEmploye
  onModeChange: (mode: ModeEmploye) => void
  error?: string
  nomLabel?: string
  prenomLabel?: string
}) {
  const [employes, setEmployes] = useState<EmployeBrief[]>([])
  const [recherche, setRecherche] = useState('')

  useEffect(() => {
    employeService
      .list()
      .then(setEmployes)
      .catch(() => undefined)
  }, [])

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    if (!q) return employes
    return employes.filter((e) =>
      [e.nom, e.prenom, e.poste, e.service, e.structure, e.numeroPoste, e.email]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    )
  }, [employes, recherche])

  const set = (patch: Partial<EmployeDraft>) => onChange({ ...value, ...patch })

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        {(['EXISTANT', 'NOUVEAU'] as ModeEmploye[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => onModeChange(m)}
            className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition ${
              mode === m
                ? 'border-blue-600 bg-blue-50 text-blue-800'
                : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {m === 'EXISTANT' ? 'Employé existant' : 'Nouvel employé'}
          </button>
        ))}
      </div>

      {mode === 'EXISTANT' ? (
        <div className="space-y-2">
          <Input
            placeholder="Rechercher un employé (nom, poste, service…)"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
          />
          <Select
            value={value.idEmploye ?? ''}
            onChange={(e) => {
              const id = e.target.value ? Number(e.target.value) : undefined
              const employe = employes.find((x) => x.idEmploye === id)
              // La fiche sélectionnée devient la source de vérité : tout le
              // formulaire est rempli automatiquement.
              onChange(employe ? draftDepuisEmploye(employe) : { ...employeVide() })
            }}
          >
            <option value="">— Sélectionner un employé —</option>
            {filtres.map((e) => (
              <option key={e.idEmploye} value={e.idEmploye}>
                {libelle(e)}
              </option>
            ))}
          </Select>
          {filtres.length === 0 && (
            <p className="text-xs text-slate-500">
              Aucun employé trouvé. Choisissez « Nouvel employé » pour l'enregistrer.
            </p>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                {nomLabel} <span className="text-rose-500">*</span>
              </label>
              <Input value={value.nom} onChange={(e) => set({ nom: e.target.value, employe: null })} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                {prenomLabel} <span className="text-rose-500">*</span>
              </label>
              <Input
                value={value.prenom}
                onChange={(e) => set({ prenom: e.target.value, employe: null })}
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Si cet employé existe déjà, il sera retrouvé automatiquement : aucun doublon ne sera créé.
          </p>
        </>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Poste occupé</label>
          <Input
            value={value.poste}
            onChange={(e) => set({ poste: e.target.value })}
            placeholder="Ex : Chargé de bureau"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">N° poste</label>
          <Input
            value={value.numeroPoste}
            onChange={(e) => set({ numeroPoste: e.target.value })}
            placeholder="Ex : P-1042"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Structure</label>
          <Input
            value={value.structure}
            onChange={(e) => set({ structure: e.target.value })}
            placeholder="Ex : Direction SI"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Service</label>
          <Input
            value={value.service}
            onChange={(e) => set({ service: e.target.value })}
            placeholder="Ex : Maintenance"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Division</label>
          <Select
            value={value.division}
            onChange={(e) => set({ division: e.target.value as Division | '' })}
          >
            <option value="">— Non précisée —</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Téléphone</label>
          <Input value={value.telephone} onChange={(e) => set({ telephone: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
          <Input
            type="email"
            value={value.email}
            onChange={(e) => set({ email: e.target.value })}
            placeholder="nom@domaine.dz"
          />
        </div>
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}