import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FileKey, Pencil, Plus, Trash2, X } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Modal } from '../../components/ui/Modal'
import { AncienneValeur } from '../../components/ui/AncienneValeur'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { Field } from '../../components/ui/Field'
import { Input, Select } from '../../components/ui/inputs'
import { employeService } from '../../services'
import type { DemandeDomaine, Division, EmployeBrief, StatutDocument, TypeDocument } from '../../types'
import { DIVISIONS, RAISON_CHANGEMENT, STATUT_DOCUMENT } from '../../utils/constants'
import { formatDate, fullName, initials } from '../../utils/format'

const schema = z.object({
  nom: z.string().min(1, 'Obligatoire'),
  prenom: z.string().min(1, 'Obligatoire'),
  poste: z.string().optional(),
  structure: z.string().optional(),
  service: z.string().optional(),
  numeroPoste: z.string().optional(),
  division: z.string().optional(),
  telephone: z.string().optional(),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
})
type Form = z.infer<typeof schema>

type DemandeAvecDocument = DemandeDomaine & {
  document?: { reference: string; typeDocument: TypeDocument; statut: StatutDocument }
}

export default function EmployesPage() {
  const [rows, setRows] = useState<EmployeBrief[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<EmployeBrief | null>(null)
  const [toDelete, setToDelete] = useState<EmployeBrief | null>(null)
  const [busy, setBusy] = useState(false)

  const [demandesFor, setDemandesFor] = useState<EmployeBrief | null>(null)
  const [demandes, setDemandes] = useState<DemandeAvecDocument[]>([])
  const [demandesLoading, setDemandesLoading] = useState(false)

  // La saisie est différée pour ne pas interroger l'API à chaque frappe.
  const [recherche, setRecherche] = useState('')

  useEffect(() => {
    setLoading(true)
    setError('')
    let annule = false
    const timer = setTimeout(() => {
      employeService
        .list(recherche || undefined)
        .then((r) => {
          // Ignore une réponse arrivée après une nouvelle saisie.
          if (annule) return
          setRows(r)
        })
        .catch((e) => {
          if (annule) return
          setError(e instanceof Error ? e.message : 'Erreur de chargement')
        })
        .finally(() => {
          if (!annule) setLoading(false)
        })
    }, 300)
    return () => {
      annule = true
      clearTimeout(timer)
    }
  }, [recherche, reload])

  const save = async (values: Form) => {
    setBusy(true)
    try {
      const payload = { ...values, division: (values.division || null) as Division | null }
      if (editing) await employeService.update(editing.idEmploye, payload)
      else await employeService.create(payload)
      setEditOpen(false)
      setReload((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d'enregistrement")
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true)
    try {
      await employeService.remove(toDelete.idEmploye)
      setToDelete(null)
      setReload((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de suppression')
    } finally {
      setBusy(false)
    }
  }

  const openDemandes = async (e: EmployeBrief) => {
    setDemandesFor(e)
    setDemandes([])
    setDemandesLoading(true)
    try {
      const emp = await employeService.get(e.idEmploye)
      setDemandes((emp.demandesDomaine ?? []) as DemandeAvecDocument[])
    } catch {
      setDemandes([])
    } finally {
      setDemandesLoading(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Employés"
        subtitle={`${rows.length} employé(s)`}
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setEditOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Nouvel employé
          </Button>
        }
      />

      <div className="mb-4 flex max-w-lg items-center gap-2">
        <Input
          placeholder="Rechercher (nom, poste, service, email…)"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
        {recherche && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRecherche('')}
            aria-label="Effacer la recherche"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={() => setReload((r) => r + 1)} />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <EmptyState title="Aucun employé" message="Ajoutez les employés pour les affecter et gérer les demandes." />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((e) => (
            <div key={e.idEmploye} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-800">
                  {initials(e.nom, e.prenom)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-900">{fullName(e)}</p>
                  <p className="truncate text-sm text-slate-500">{e.poste ?? '—'}</p>
                </div>
              </div>
              <dl className="mt-3 space-y-1 text-sm text-slate-600">
                <div className="flex justify-between">
                  <dt className="text-slate-400">N° poste</dt>
                  <dd className="font-medium text-slate-800">{e.numeroPoste ?? '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Structure</dt>
                  <dd>{e.structure ?? '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Service</dt>
                  <dd>{e.service ?? '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Division</dt>
                  <dd>{e.division ?? '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Contact</dt>
                  <dd className="truncate pl-2">{e.telephone ?? e.email ?? '—'}</dd>
                </div>
              </dl>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => openDemandes(e)}
                    className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 transition-colors hover:bg-blue-100"
                    title="Voir les demandes de mot de passe de domaine"
                  >
                    <FileKey className="h-3 w-3" />
                    {e._count?.demandesDomaine ?? 0} demande{(e._count?.demandesDomaine ?? 0) > 1 ? 's' : ''}
                  </button>
                  <Badge tone="slate">{e._count?.affectations ?? 0} affectations</Badge>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditing(e)
                      setEditOpen(true)
                    }}
                    aria-label="Modifier"
                  >
                    <Pencil className="h-4 w-4 text-slate-500" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setToDelete(e)} aria-label="Supprimer">
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <EmployeModal open={editOpen} onClose={() => setEditOpen(false)} editing={editing} busy={busy} onSave={save} />

      <Modal
        open={!!demandesFor}
        onClose={() => setDemandesFor(null)}
        title={`Demandes de mot de passe de domaine`}
        subtitle={
          demandesFor
            ? `de ${fullName(demandesFor)}${demandesFor.poste ? ` (${demandesFor.poste})` : ''}`
            : undefined
        }
        size="lg"
      >
        {demandesLoading ? (
          <p className="py-8 text-center text-sm text-slate-500">Chargement…</p>
        ) : demandes.length === 0 ? (
          <EmptyState title="Aucune demande" message="Cet employé n'a pas encore fait de demande de mot de passe de domaine." />
        ) : (
          <div className="space-y-3">
            {demandes.map((d) => (
              <div key={d.idDemande} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-900">{d.document?.reference ?? 'Document'}</p>
                  <Badge tone={d.document?.statut === 'TRAITER' ? 'emerald' : d.document?.statut === 'REFUSER' ? 'rose' : 'amber'}>
                    {d.document ? STATUT_DOCUMENT[d.document.statut] : '—'}
                  </Badge>
                </div>
                <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Date</dt>
                    <dd className="font-medium text-slate-800">{formatDate(d.dateDemande)}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Raison</dt>
                    <dd className="font-medium text-slate-800">{RAISON_CHANGEMENT[d.raisonChangement]}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Domaine</dt>
                    <dd className="font-medium text-slate-800">{d.domaine || '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Signé</dt>
                    <dd className="font-medium text-slate-800">{d.signatureDemandeur ? 'Oui' : 'Non'}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Supprimer l'employé"
        message={`Supprimer l'employé « ${fullName(toDelete)} » ?`}
      />
    </div>
  )
}

function EmployeModal({
  open,
  onClose,
  editing,
  busy,
  onSave,
}: {
  open: boolean
  onClose: () => void
  editing: EmployeBrief | null
  busy: boolean
  onSave: (values: Form) => void
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? {
          nom: editing.nom,
          prenom: editing.prenom,
          poste: editing.poste ?? '',
          structure: editing.structure ?? '',
          service: editing.service ?? '',
          numeroPoste: editing.numeroPoste ?? '',
          division: editing.division ?? '',
          telephone: editing.telephone ?? '',
          email: editing.email ?? '',
        }
      : {
          nom: '',
          prenom: '',
          poste: '',
          structure: '',
          service: '',
          numeroPoste: '',
          division: '',
          telephone: '',
          email: '',
        },
  })

  const submit = handleSubmit(onSave)

  // Affiche l'ancienne valeur d'un champ et permet de la remettre, tant qu'elle n'a pas changé.
  const ancienneValeur = (champ: keyof Form, valeurInitiale: string) => (
    <AncienneValeur
      ancienne={editing ? valeurInitiale : undefined}
      actuelle={String(watch(champ) ?? '')}
      onRestaurer={() => setValue(champ, valeurInitiale)}
    />
  )

  return (
    <Modal open={open} onClose={onClose} title={editing ? `Modifier un employé` : 'Nouvel employé'}>
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="Poste occupé" error={errors.poste?.message}>
          <Input {...register('poste')} />
          {ancienneValeur('poste', editing?.poste ?? '')}
        </Field>
        <Field label="N° poste" error={errors.numeroPoste?.message}>
          <Input {...register('numeroPoste')} />
          {ancienneValeur('numeroPoste', editing?.numeroPoste ?? '')}
        </Field>
        <Field label="Structure" error={errors.structure?.message}>
          <Input {...register('structure')} />
          {ancienneValeur('structure', editing?.structure ?? '')}
        </Field>
        <Field label="Service" error={errors.service?.message}>
          <Input {...register('service')} />
          {ancienneValeur('service', editing?.service ?? '')}
        </Field>
        <Field label="Nom" required error={errors.nom?.message}>
          <Input {...register('nom')} />
          {ancienneValeur('nom', editing?.nom ?? '')}
        </Field>
        <Field label="Prénom" required error={errors.prenom?.message}>
          <Input {...register('prenom')} />
          {ancienneValeur('prenom', editing?.prenom ?? '')}
        </Field>
        <Field label="Division" error={errors.division?.message}>
          <Select {...register('division')}>
            <option value="">—</option>
            {DIVISIONS.map((d: Division) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </Select>
          {ancienneValeur('division', editing?.division ?? '')}
        </Field>
        <Field label="Téléphone" error={errors.telephone?.message}>
          <Input {...register('telephone')} />
          {ancienneValeur('telephone', editing?.telephone ?? '')}
        </Field>
        <Field label="Email" error={errors.email?.message} className="sm:col-span-2">
          <Input {...register('email')} />
          {ancienneValeur('email', editing?.email ?? '')}
        </Field>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" loading={busy}>
            Enregistrer
          </Button>
        </div>
      </form>
    </Modal>
  )
}