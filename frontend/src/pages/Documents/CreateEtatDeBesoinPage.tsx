import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field } from '../../components/ui/Field'
import { Input, Select } from '../../components/ui/inputs'
import { EmployeSelect } from '../../components/selectors/EmployeSelect'
import { employeVide, employeVersPayload } from '../../components/selectors/employeDraft'
import type { ModeEmploye } from '../../components/selectors/employeDraft'
import { documentService, motifService } from '../../services'
import type { Motif, TypeDocument, TypeEtat } from '../../types'
import { DIVISIONS, TYPE_DOCUMENT, TYPE_ETAT, TYPE_ETAT_OPTIONS, VERSIONS } from '../../utils/constants'
import { todayInputValue } from '../../utils/format'

const generalSchema = z.object({
  reference: z.string().min(1, 'La référence est requise'),
  version: z.enum(VERSIONS),
  typeDocument: z.enum(['ARRIVEE', 'DEPART']),
  division: z.enum(DIVISIONS),
  date: z.string().min(1, 'La date est requise'),
  dateReception: z.string().min(1, 'La date de réception est requise'),
})
type GeneralForm = z.infer<typeof generalSchema>

interface ItemForm {
  designation: string
  quantite: number
  observation: string
}
interface MotifEntry {
  idMotif: number | null
  nom: string
  items: ItemForm[]
}

const emptyItem = (): ItemForm => ({ designation: '', quantite: 1, observation: '' })

const steps = [
  { title: 'Type & référence', index: 0 },
  { title: 'Détails de l’état', index: 1 },
  { title: 'Employé demandeur', index: 2 },
  { title: 'Motif & besoins', index: 3 },
  { title: 'Validation', index: 4 },
]

export default function CreateEtatDeBesoinPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const typeParam: TypeDocument = searchParams.get('type') === 'DEPART' ? 'DEPART' : 'ARRIVEE'
  const [step, setStep] = useState(0)
  const [typeEtats, setTypeEtats] = useState<TypeEtat[]>(['ACHAT'])
  const [typeEtatError, setTypeEtatError] = useState('')
  const [modeEmploye, setModeEmploye] = useState<ModeEmploye>('EXISTANT')
  const [employe, setEmploye] = useState(employeVide())
  const [employeError, setEmployeError] = useState('')
  const [motifs, setMotifs] = useState<Motif[]>([])
  const [selected, setSelected] = useState<MotifEntry | null>(null)
  const [motifError, setMotifError] = useState('')
  const [newMotif, setNewMotif] = useState('')
  const [creatingMotif, setCreatingMotif] = useState(false)
  const [saving, setSaving] = useState(false)
  const [serviceError, setServiceError] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    trigger,
    formState: { errors },
  } = useForm<GeneralForm>({
    resolver: zodResolver(generalSchema),
    defaultValues: {
      reference: '',
      version: 'V1',
      typeDocument: typeParam,
      division: 'DIV1',
      date: todayInputValue(),
      dateReception: todayInputValue(),
    },
  })

  useEffect(() => {
    motifService
      .list(true)
      .then(setMotifs)
      .catch(() => setMotifError('Impossible de charger les motifs'))
  }, [])

  const watchType = watch('typeDocument')
  const isDepart = watchType === 'DEPART'

  const toggleTypeEtat = (t: TypeEtat) => {
    setTypeEtatError('')
    setTypeEtats((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
  }

  const ensureMotif = (idMotif: number) => {
    if (selected && selected.idMotif !== idMotif) {
      setMotifError("Un état de besoin ne peut comporter qu'un seul motif. Retirez d'abord le motif actuel.")
      return
    }
    setSelected({ idMotif, nom: motifs.find((m) => m.idMotif === idMotif)?.nom ?? '', items: [] })
    setMotifError('')
  }

  const removeMotif = () => {
    setSelected(null)
    setMotifError('')
  }

  const updateEntry = (patch: Partial<MotifEntry>) =>
    setSelected((prev) => (prev ? { ...prev, ...patch } : prev))

  const addItem = () =>
    updateEntry({ items: [...(selected?.items ?? []), emptyItem()] })

  const updateItem = (index: number, patch: Partial<ItemForm>) =>
    updateEntry({
      items: (selected?.items ?? []).map((it, i) => (i === index ? { ...it, ...patch } : it)),
    })

  const removeItem = (index: number) =>
    updateEntry({ items: (selected?.items ?? []).filter((_, i) => i !== index) })

  const createMotif = async () => {
    const nom = newMotif.trim()
    if (!nom) return
    setCreatingMotif(true)
    try {
      const m = await motifService.create(nom)
      setMotifs((prev) => [...prev, m])
      setSelected(null)
      setSelected({ idMotif: m.idMotif, nom: m.nom, items: [] })
      setMotifError('')
      setNewMotif('')
    } catch (e) {
      setMotifError(e instanceof Error ? e.message : 'Erreur de création du motif')
    } finally {
      setCreatingMotif(false)
    }
  }

  const validateStep = async (s: number): Promise<boolean> => {
    if (s === 0) return trigger(['reference', 'version', 'typeDocument', 'division'])
    if (s === 1) {
      if (typeEtats.length === 0) {
        setTypeEtatError('Sélectionnez au moins un type d’état de besoin.')
        return false
      }
      return trigger(['date', 'dateReception'])
    }
    if (s === 2) {
      setEmployeError('')
      if (modeEmploye === 'EXISTANT' && !employe.idEmploye) {
        setEmployeError('Sélectionnez un employé ou choisissez « Nouvel employé ».')
        return false
      }
      if (modeEmploye === 'NOUVEAU' && (!employe.nom.trim() || !employe.prenom.trim())) {
        setEmployeError('Le nom et le prénom du demandeur sont obligatoires.')
        return false
      }
      return true
    }
    if (s === 3) {
      if (!selected) {
        setMotifError('Sélectionnez un motif.')
        return false
      }
      if (selected.items.length === 0) {
        setMotifError(`Ajoutez au moins un article pour le motif « ${selected.nom} ».`)
        return false
      }
      const bad = selected.items.find((it) => !it.designation.trim())
      if (bad) {
        setMotifError(`Chaque article doit avoir une désignation.`)
        return false
      }
    }
    return true
  }

  const next = async () => {
    setServiceError('')
    setMotifError('')
    setTypeEtatError('')
    if (!(await validateStep(step))) return
    setStep((s) => Math.min(s + 1, steps.length - 1))
  }

  const back = () => {
    setServiceError('')
    setMotifError('')
    setStep((s) => Math.max(s - 1, 0))
  }

  const submit = handleSubmit(async (general) => {
    setServiceError('')
    const validGeneral = await trigger()
    if (!validGeneral || !selected) {
      setServiceError('Veuillez compléter toutes les étapes du formulaire.')
      return
    }
    setSaving(true)
    try {
      const doc = await documentService.createEtatDeBesoin({
        reference: general.reference,
        version: general.version,
        typeDocument: general.typeDocument,
        division: general.division,
        etatDeBesoin: {
          types: typeEtats,
          date: general.date,
          dateReception: general.dateReception,
          idEmploye: modeEmploye === 'EXISTANT' ? employe.idEmploye : undefined,
          employe:
            modeEmploye === 'NOUVEAU'
              ? {
                  nom: employe.nom.trim(),
                  prenom: employe.prenom.trim(),
                  ...employeVersPayload(employe),
                }
              : undefined,
          idMotif: selected.idMotif,
          items: selected.items.map((it) => ({
            designation: it.designation,
            quantite: Number(it.quantite) || 1,
            observation: it.observation || null,
          })),
        },
      })
      navigate(`/documents/${doc.idDocument}`)
    } catch (e) {
      setServiceError(e instanceof Error ? e.message : "Erreur lors de l'enregistrement")
    } finally {
      setSaving(false)
    }
  })

  const usedMotifIds = selected ? [selected.idMotif] : []

  return (
    <div>
      <PageHeader
        title="Nouvel état de besoin"
        subtitle="Création guidée d'un état de besoin"
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Annuler
          </Button>
        }
      />

      <ol className="mb-6 flex items-center gap-2 text-sm">
        {steps.map((s) => (
          <li key={s.index} className={`flex items-center gap-2 ${step === s.index ? 'text-blue-700' : 'text-slate-400'}`}>
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                step === s.index
                  ? 'bg-blue-700 text-white'
                  : step > s.index
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 text-slate-600'
              }`}
            >
              {step > s.index ? <Check className="h-3.5 w-3.5" /> : s.index + 1}
            </span>
            {s.title}
            {s.index < steps.length - 1 && <span className="h-px w-6 bg-slate-300" />}
          </li>
        ))}
      </ol>

      {serviceError && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{serviceError}</div>
      )}

      <Card className="max-w-4xl">
        {step === 0 && (
          <div className="space-y-4">
            <Field label="Type de document" required error={errors.typeDocument?.message}>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-md border px-4 py-2.5 text-sm font-medium ${
                    isDepart
                      ? 'border-violet-300 bg-violet-50 text-violet-800'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  }`}
                >
                  {TYPE_DOCUMENT[watchType]}
                </span>
                <span className="text-xs text-slate-500">
                  {isDepart ? 'Départ - uniquement à la division principale (DIV1)' : "Arrivée — état de besoin suivi d'une fiche d'intervention"}
                </span>
              </div>
              <input type="hidden" {...register('typeDocument')} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Référence" required error={errors.reference?.message}>
                <Input placeholder="Ex : EB-2026-001" {...register('reference')} />
              </Field>
              <Field label="Version" required error={errors.version?.message}>
                <Select {...register('version')}>
                  {VERSIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Division" required error={errors.division?.message}>
                <div className="flex gap-2">
                  <Select {...register('division')} disabled={isDepart} className={isDepart ? 'opacity-60' : ''}>
                    {isDepart
                      ? <option value="DIV1">Division principale</option>
                      : DIVISIONS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                  </Select>
                </div>
                {isDepart && (
                  <p className="mt-1 text-xs text-slate-500">
                    Les documents de départ sont à la division principale (DIV1).
                  </p>
                )}
              </Field>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <p className="mb-1 text-sm font-medium text-slate-700">
                Type d'état <span className="text-rose-500">*</span>
              </p>
              <p className="mb-2 text-sm text-slate-500">Vous pouvez sélectionner un ou plusieurs types.</p>
              <div className="flex flex-wrap gap-2">
                {TYPE_ETAT_OPTIONS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleTypeEtat(k)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      typeEtats.includes(k)
                        ? 'border-blue-600 bg-blue-700 text-white'
                        : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {TYPE_ETAT[k]}
                  </button>
                ))}
              </div>
              {typeEtatError && <p className="mt-1 text-sm text-rose-600">{typeEtatError}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Date d'envoi" required error={errors.date?.message}>
                <Input type="date" {...register('date')} />
              </Field>
              <Field label="Date de réception" required error={errors.dateReception?.message}>
                <Input type="date" {...register('dateReception')} />
              </Field>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">
              Rattachement de l'état de besoin à un employé. Sa fiche est la source de vérité : les
              informations sont reprises automatiquement dans le document.
            </p>
            <EmployeSelect
              value={employe}
              onChange={setEmploye}
              mode={modeEmploye}
              onModeChange={setModeEmploye}
              error={employeError}
              nomLabel="Nom du demandeur"
              prenomLabel="Prénom du demandeur"
            />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <p className="text-sm text-slate-500">
              Un état de besoin ne comporte qu'un seul motif. Choisissez le motif, puis détaillez les articles correspondants.
            </p>
            <div>
              <div className="mb-3 flex flex-wrap items-end gap-3">
                <Field label="Sélectionner le motif" className="flex-1" error={undefined}>
                  <Select
                    value=""
                    onChange={(e) => e.target.value && ensureMotif(Number(e.target.value))}
                    disabled={!!selected}
                  >
                    <option value="">{selected ? selected.nom : 'Choisir un motif…'}</option>
                    {motifs
                      .filter((m) => !usedMotifIds.includes(m.idMotif))
                      .map((m) => (
                        <option key={m.idMotif} value={m.idMotif}>
                          {m.nom}
                        </option>
                      ))}
                  </Select>
                </Field>
                <Field label="Ou créer un motif" className="flex-1" error={undefined}>
                  <div className="flex gap-2">
                    <Input value={newMotif} onChange={(e) => setNewMotif(e.target.value)} placeholder="Nom du nouveau motif…" />
                    <Button type="button" variant="secondary" onClick={createMotif} loading={creatingMotif} disabled={!newMotif.trim()}>
                      <Plus className="h-4 w-4" />
                      Ajouter
                    </Button>
                  </div>
                </Field>
              </div>
              {motifError && <p className="text-xs text-rose-600">{motifError}</p>}
            </div>

            {!selected ? (
              <p className="rounded-md bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                Aucun motif sélectionné. Choisissez le motif pour détailler les besoins.
              </p>
            ) : (
              <div className="rounded-md border border-slate-200">
                <div className="flex items-center justify-between rounded-t-md bg-slate-50 px-3 py-2">
                  <p className="text-sm font-semibold text-slate-800">{selected.nom}</p>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={addItem}>
                      <Plus className="h-3.5 w-3.5" />
                      Article
                    </Button>
                    <Button variant="ghost" size="sm" onClick={removeMotif} aria-label="Retirer le motif">
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 p-3">
                  {selected.items.length === 0 && (
                    <p className="text-sm text-slate-400">Aucun article. Cliquez sur « Article » pour ajouter un besoin.</p>
                  )}
                  {selected.items.map((it, i) => (
                    <div key={i} className="grid grid-cols-12 items-start gap-2">
                      <div className="col-span-6">
                        <Input
                          placeholder="Désignation"
                          value={it.designation}
                          onChange={(ev) => updateItem(i, { designation: ev.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <Input
                          type="number"
                          min={1}
                          placeholder="Qté"
                          value={it.quantite}
                          onChange={(ev) => updateItem(i, { quantite: Number(ev.target.value) || 1 })}
                        />
                      </div>
                      <div className="col-span-3">
                        <Input
                          placeholder="Observation"
                          value={it.observation}
                          onChange={(ev) => updateItem(i, { observation: ev.target.value })}
                        />
                      </div>
                      <div className="col-span-1">
                        <Button variant="ghost" size="sm" onClick={() => removeItem(i)} aria-label="Retirer l'article">
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 text-sm">
            <Recap title="Type" value={TYPE_DOCUMENT[watchType]} />
            <Recap title="Référence" value={watch('reference')} />
            <Recap title="Version" value={watch('version')} />
            <Recap title="Division" value={watch('division')} />
            <Recap title="Type d'état" value={typeEtats.length ? typeEtats.map((t) => TYPE_ETAT[t]).join(', ') : '—'} />
            <Recap title="Date d'envoi" value={watch('date')} />
            <Recap title="Date de réception" value={watch('dateReception')} />
            <Recap
              title="Demandeur"
              value={
                employe.idEmploye || (employe.nom && employe.prenom)
                  ? `${employe.nom} ${employe.prenom}${employe.poste ? ` — ${employe.poste}` : ''}`
                  : '—'
              }
            />
            <Recap
              title="Motif"
              value={selected ? `${selected.nom} — ${selected.items.length} article(s)` : '—'}
            />
            <p className="text-xs text-slate-500">
              Les fichiers scannés peuvent être ajoutés après création, depuis la page de détail du document.
            </p>
          </div>
        )}

        <div className="mt-6 flex justify-between border-t border-slate-200 pt-4">
          <Button variant="secondary" onClick={back} disabled={step === 0}>
            <ArrowLeft className="h-4 w-4" />
            Précédent
          </Button>
          {step < steps.length - 1 ? (
            <Button onClick={next}>
              Suivant
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={submit} loading={saving}>
              <Check className="h-4 w-4" />
              Enregistrer le document
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}

function Recap({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 rounded-md bg-slate-50 px-4 py-2.5">
      <span className="text-slate-500">{title}</span>
      <span className="font-medium text-slate-900">{value}</span>
    </div>
  )
}