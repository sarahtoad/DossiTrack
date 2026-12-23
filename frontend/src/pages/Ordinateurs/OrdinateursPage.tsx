import { useCallback, useEffect, useState } from 'react'
import { Monitor, Plus, Trash2, UserPlus, X } from 'lucide-react'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Modal } from '../../components/ui/Modal'
import { AncienneValeur } from '../../components/ui/AncienneValeur'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { Field } from '../../components/ui/Field'
import { Input, Select, Textarea } from '../../components/ui/inputs'
import { employeService, ordinateurService } from '../../services'
import type { EmployeBrief, Ordinateur, StatutOrdinateur } from '../../types'
import { STATUT_ORDINATEUR, STATUT_ORDINATEUR_STYLES } from '../../utils/constants'
import { formatDate, fullName } from '../../utils/format'

const stockageSchema = z.object({
  type: z.string().optional(),
  capacite: z.string().optional(),
  observation: z.string().optional(),
})

const schema = z.object({
  numeroInventaire: z.string().optional(),
  numeroSerie: z.string().min(1, 'Obligatoire'),
  marque: z.string().min(1, 'Obligatoire'),
  modele: z.string().min(1, 'Obligatoire'),
  processeur: z.string().optional(),
  ram: z.string().optional(),
  stockages: z.array(stockageSchema).optional(),
  systemeExploitation: z.string().optional(),
  adresseMac: z.string().optional(),
  adresseIp: z.string().optional(),
  domaine: z.string().optional(),
  statut: z.enum(['EN_SERVICE', 'EN_PANNE', 'EN_STOCK', 'REFORME', 'PERDU']),
  observation: z.string().optional(),
})
type Form = z.infer<typeof schema>

const assignSchema = z.object({
  idEmploye: z.string().min(1, 'Sélectionnez un employé'),
  dateDebut: z.string().min(1, 'Obligatoire'),
  observation: z.string().optional(),
})
type AssignForm = z.infer<typeof assignSchema>

export default function OrdinateursPage() {
  const [rows, setRows] = useState<Ordinateur[]>([])
  const [employes, setEmployes] = useState<EmployeBrief[]>([])
  const [search, setSearch] = useState('')
  const [statut, setStatut] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<Ordinateur | null>(null)
  const [assignTarget, setAssignTarget] = useState<Ordinateur | null>(null)
  const [toDelete, setToDelete] = useState<Ordinateur | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    ordinateurService
      .list({ search: search || undefined, statut: statut || undefined })
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [search, statut, reload])

  useEffect(load, [load])

  useEffect(() => {
    employeService.list().then(setEmployes).catch(() => undefined)
  }, [])

  const saveComputer = async (values: Form) => {
    setBusy(true)
    try {
      if (editing) await ordinateurService.update(editing.idOrdinateur, values)
      else await ordinateurService.create(values)
      setEditOpen(false)
      setReload((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d'enregistrement")
    } finally {
      setBusy(false)
    }
  }

  const assign = async (values: AssignForm) => {
    if (!assignTarget) return
    setBusy(true)
    try {
      await ordinateurService.assign(assignTarget.idOrdinateur, {
        idEmploye: Number(values.idEmploye),
        dateDebut: values.dateDebut,
        observation: values.observation || null,
      })
      setAssignTarget(null)
      setReload((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d'affectation")
    } finally {
      setBusy(false)
    }
  }

  const endAffectation = async (ord: Ordinateur) => {
    if (!ord.affectationActuelle) return
    setBusy(true)
    try {
      await ordinateurService.updateAffectation(ord.affectationActuelle.idAffectation, { dateFin: new Date().toISOString().slice(0, 10) })
      setAssignTarget(null)
      setReload((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur")
    } finally {
      setBusy(false)
    }
  }

  const confirmDelete = async () => {
    if (!toDelete) return
    setBusy(true)
    try {
      await ordinateurService.remove(toDelete.idOrdinateur)
      setToDelete(null)
      setReload((r) => r + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de suppression')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Ordinateurs"
        subtitle={`${rows.length} machine(s)`}
        actions={
          <Button
            onClick={() => {
              setEditing(null)
              setEditOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Nouvel ordinateur
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Input placeholder="Rechercher (inventaire, série, poste…)" value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && setReload((r) => r + 1)} className="w-72" />
        <Select value={statut} onChange={(e) => setStatut(e.target.value)} className="w-40">
          <option value="">Tous les statuts</option>
          {(Object.keys(STATUT_ORDINATEUR) as StatutOrdinateur[]).map((s) => (
            <option key={s} value={s}>
              {STATUT_ORDINATEUR[s]}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <ErrorState message={error} onRetry={() => setReload((r) => r + 1)} />
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
          <EmptyState title="Aucun ordinateur" message="Enregistrez le parc informatique pour le suivre." />
        </div>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3 font-medium">Inventaire</th>
                <th className="px-4 py-3 font-medium">Marque / modèle</th>
                <th className="px-4 py-3 font-medium">N° série</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="px-4 py-3 font-medium">Affecté à</th>
                <th className="px-4 py-3 font-medium">Interventions</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.idOrdinateur} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{o.numeroInventaire || '—'}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {o.marque} {o.modele}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{o.numeroSerie}</td>
                  <td className="px-4 py-3">
                    <Badge className={STATUT_ORDINATEUR_STYLES[o.statut]}>{STATUT_ORDINATEUR[o.statut]}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{fullName(o.affectationActuelle?.employe)}</td>
                  <td className="px-4 py-3 text-slate-600">{o._count?.interventions ?? 0}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1">
                      <Button variant="secondary" size="sm" onClick={() => setAssignTarget(o)}>
                        <UserPlus className="h-3.5 w-3.5" />
                        Affecter
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditing(o)
                          setEditOpen(true)
                        }}
                      >
                        Modifier
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setToDelete(o)} aria-label="Supprimer">
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ComputerModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editing={editing}
        busy={busy}
        onSave={saveComputer}
      />

      <AssignModal
        open={!!assignTarget}
        onClose={() => setAssignTarget(null)}
        target={assignTarget}
        employes={employes}
        busy={busy}
        onAssign={assign}
        onEndAffectation={endAffectation}
      />

      <ConfirmDialog
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Supprimer l'ordinateur"
        message={`Supprimer « ${toDelete?.numeroInventaire || toDelete?.numeroSerie} » ? Les interventions associées seront conservées.`}
      />
    </div>
  )
}

function stockageResume(
  list?: { type?: string | null; capacite?: string | null; observation?: string | null }[],
) {
  return (list ?? [])
    .map((s) => [s.type, s.capacite].filter(Boolean).join(' ').trim())
    .filter(Boolean)
    .join(', ')
}

type ChampTexte =
  | 'numeroInventaire'
  | 'numeroSerie'
  | 'marque'
  | 'modele'
  | 'processeur'
  | 'ram'
  | 'systemeExploitation'
  | 'adresseMac'
  | 'adresseIp'
  | 'domaine'
  | 'observation'
  | 'statut'

function ComputerModal({
  open,
  onClose,
  editing,
  busy,
  onSave,
}: {
  open: boolean
  onClose: () => void
  editing: Ordinateur | null
  busy: boolean
  onSave: (values: Form) => void
}) {
  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<Form>({ resolver: zodResolver(schema) })

  const { fields, append, remove, replace } = useFieldArray({ control, name: 'stockages' })

  const stockagesOrigine =
    editing?.stockages && editing.stockages.length
      ? editing.stockages
      : editing?.stockage
        ? [{ type: '', capacite: editing.stockage, observation: '' }]
        : []

  useEffect(() => {
    if (!open) return
    reset({
      numeroInventaire: editing?.numeroInventaire ?? '',
      numeroSerie: editing?.numeroSerie ?? '',
      marque: editing?.marque ?? '',
      modele: editing?.modele ?? '',
      processeur: editing?.processeur ?? '',
      ram: editing?.ram ?? '',
      stockages: stockagesOrigine.map((s) => ({
        type: s.type ?? '',
        capacite: s.capacite ?? '',
        observation: s.observation ?? '',
      })),
      systemeExploitation: editing?.systemeExploitation ?? '',
      adresseMac: editing?.adresseMac ?? '',
      adresseIp: editing?.adresseIp ?? '',
      domaine: editing?.domaine ?? '',
      statut: editing?.statut ?? 'EN_STOCK',
      observation: editing?.observation ?? '',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, reset])

  const submit = handleSubmit((values) => {
    onSave({
      ...values,
      stockages: (values.stockages ?? []).filter(
        (s) => (s.type ?? '').trim() || (s.capacite ?? '').trim() || (s.observation ?? '').trim(),
      ),
    })
  })

  const ancienne = (champ: ChampTexte, valeur?: string | null) =>
    editing ? (
      <AncienneValeur
        ancienne={valeur}
        actuelle={watch(champ)}
        onRestaurer={() => setValue(champ, (valeur ?? '') as Form[ChampTexte])}
      />
    ) : null

  return (
    <Modal open={open} onClose={onClose} title={editing ? `Modifier ${editing.numeroInventaire || editing.numeroSerie}` : 'Nouvel ordinateur'} size="lg">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <Field label="N° inventaire" error={errors.numeroInventaire?.message}>
          <Input {...register('numeroInventaire')} />
          {ancienne('numeroInventaire', editing?.numeroInventaire)}
        </Field>
        <Field label="N° série" required error={errors.numeroSerie?.message}>
          <Input {...register('numeroSerie')} />
          {ancienne('numeroSerie', editing?.numeroSerie)}
        </Field>
        <Field label="Marque" required error={errors.marque?.message}>
          <Input {...register('marque')} />
          {ancienne('marque', editing?.marque)}
        </Field>
        <Field label="Modèle" required error={errors.modele?.message}>
          <Input {...register('modele')} />
          {ancienne('modele', editing?.modele)}
        </Field>
        <Field label="Processeur" error={errors.processeur?.message}>
          <Input {...register('processeur')} />
          {ancienne('processeur', editing?.processeur)}
        </Field>
        <Field label="RAM" error={errors.ram?.message}>
          <Input {...register('ram')} />
          {ancienne('ram', editing?.ram)}
        </Field>
        <Field label="Stockages" error={undefined} className="sm:col-span-2">
          <div className="space-y-2">
            {fields.length === 0 && (
              <p className="rounded-md bg-slate-50 px-4 py-4 text-center text-sm text-slate-500">
                Aucun stockage enregistré. Utilisez « Ajouter un stockage ».
              </p>
            )}
            {fields.map((f, i) => (
              <div key={f.id} className="grid grid-cols-12 items-start gap-2">
                <div className="col-span-3">
                  <Input placeholder="Type (SSD, HDD…)" {...register(`stockages.${i}.type`)} />
                </div>
                <div className="col-span-3">
                  <Input placeholder="Capacité (ex : 256 Go)" {...register(`stockages.${i}.capacite`)} />
                </div>
                <div className="col-span-5">
                  <Input placeholder="Remarque" {...register(`stockages.${i}.observation`)} />
                </div>
                <div className="col-span-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    type="button"
                    onClick={() => remove(i)}
                    aria-label="Retirer le stockage"
                  >
                    <X className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </div>
            ))}
            <Button
              variant="secondary"
              size="sm"
              type="button"
              onClick={() => append({ type: '', capacite: '', observation: '' })}
            >
              <Plus className="h-3.5 w-3.5" />
              Ajouter un stockage
            </Button>
          </div>
          {editing && (
            <AncienneValeur
              ancienne={stockageResume(stockagesOrigine)}
              actuelle={stockageResume(watch('stockages'))}
              onRestaurer={() =>
                replace(
                  stockagesOrigine.map((s) => ({
                    type: s.type ?? '',
                    capacite: s.capacite ?? '',
                    observation: s.observation ?? '',
                  })),
                )
              }
            />
          )}
        </Field>
        <Field label="Système d'exploitation" error={errors.systemeExploitation?.message}>
          <Input {...register('systemeExploitation')} />
          {ancienne('systemeExploitation', editing?.systemeExploitation)}
        </Field>
        <Field label="Adresse MAC" error={errors.adresseMac?.message}>
          <Input {...register('adresseMac')} />
          {ancienne('adresseMac', editing?.adresseMac)}
        </Field>
        <Field label="Adresse IP" error={errors.adresseIp?.message}>
          <Input {...register('adresseIp')} />
          {ancienne('adresseIp', editing?.adresseIp)}
        </Field>
        <Field label="Domaine" error={errors.domaine?.message}>
          <Input {...register('domaine')} />
          {ancienne('domaine', editing?.domaine)}
        </Field>
        <Field label="Statut" required error={errors.statut?.message}>
          <Select {...register('statut')}>
            {(Object.keys(STATUT_ORDINATEUR) as StatutOrdinateur[]).map((s) => (
              <option key={s} value={s}>
                {STATUT_ORDINATEUR[s]}
              </option>
            ))}
          </Select>
          {ancienne('statut', editing?.statut)}
        </Field>
        <Field label="Observation" error={errors.observation?.message} className="sm:col-span-2">
          <Textarea rows={2} {...register('observation')} />
          {ancienne('observation', editing?.observation)}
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

function AssignModal({
  open,
  onClose,
  target,
  employes,
  busy,
  onAssign,
  onEndAffectation,
}: {
  open: boolean
  onClose: () => void
  target: Ordinateur | null
  employes: EmployeBrief[]
  busy: boolean
  onAssign: (values: AssignForm) => void
  onEndAffectation: (ord: Ordinateur) => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssignForm>({
    resolver: zodResolver(assignSchema),
    defaultValues: { idEmploye: '', dateDebut: new Date().toISOString().slice(0, 10), observation: '' },
  })

  const submit = handleSubmit(onAssign)

  return (
    <Modal open={open} onClose={onClose} title={`Affectation — ${target?.numeroInventaire || target?.numeroSerie || ''}`}>
      {target?.affectationActuelle && (
        <div className="mb-4 flex items-center justify-between gap-3 rounded-md bg-amber-50 px-4 py-3 text-sm">
          <div>
            <p className="font-medium text-amber-800">Affectation en cours</p>
            <p className="text-amber-700">
              {fullName(target.affectationActuelle.employe)} depuis le {formatDate(target.affectationActuelle.dateDebut)}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onEndAffectation(target)}
            loading={busy}
          >
            Terminer
          </Button>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <Field label="Employé" required error={errors.idEmploye?.message}>
          <Select {...register('idEmploye')}>
            <option value="">Sélectionner un employé…</option>
            {employes.map((e) => (
              <option key={e.idEmploye} value={e.idEmploye}>
                {e.nom} {e.prenom}
                {e.poste ? ` — ${e.poste}` : ''}
                {e.numeroPoste ? ` (${e.numeroPoste})` : ''}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date de début" required error={errors.dateDebut?.message}>
          <Input type="date" {...register('dateDebut')} />
        </Field>
        <Field label="Observation" error={errors.observation?.message}>
          <Textarea rows={2} {...register('observation')} />
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" loading={busy}>
            <Monitor className="h-4 w-4" />
            Affecter
          </Button>
        </div>
      </form>
    </Modal>
  )
}