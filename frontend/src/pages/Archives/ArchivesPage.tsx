import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Archive, Search } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { EmptyState, ErrorState, Loading, Pagination } from '../../components/ui/states'
import { Input } from '../../components/ui/inputs'
import { documentService } from '../../services'
import type { DocumentBrief } from '../../types'
import { STATUT_DOCUMENT, STATUT_DOCUMENT_STYLES, TYPE_DOCUMENT } from '../../utils/constants'
import { formatDate } from '../../utils/format'

export default function ArchivesPage() {
  const [statut, setStatut] = useState<'TRAITER' | 'REFUSER'>('TRAITER')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState<DocumentBrief[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    documentService
      .list({ statut, search: search || undefined, page, limit: 10 })
      .then((r) => {
        setRows(r.data)
        setTotal(r.total)
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [statut, search, page, reload])

  useEffect(load, [load])

  return (
    <div>
      <PageHeader
        title="Archives"
        subtitle={`${total} document(s) archivé(s)`}
        actions={
          <span className="text-sm text-slate-500">
            <Archive className="mr-1 inline h-4 w-4" />
            Documents traités et refusés
          </span>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm">
          {(['TRAITER', 'REFUSER'] as const).map((s) => (
            <button
              key={s}
              onClick={() => {
                setStatut(s)
                setPage(1)
              }}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                statut === s ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {STATUT_DOCUMENT[s]}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Rechercher (référence…)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setPage(1)}
            className="w-64 pl-9"
          />
        </div>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={() => setReload((r) => r + 1)} />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <EmptyState title="Aucun document archivé" message="Aucun document dans cette catégorie." />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">Référence</th>
                <th className="px-4 py-3 font-medium">Type</th>
                <th className="px-4 py-3 font-medium">Division</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.idDocument} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{d.reference}</td>
                  <td className="px-4 py-3">
                    <Badge tone={d.typeDocument === 'ARRIVEE' ? 'emerald' : 'violet'}>{TYPE_DOCUMENT[d.typeDocument]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{d.division}</td>
                  <td className="px-4 py-3">
                    <Badge className={STATUT_DOCUMENT_STYLES[d.statut]}>{STATUT_DOCUMENT[d.statut]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(d.dateCreation)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/documents/${d.idDocument}`}>
                      <Button variant="secondary" size="sm">
                        Consulter
                      </Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="border-t border-slate-200 px-4 py-3">
            <Pagination page={page} total={total} limit={10} onChange={setPage} />
          </div>
        </div>
      )}
    </div>
  )
}