import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FilePlus2, Search, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState, ErrorState, Loading, Pagination } from '../../components/ui/states'
import { Input, Select } from '../../components/ui/inputs'
import { documentService, employeService, motifService } from '../../services'
import type { DocumentBrief, EmployeBrief, Motif, StatutDocument, TypeDocument } from '../../types'
import { DIVISIONS, STATUT_DOCUMENT, STATUT_DOCUMENT_STYLES, TYPE_DOCUMENT, TYPE_ETAT } from '../../utils/constants'
import { formatDate } from '../../utils/format'

type Tab = 'TOUS' | TypeDocument

const tabs: Array<{ key: Tab; label: string }> = [
  { key: 'TOUS', label: 'Tous' },
  { key: 'ARRIVEE', label: 'Arrivées' },
  { key: 'DEPART', label: 'Départs' },
]

const LIMIT = 10

export default function DocumentsPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  // L'URL est l'unique source de verite des filtres : chaque changement de filtre
  // remet la page a 1, ce qui evite d'atterrir sur une page vide.
  const tab = ((searchParams.get('type') as Tab | null) ?? 'TOUS') satisfies Tab
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const search = searchParams.get('search') ?? ''
  const division = searchParams.get('division') ?? ''
  const motif = searchParams.get('motif') ?? ''
  const statut = searchParams.get('statut') ?? ''
  const employe = searchParams.get('employe') ?? ''
  const dateDebut = searchParams.get('dateDebut') ?? ''
  const dateFin = searchParams.get('dateFin') ?? ''

  // Recherche saisie localement, puis synchronisee dans l'URL (avec un delai pour
  // ne pas interroger l'API a chaque frappe).
  const [recherche, setRecherche] = useState(search)
  const [data, setData] = useState<{ rows: DocumentBrief[]; total: number }>({ rows: [], total: 0 })
  const [motifs, setMotifs] = useState<Motif[]>([])
  const [employes, setEmployes] = useState<EmployeBrief[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState<DocumentBrief | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    motifService.list(true).then(setMotifs).catch(() => undefined)
  }, [])

  useEffect(() => {
    employeService.list().then(setEmployes).catch(() => undefined)
  }, [])

  const updateParams = useCallback(
    (patch: Record<string, string | null | undefined>) => {
      const next = new URLSearchParams(searchParams)
      for (const [k, v] of Object.entries(patch)) {
        if (v == null || v === '') next.delete(k)
        else next.set(k, v)
      }
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams],
  )

  /** Applique un filtre et revient a la premiere page. */
  const setFiltre = useCallback(
    (nom: string, valeur: string) => updateParams({ [nom]: valeur, page: '1' }),
    [updateParams],
  )

  // Synchronise la saisie recherche apres un delai.
  useEffect(() => {
    if (recherche === search) return
    const timer = setTimeout(() => updateParams({ search: recherche, page: '1' }), 300)
    return () => clearTimeout(timer)
  }, [recherche, search, updateParams])

  // L'URL peut changer ailleurs (retour navigateur, onglet) : on resynchronise la saisie.
  useEffect(() => {
    setRecherche((prec) => (prec === search ? prec : search))
  }, [search])

  useEffect(() => {
    setLoading(true)
    setError('')
    let annule = false
    documentService
      .list({
        type: tab,
        statut: (statut || undefined) as StatutDocument | undefined,
        division: division || undefined,
        motif: motif || undefined,
        search: search || undefined,
        employe: employe ? Number(employe) : undefined,
        dateDebut: dateDebut || undefined,
        dateFin: dateFin || undefined,
        page,
        limit: LIMIT,
      })
      .then((r) => {
        // Ignore une reponse arrivee apres un changement de filtre.
        if (annule) return
        setData({ rows: r.data, total: r.total })
      })
      .catch((e) => {
        if (annule) return
        setError(e instanceof Error ? e.message : 'Erreur de chargement')
      })
      .finally(() => {
        if (!annule) setLoading(false)
      })
    return () => {
      annule = true
    }
  }, [tab, search, division, motif, statut, employe, dateDebut, dateFin, page])

  const setTab = (t: Tab) => updateParams(t === 'TOUS' ? { type: null, page: '1' } : { type: t, page: '1' })

  const resetFilters = () => {
    setRecherche('')
    updateParams({
      search: null,
      division: null,
      motif: null,
      statut: null,
      employe: null,
      dateDebut: null,
      dateFin: null,
      page: '1',
    })
  }

  const filtresActifs = Boolean(search || division || motif || statut || employe || dateDebut || dateFin)

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    try {
      await documentService.remove(toDelete.idDocument)
      setToDelete(null)
      setData((d) => ({ rows: d.rows.filter((r) => r.idDocument !== toDelete.idDocument), total: d.total - 1 }))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de suppression')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Documents"
        subtitle={`${data.total} document(s)`}
        actions={
          <Link to="/documents/nouveau">
            <Button>
              <FilePlus2 className="h-4 w-4" />
              Nouveau document
            </Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                tab === t.key ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Rechercher (référence, objet…)"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              className="w-64 pl-9"
            />
          </div>
          <Select value={division} onChange={(e) => setFiltre('division', e.target.value)} className="w-32">
            <option value="">Division</option>
            {DIVISIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          <Select value={motif} onChange={(e) => setFiltre('motif', e.target.value)} className="w-40">
            <option value="">Motif</option>
            {motifs.map((m) => (
              <option key={m.idMotif} value={m.idMotif}>
                {m.nom}
              </option>
            ))}
          </Select>
          <Select value={statut} onChange={(e) => setFiltre('statut', e.target.value)} className="w-32">
            <option value="">Statut</option>
            {Object.entries(STATUT_DOCUMENT).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={employe} onChange={(e) => setFiltre('employe', e.target.value)} className="w-48">
            <option value="">Employé : tous</option>
            {employes.map((emp) => (
              <option key={emp.idEmploye} value={emp.idEmploye}>
                {emp.nom} {emp.prenom}
                {emp.numeroPoste ? ` (${emp.numeroPoste})` : ''}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-1.5 text-sm text-slate-600">
            Du
            <Input
              type="date"
              value={dateDebut}
              onChange={(e) => setFiltre('dateDebut', e.target.value)}
              className="w-40"
              aria-label="Date de début"
            />
          </label>
          <label className="flex items-center gap-1.5 text-sm text-slate-600">
            au
            <Input
              type="date"
              value={dateFin}
              onChange={(e) => setFiltre('dateFin', e.target.value)}
              className="w-40"
              aria-label="Date de fin"
            />
          </label>
          {filtresActifs && (
            <Button variant="ghost" onClick={resetFilters}>
              Réinitialiser
            </Button>
          )}
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error && data.rows.length === 0 ? (
        <ErrorState message={error} onRetry={() => {}} />
      ) : data.rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <EmptyState
            title="Aucun document trouvé"
            message="Ajustez vos filtres ou créez un nouveau document."
            action={
              <Link to="/documents/nouveau">
                <Button size="sm">Créer un document</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">Référence</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Division</th>
                <th className="px-4 py-3 font-medium">Motif</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((d) => (
                <tr key={d.idDocument} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/documents/${d.idDocument}`} className="font-medium text-blue-700 hover:underline">
                      {d.reference}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={d.typeDocument === 'ARRIVEE' ? 'emerald' : 'violet'}>{TYPE_DOCUMENT[d.typeDocument]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{d.division || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {d.etatDeBesoin
                      ? d.etatDeBesoin.typesEtatBesoin.map((t) => TYPE_ETAT[t.typeEtat]).join(', ')
                      : d.demandeDomaine
                        ? 'Domaine'
                        : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge className={STATUT_DOCUMENT_STYLES[d.statut]}>{STATUT_DOCUMENT[d.statut]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(d.dateCreation)}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Link to={`/documents/${d.idDocument}`}>
                        <Button variant="secondary" size="sm">
                          Voir
                        </Button>
                      </Link>
                      <Button variant="ghost" size="sm" onClick={() => setToDelete(d)} aria-label="Supprimer">
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-200 px-4 py-3">
            <Pagination page={page} total={data.total} limit={LIMIT} onChange={(p) => updateParams({ page: String(p) })} />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Supprimer le document"
        message={`Voulez-vous vraiment supprimer le document « ${toDelete?.reference} » ? Cette action est irréversible.`}
      />
    </div>
  )
}