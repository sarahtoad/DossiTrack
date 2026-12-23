import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlarmClock, CheckCircle2, Search, Wrench, XCircle } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { Input, Select } from '../../components/ui/inputs'
import { interventionService } from '../../services'
import type { FicheInterventionRow } from '../../types'
import { TYPE_MATERIEL } from '../../utils/constants'
import { formatDateTime } from '../../utils/format'

type FiltreFormatage = 'TOUS' | 'avec' | 'sans'

export default function InterventionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [rows, setRows] = useState<FicheInterventionRow[]>([])
  const [search, setSearch] = useState('')
  const [urgentes, setUrgentes] = useState(() => searchParams.get('urgent') === '1')
  const [formatage, setFormatage] = useState<FiltreFormatage>(() => {
    const v = searchParams.get('formatage')
    return v === 'avec' || v === 'sans' ? v : 'TOUS'
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  // Le filtre formatage a trois états et se combine librement avec "urgentes".
  const filtres = useMemo(
    () => ({
      formatage: formatage === 'TOUS' ? undefined : formatage,
      urgent: urgentes ? ('1' as const) : undefined,
    }),
    [formatage, urgentes],
  )

  useEffect(() => {
    const params: Record<string, string> = {}
    if (filtres.formatage) params.formatage = filtres.formatage
    if (filtres.urgent) params.urgent = filtres.urgent
    setSearchParams(params, { replace: true })
  }, [filtres, setSearchParams])

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    interventionService
      .list({ search: search || undefined, ...filtres })
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [search, filtres, reload])

  useEffect(load, [load])

  const toggleUrgentes = () => setUrgentes((v) => !v)

  return (
    <div>
      <PageHeader title="Interventions" subtitle={`${rows.length} fiche(s)`} />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Rechercher (utilisateur, poste, matériel…)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setReload((r) => r + 1)}
            className="w-72 pl-9"
          />
        </div>
        <Select
          value={formatage}
          onChange={(e) => setFormatage(e.target.value as FiltreFormatage)}
          className="w-56"
          aria-label="Filtrer par formatage"
        >
          <option value="TOUS">Formatage : tous</option>
          <option value="avec">Avec formatage</option>
          <option value="sans">Sans formatage</option>
        </Select>
        <button
          onClick={toggleUrgentes}
          className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
            urgentes ? 'border-red-400 bg-red-50 text-red-800' : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <AlarmClock className="h-4 w-4" />
          Urgentes
        </button>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={() => setReload((r) => r + 1)} />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <EmptyState
            title="Aucune intervention"
            message="Une fiche d'intervention se crée à partir d'un état de besoin arrivée : ouvrez l'état de besoin puis cliquez sur « Créer une intervention »."
            action={
              <Link to="/documents?type=ARRIVEE">
                <Button size="sm">Voir les états de besoin</Button>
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
                <th className="px-4 py-3 font-medium">Matériel</th>
                <th className="px-4 py-3 font-medium">Utilisateur</th>
                <th className="px-4 py-3 font-medium">Poste</th>
                <th className="px-4 py-3 font-medium">Tâches</th>
                <th className="px-4 py-3 font-medium">Formatage</th>
                <th className="px-4 py-3 font-medium">Début</th>
                <th className="px-4 py-3 font-medium">Fin</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => (
                <tr key={f.idIntervention} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/interventions/${f.idIntervention}`} className="font-medium text-blue-700 hover:underline">
                      {f.etatDeBesoin?.document?.reference ?? '—'}
                    </Link>
                    {f.interventionUrgente && (
                      <Badge tone="rose" className="ml-2">
                        Urgente
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{TYPE_MATERIEL[f.typeMateriel]}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {f.utilisateur}
                    <span className="block text-xs text-slate-400">{f.nomIntervenant}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{f.numeroPoste || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{f._count?.taches ?? 0}</td>
                  <td className="px-4 py-3">
                    {f.formatage ? (
                      <Badge tone="emerald">
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        Formatage effectué
                      </Badge>
                    ) : (
                      <Badge tone="slate">
                        <XCircle className="mr-1 h-3 w-3" />
                        Sans formatage
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(f.dateDebutIntervention)}</td>
                  <td className="px-4 py-3 text-slate-600">{f.dateFinIntervention ? formatDateTime(f.dateFinIntervention) : '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/interventions/${f.idIntervention}`}>
                      <Button variant="secondary" size="sm">
                        <Wrench className="h-3.5 w-3.5" />
                        Voir
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}