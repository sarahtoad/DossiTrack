import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { Field } from '../../components/ui/Field'
import { Input } from '../../components/ui/inputs'
import { motifService } from '../../services'
import type { Motif } from '../../types'
import { formatDate } from '../../utils/format'

export default function MotifsPage() {
  const [rows, setRows] = useState<Motif[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [toDelete, setToDelete] = useState<Motif | null>(null)
  const [busy, setBusy] = useState(false)
  const [creating, setCreating] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const [formError, setFormError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<{ nom: string }>({ defaultValues: { nom: '' } })

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    motifService
      .list(showAll ? undefined : true)
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [showAll, reload])

  useEffect(load, [load])

  const create = handleSubmit(async ({ nom }) => {
    setFormError('')
    setCreating(true)
    try {
      await motifService.create(nom.trim())
      reset()
      setReload((r) => r + 1)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Erreur de création')
    } finally {
      setCreating(false)
    }
  })

  const toggle = async (m: Motif) => {
    try {
      await motifService.update(m.idMotif, { actif: !m.actif })
      setReload((r) => r + 1)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Erreur')
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true)
    try {
      await motifService.remove(toDelete.idMotif)
      setToDelete(null)
      setReload((r) => r + 1)
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Erreur de suppression')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Motifs"
        subtitle={`${rows.length} motif(s) — catégories de besoins réutilisables`}
        actions={
          <Button variant="secondary" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Actifs uniquement' : 'Afficher inactifs'}
          </Button>
        }
      />

      {formError && <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{formError}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Ajouter un motif" subtitle="Nouvelle catégorie de besoin">
          <form onSubmit={create} className="space-y-4">
            <Field label="Nom du motif" required error={errors.nom?.message}>
              <Input placeholder="Ex : Matériel informatique" {...register('nom', { required: 'Le nom est requis' })} />
            </Field>
            <Button type="submit" loading={creating} className="w-full">
              <Plus className="h-4 w-4" />
              Ajouter le motif
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-2">
          {loading ? (
            <Loading />
          ) : error ? (
            <Card>
              <ErrorState message={error} onRetry={() => setReload((r) => r + 1)} />
            </Card>
          ) : rows.length === 0 ? (
            <Card>
              <EmptyState title="Aucun motif" message="Créez votre premier motif pour structurer les états de besoin." />
            </Card>
          ) : (
            <Card>
              <ul className="divide-y divide-slate-100">
                {rows.map((m) => (
                  <li key={m.idMotif} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{m.nom}</p>
                      <p className="text-xs text-slate-500">
                        Créé le {formatDate(m.dateCreation)} · {m._count?.etatsDeBesoin ?? 0} état(s) de besoin
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {m.actif ? <Badge tone="emerald">Actif</Badge> : <Badge tone="slate">Inactif</Badge>}
                      <Button variant="secondary" size="sm" onClick={() => toggle(m)}>
                        {m.actif ? 'Désactiver' : 'Activer'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setToDelete(m)}
                        disabled={!!m._count?.etatsDeBesoin}
                        title={m._count?.etatsDeBesoin ? 'Suppression impossible : motif utilisé' : 'Supprimer'}
                        aria-label="Supprimer"
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Supprimer le motif"
        message={`Supprimer le motif « ${toDelete?.nom} » ?`}
      />
    </div>
  )
}