import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlarmClock,
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  CircleCheck,
  FilePlus2,
  FileText,
  ListChecks,
  Monitor,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { documentService } from '../../services'
import type { DashboardMeta, DocumentBrief } from '../../types'
import { STATUT_DOCUMENT, STATUT_DOCUMENT_STYLES, TYPE_DOCUMENT } from '../../utils/constants'
import { formatDate } from '../../utils/format'

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  to,
}: {
  label: string
  value: number
  icon: typeof FileText
  tone: string
  to?: string
}) {
  const inner = (
    <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition-all group-hover:border-slate-300 group-hover:shadow-md">
      <span className={`rounded-lg p-2.5 ${tone}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-2xl font-semibold leading-none text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{label}</p>
      </div>
      {to && <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-slate-500" />}
    </div>
  )
  if (!to) return inner
  return (
    <Link to={to} className="group block rounded-lg">
      {inner}
    </Link>
  )
}

export default function DashboardPage() {
  const [meta, setMeta] = useState<DashboardMeta | null>(null)
  const [recent, setRecent] = useState<DocumentBrief[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    setLoading(true)
    setError('')
    Promise.all([documentService.meta(), documentService.list({ limit: 6 })])
      .then(([m, l]) => {
        setMeta(m)
        setRecent(l.data)
      })
      .catch((e) =>
        setError(
          e instanceof Error && /fetch|network|Serveur|serveur/i.test(e.message)
            ? "Impossible de contacter le serveur. Le backend (port 3000) est-il démarré ?"
            : e instanceof Error
              ? e.message
              : 'Erreur de chargement',
        ),
      )
      .finally(() => setLoading(false))
  }, [reload])

  const quickActions = useMemo(
    () => [
      { to: '/documents/nouveau', label: 'Nouveau document', icon: FilePlus2 },
      { to: '/employes', label: 'Employés', icon: Users },
      { to: '/motifs', label: 'Motifs', icon: ListChecks },
    ],
    [],
  )

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={() => setReload((r) => r + 1)} />

  const m = meta!

  return (
    <div>
      <PageHeader
        title="Tableau de bord"
        subtitle="Vue d'ensemble de la gestion documentaire du département DM"
        actions={
          <Link to="/documents/nouveau">
            <Button>
              <FilePlus2 className="h-4 w-4" />
              Nouveau document
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Documents" value={m.total} icon={FileText} tone="bg-blue-50 text-blue-700" to="/documents" />
        <StatCard label="Arrivées" value={m.arrivees} icon={ArrowDownToLine} tone="bg-emerald-50 text-emerald-700" to="/documents?type=ARRIVEE" />
        <StatCard label="Départs" value={m.departs} icon={ArrowUpFromLine} tone="bg-violet-50 text-violet-700" to="/documents?type=DEPART" />
        <StatCard label="En cours" value={m.enCours} icon={FileText} tone="bg-amber-50 text-amber-700" to="/documents?statut=EN_COURS" />
        <StatCard label="Traités" value={m.traites} icon={CircleCheck} tone="bg-emerald-50 text-emerald-700" to="/documents?statut=TRAITER" />
        <StatCard label="Refusés" value={m.refuses} icon={XCircle} tone="bg-rose-50 text-rose-700" to="/documents?statut=REFUSER" />
        <StatCard label="Urgents" value={m.urgents} icon={AlarmClock} tone="bg-red-50 text-red-700" to="/interventions?etat=urgent" />
        <StatCard label="Interventions" value={m.interventions} icon={Wrench} tone="bg-sky-50 text-sky-700" to="/interventions" />
        <StatCard label="Ordinateurs en service" value={m.ordinateurs} icon={Monitor} tone="bg-emerald-50 text-emerald-700" to="/ordinateurs" />
        <StatCard label="Employés" value={m.employes} icon={Users} tone="bg-slate-100 text-slate-700" to="/employes" />
        <StatCard label="Motifs actifs" value={m.motifs} icon={ListChecks} tone="bg-violet-50 text-violet-700" to="/motifs" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card
          title="Actions rapides"
          subtitle="Créer un nouveau document"
          className="lg:col-span-1"
        >
          <div className="space-y-2">
            {quickActions.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
              >
                <span className="flex items-center gap-2">
                  <a.icon className="h-4 w-4" />
                  {a.label}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
          <div className="mt-4 rounded-md bg-slate-50 p-3 text-xs text-slate-500">
            {m.enCours} document(s) en cours de traitement sur {m.total}. {m.traites} traité(s), {m.refuses} refusé(s).
          </div>
        </Card>

        <Card
          title="Derniers documents"
          subtitle="Les documents les plus récents"
          action={
            <Link to="/documents" className="text-sm font-medium text-blue-700 hover:text-blue-800">
              Tout voir
            </Link>
          }
          className="lg:col-span-2"
        >
          {recent.length === 0 ? (
            <EmptyState
              title="Aucun document"
              message="Créez votre premier document pour démarrer."
              action={
                <Link to="/documents/nouveau/etat-de-besoin">
                  <Button size="sm">Créer un document</Button>
                </Link>
              }
            />
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="pb-2 pr-3 font-medium">Référence</th>
                  <th className="pb-2 pr-3 font-medium">Type</th>
                  <th className="pb-2 pr-3 font-medium">Division</th>
                  <th className="pb-2 pr-3 font-medium">Statut</th>
                  <th className="pb-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((d) => (
                  <tr key={d.idDocument} className="border-b border-slate-100 last:border-0">
                    <td className="py-2.5 pr-3">
                      <Link to={`/documents/${d.idDocument}`} className="font-medium text-blue-700 hover:underline">
                        {d.reference}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge tone={d.typeDocument === 'ARRIVEE' ? 'emerald' : 'violet'}>{TYPE_DOCUMENT[d.typeDocument]}</Badge>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">{d.division}</td>
                    <td className="py-2.5 pr-3">
                      <Badge tone="slate" className={STATUT_DOCUMENT_STYLES[d.statut]}>
                        {STATUT_DOCUMENT[d.statut]}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-slate-600">{formatDate(d.dateCreation)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>
    </div>
  )
}