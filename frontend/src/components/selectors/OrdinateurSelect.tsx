import { useEffect, useMemo, useState } from 'react'
import { Input, Select } from '../ui/inputs'
import { ordinateurService } from '../../services'
import type { Ordinateur } from '../../types'
import { draftDepuisOrdinateur, ordinateurVide, type OrdinateurDraft } from './ordinateurDraft'

function libelle(o: Ordinateur) {
  return `${o.marque} ${o.modele}${o.numeroInventaire ? ` — ${o.numeroInventaire}` : ''} (${o.numeroSerie})`
}

/**
 * Sélecteur d'ordinateur réutilisable pour les fiches de formatage.
 * Le formatage est facultatif : l'utilisateur peut ne rattacher aucun
 * ordinateur. Les informations matérielles sont reprises de la fiche sélectionnée.
 */
export function OrdinateurSelect({
  value,
  onChange,
  error,
}: {
  value: OrdinateurDraft
  onChange: (draft: OrdinateurDraft) => void
  error?: string
}) {
  const [ordinateurs, setOrdinateurs] = useState<Ordinateur[]>([])
  const [recherche, setRecherche] = useState('')

  useEffect(() => {
    ordinateurService
      .list()
      .then(setOrdinateurs)
      .catch(() => undefined)
  }, [])

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase()
    if (!q) return ordinateurs
    return ordinateurs.filter((o) =>
      [o.marque, o.modele, o.numeroInventaire, o.numeroSerie, o.stockage]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    )
  }, [ordinateurs, recherche])

  const set = (patch: Partial<OrdinateurDraft>) => onChange({ ...value, ...patch })

  return (
    <div className="space-y-3">
      <Input
        placeholder="Rechercher un ordinateur (marque, modèle, N° inventaire, N° série)"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
      />
      <Select
        value={value.idOrdinateur ?? ''}
        onChange={(e) => {
          const id = e.target.value ? Number(e.target.value) : undefined
          const o = ordinateurs.find((x) => x.idOrdinateur === id)
          // Les caractéristiques sont reprises de la fiche inventaire.
          onChange(o ? draftDepuisOrdinateur(o) : { ...ordinateurVide() })
        }}
      >
        <option value="">— Aucun ordinateur rattaché —</option>
        {filtres.map((o) => (
          <option key={o.idOrdinateur} value={o.idOrdinateur}>
            {libelle(o)}
          </option>
        ))}
      </Select>
      <p className="text-xs text-slate-500">
        Le formatage est facultatif. Si l'ordinateur n'est pas dans l'inventaire, laissez le champ vide
        et renseignez ses caractéristiques ci-dessous : il sera créé automatiquement.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Marque</label>
          <Input value={value.marque} onChange={(e) => set({ marque: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Modèle</label>
          <Input value={value.modele} onChange={(e) => set({ modele: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">N° série</label>
          <Input value={value.numeroSerie} onChange={(e) => set({ numeroSerie: e.target.value })} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Stockage (format libre)</label>
          <Input
            value={value.stockage}
            onChange={(e) => set({ stockage: e.target.value })}
            placeholder="Ex : SSD 250GB"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">Processeur</label>
          <Input
            value={value.processeur}
            onChange={(e) => set({ processeur: e.target.value })}
            placeholder="Ex : Intel Core i5"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">RAM</label>
          <Input value={value.ram} onChange={(e) => set({ ram: e.target.value })} placeholder="Ex : 8 Go" />
        </div>
        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium text-slate-700">Système d'exploitation</label>
          <Input
            value={value.systemeExploitation}
            onChange={(e) => set({ systemeExploitation: e.target.value })}
            placeholder="Ex : Windows 11 Pro"
          />
        </div>
      </div>

      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}