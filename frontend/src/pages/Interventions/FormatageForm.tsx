import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/inputs'
import { MissingSignatures } from '../../components/ui/MissingSignatures'
import { OrdinateurSelect } from '../../components/selectors/OrdinateurSelect'
import {
  draftDepuisOrdinateur,
  ordinateurVide,
  ordinateurVersPayload,
  type OrdinateurDraft,
} from '../../components/selectors/ordinateurDraft'
import { EmployeSelect } from '../../components/selectors/EmployeSelect'
import {
  draftDepuisEmploye,
  employeVersPayload,
  employeVide,
  type EmployeDraft,
  type ModeEmploye,
} from '../../components/selectors/employeDraft'
import type {
  CauseFormatage,
  Division,
  DonneeSauvegardee,
  DonneeSauvegardeeFormatage,
  EmployeBrief,
  Licence,
  ModeConnection,
  Ordinateur,
  TypeSignatureFormatage,
} from '../../types'
import {
  CAUSE_FORMATAGE,
  DONNEE_SAUVEGARDEE,
  LICENCE,
  MODE_CONNECTION,
  SIGNATURE_FORMATAGE,
  SIGNATURE_FORMATAGE_OPTIONS,
} from '../../utils/constants'
import { todayInputValue } from '../../utils/format'

const schema = z.object({
  causeFormatage: z.enum(['PANNE_CRASH', 'MAUVAISE_MANIPULATION', 'DYSFONCTIONNEMENT_OS', 'DYSFONCTIONNEMENT_APPLICATION', 'AUTRE']),
  autreCause: z.string().optional(),
  motif: z.string().optional(),
  nomIntervenant: z.string().optional(),
  precesseur: z.string().optional(),
  ram: z.string().optional(),
  disqueSsd: z.string().optional(),
  partitionOs: z.string().optional(),
  osInstalle: z.string().optional(),
  licenceOs: z.string().optional(),
  antivirusInstalle: z.string().optional(),
  modeConnection: z.enum(['UTILISATEUR', 'LOCAL']),
  nomApplication: z.string().optional(),
  licence: z.enum(['OPEN_SOURCE', 'SANS_LICENCE', 'AVEC_LICENCE']).optional(),
  dateEntree: z.string().min(1, 'Obligatoire'),
  dateSortie: z.string().optional(),
  intervenantInformatique: z.boolean(),
  utilisateur: z.boolean(),
  pcConnecterReseau: z.boolean(),
})
type Form = z.infer<typeof schema>

/** Valeurs d'une fiche de formatage déjà enregistrée, pour la réouverture en édition. */
export interface FormatageInitialValues {
  causeFormatage: CauseFormatage
  autreCause?: string | null
  motif?: string | null
  nomIntervenant?: string | null
  precesseur?: string | null
  ram?: string | null
  disqueSsd?: string | null
  partitionOs?: string | null
  osInstalle?: string | null
  licenceOs?: string | null
  antivirusInstalle?: string | null
  modeConnection: ModeConnection
  nomApplication?: string | null
  licence?: Licence | null
  dateEntree: string
  dateSortie?: string | null
  intervenantInformatique: boolean
  utilisateur: boolean
  pcConnecterReseau: boolean
  marqueEtModel?: string | null
  numSerie?: string | null
  nomUtilisateur?: string | null
  prenomUtilisateur?: string | null
  division?: Division | null
  numeroPoste?: string | null
  idEmploye?: number | null
  employe?: EmployeBrief | null
  idOrdinateur?: number | null
  ordinateur?: Ordinateur | null
  donneesSauvegardees?: DonneeSauvegardeeFormatage[]
  signateurs?: TypeSignatureFormatage[]
}

export function FormatageForm({
  defaultDivision,
  defaultEmploye,
  submitting,
  onSubmit,
  initialValues,
}: {
  defaultDivision: Division
  defaultEmploye?: EmployeBrief | null
  submitting: boolean
  onSubmit: (payload: unknown) => void
  initialValues?: FormatageInitialValues
}) {
  const [donnees, setDonnees] = useState<Array<{ typeDonnee: DonneeSauvegardee; autreDonnee: string }>>([])
  const [signateurs, setSignateurs] = useState<TypeSignatureFormatage[]>([])
  const [formError, setFormError] = useState('')
  const [ordinateur, setOrdinateur] = useState<OrdinateurDraft>(ordinateurVide())
  // L'utilisateur de la fiche de formatage est le même employé que la fiche
  // d'intervention : on le préremplit, tout en permettant de le modifier.
  const [employe, setEmploye] = useState<EmployeDraft>(() =>
    defaultEmploye ? draftDepuisEmploye(defaultEmploye) : employeVide(),
  )
  const [modeEmploye, setModeEmploye] = useState<ModeEmploye>('EXISTANT')

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      causeFormatage: 'PANNE_CRASH',
      modeConnection: 'UTILISATEUR',
      licence: 'OPEN_SOURCE',
      dateEntree: todayInputValue(),
      dateSortie: '',
      intervenantInformatique: true,
      utilisateur: true,
      pcConnecterReseau: true,
    },
  })

  // Reprise d'une fiche déjà enregistrée : on réinjecte toutes les valeurs
  // connues, y compris les relations (données sauvegardées, signataires,
  // machine rattachée et utilisateur).
  useEffect(() => {
    if (!initialValues) return
    const v = initialValues

    reset({
      causeFormatage: v.causeFormatage ?? 'PANNE_CRASH',
      autreCause: v.autreCause ?? '',
      motif: v.motif ?? '',
      nomIntervenant: v.nomIntervenant ?? '',
      precesseur: v.precesseur ?? '',
      ram: v.ram ?? '',
      disqueSsd: v.disqueSsd ?? '',
      partitionOs: v.partitionOs ?? '',
      osInstalle: v.osInstalle ?? '',
      licenceOs: v.licenceOs ?? '',
      antivirusInstalle: v.antivirusInstalle ?? '',
      modeConnection: v.modeConnection ?? 'UTILISATEUR',
      nomApplication: v.nomApplication ?? '',
      licence: v.licence ?? undefined,
      dateEntree: v.dateEntree ? v.dateEntree.slice(0, 10) : todayInputValue(),
      dateSortie: v.dateSortie ? v.dateSortie.slice(0, 10) : '',
      intervenantInformatique: v.intervenantInformatique ?? true,
      utilisateur: v.utilisateur ?? true,
      pcConnecterReseau: v.pcConnecterReseau ?? true,
    })

    setDonnees(
      (v.donneesSauvegardees ?? [])
        .filter((d) => d?.typeDonnee)
        .map((d) => ({ typeDonnee: d.typeDonnee, autreDonnee: d.autreDonnee ?? '' })),
    )
    setSignateurs(v.signateurs ?? [])

    if (v.ordinateur) {
      setOrdinateur(draftDepuisOrdinateur(v.ordinateur))
    } else if (v.idOrdinateur) {
      // Ordinateur rattaché mais non chargé : on garde son identifiant.
      setOrdinateur({ ...ordinateurVide(), idOrdinateur: v.idOrdinateur })
    } else {
      setOrdinateur(ordinateurVide())
    }

    if (v.employe) {
      setEmploye(draftDepuisEmploye(v.employe))
      setModeEmploye('EXISTANT')
    } else if (v.idEmploye) {
      setEmploye((prev) => ({ ...prev, idEmploye: v.idEmploye ?? undefined }))
      setModeEmploye('EXISTANT')
    } else {
      setEmploye({
        ...employeVide(),
        nom: v.nomUtilisateur ?? '',
        prenom: v.prenomUtilisateur ?? '',
        division: v.division || defaultDivision,
        numeroPoste: v.numeroPoste ?? '',
      })
      setModeEmploye('NOUVEAU')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialValues, reset])

  const cause = watch('causeFormatage')

  const toggleData = (type: DonneeSauvegardee) => {
    setDonnees((prev) =>
      prev.some((d) => d.typeDonnee === type)
        ? prev.filter((d) => d.typeDonnee !== type)
        : [...prev, { typeDonnee: type, autreDonnee: '' }],
    )
  }

  const toggleSignature = (t: TypeSignatureFormatage) =>
    setSignateurs((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  const submit = handleSubmit((values) => {
    setFormError('')
    if (signateurs.length === 0) {
      setFormError('Sélectionnez au moins un signataire.')
      return
    }
    // Un ordinateur sélectionné est rattaché tel quel ; sinon la saisie libre
    // est envoyée pour créer la fiche d'inventaire correspondante.
    const enLigne = ordinateurVersPayload(ordinateur)
    const aOrdinateur = Boolean(ordinateur.idOrdinateur)
    const ordinateurPayload = aOrdinateur
      ? undefined
      : enLigne.marque && enLigne.numeroSerie
        ? enLigne
        : undefined
    const marqueEtModel =
      [enLigne.marque, enLigne.modele].filter(Boolean).join(' ') || initialValues?.marqueEtModel || null
    const numSerie = enLigne.numeroSerie || initialValues?.numSerie || null
    if (!aOrdinateur && !ordinateurPayload && !marqueEtModel) {
      setFormError("Sélectionnez un ordinateur ou renseignez sa marque et son numéro de série.")
      return
    }
    const nom = employe.nom.trim()
    const prenom = employe.prenom.trim()
    if (!nom || !prenom) {
      setFormError("Sélectionnez ou renseignez l'utilisateur (nom et prénom).")
      return
    }
    // Un employé existant est rattaché par idEmploye ; sinon les informations
    // saisies permettent de retrouver/créer la fiche employé (pas de doublon).
    const employePayload = employe.idEmploye
      ? undefined
      : { ...employeVersPayload(employe), nom, prenom }
    onSubmit({
      idEmploye: employe.idEmploye,
      employe: employePayload,
      nomUtilisateur: nom,
      prenomUtilisateur: prenom,
      division: employe.division || defaultDivision,
      numeroPoste: employe.numeroPoste,
      causeFormatage: values.causeFormatage,
      autreCause: values.autreCause || null,
      motif: values.motif || null,
      intervenantInformatique: values.intervenantInformatique,
      nomIntervenant: values.nomIntervenant || null,
      utilisateur: values.utilisateur,
      idOrdinateur: aOrdinateur ? ordinateur.idOrdinateur : undefined,
      ordinateur: ordinateurPayload,
      marqueEtModel: marqueEtModel,
      numSerie,
      precesseur: values.precesseur || null,
      ram: values.ram || null,
      disqueSsd: values.disqueSsd || null,
      partitionOs: values.partitionOs || null,
      osInstalle: values.osInstalle || null,
      licenceOs: values.licenceOs || null,
      antivirusInstalle: values.antivirusInstalle || null,
      pcConnecterReseau: values.pcConnecterReseau,
      modeConnection: values.modeConnection,
      nomApplication: values.nomApplication || null,
      licence: values.licence || null,
      dateEntree: values.dateEntree,
      dateSortie: values.dateSortie || null,
      donneesSauvegardees: donnees.filter((d) => d.typeDonnee),
      signateurs,
    })
  })

  return (
    <form onSubmit={submit} className="space-y-5">
      {formError && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{formError}</div>}

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Utilisateur (employé)</h3>
        <p className="mb-4 text-xs text-slate-500">
          L'utilisateur du formatage est le même employé que la fiche d'intervention. La fiche employé
          est la source de vérité : rattachez un employé existant ou enregistrez-le si besoin.
        </p>
        <EmployeSelect
          value={employe}
          onChange={setEmploye}
          mode={modeEmploye}
          onModeChange={setModeEmploye}
        />
      </div>

      <div className="grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
        <Field label="Cause du formatage" required error={errors.causeFormatage?.message}>
          <Select {...register('causeFormatage')}>
            {(Object.keys(CAUSE_FORMATAGE) as CauseFormatage[]).map((c) => (
              <option key={c} value={c}>
                {CAUSE_FORMATAGE[c]}
              </option>
            ))}
          </Select>
        </Field>
        {cause === 'AUTRE' && (
          <Field label="Autre cause" error={errors.autreCause?.message}>
            <Input {...register('autreCause')} />
          </Field>
        )}
        <Field label="Motif du formatage" error={errors.motif?.message} className="sm:col-span-2">
          <Textarea rows={2} {...register('motif')} />
        </Field>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-1 text-sm font-semibold text-slate-900">Machine</h3>
        <p className="mb-4 text-xs text-slate-500">
          Les caractéristiques sont reprises de la fiche inventaire de l'ordinateur. Le rattachement est
          facultatif : sans ordinateur, le formatage reste enregistré sans machine associée.
        </p>
        <OrdinateurSelect value={ordinateur} onChange={setOrdinateur} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Processeur" error={errors.precesseur?.message}>
            <Input {...register('precesseur')} />
          </Field>
          <Field label="RAM" error={errors.ram?.message}>
            <Input placeholder="Ex : 8 Go" {...register('ram')} />
          </Field>
          <Field label="Partition OS" error={errors.partitionOs?.message}>
            <Input placeholder="Ex : C: 120 Go" {...register('partitionOs')} />
          </Field>
          <Field label="OS installé" error={errors.osInstalle?.message}>
            <Input placeholder="Ex : Windows 11 Pro" {...register('osInstalle')} />
          </Field>
          <Field label="Licence OS" error={errors.licenceOs?.message}>
            <Input {...register('licenceOs')} />
          </Field>
          <Field label="Antivirus installé" error={errors.antivirusInstalle?.message}>
            <Input {...register('antivirusInstalle')} />
          </Field>
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Réseau & logiciel</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Mode de connexion" required error={errors.modeConnection?.message}>
            <Select {...register('modeConnection')}>
              {(Object.keys(MODE_CONNECTION) as ModeConnection[]).map((m) => (
                <option key={m} value={m}>
                  {MODE_CONNECTION[m]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Licence logicielle" error={errors.licence?.message}>
            <Select {...register('licence')}>
              <option value="">—</option>
              {(Object.keys(LICENCE) as Licence[]).map((l) => (
                <option key={l} value={l}>
                  {LICENCE[l]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Application installée" error={errors.nomApplication?.message} className="sm:col-span-2">
            <Input {...register('nomApplication')} />
          </Field>
        </div>
        <div className="mt-4 space-y-2">
          <Checkbox
            label="PC connecté au réseau"
            checked={watch('pcConnecterReseau')}
            onChange={(v) => setValue('pcConnecterReseau', v)}
          />
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Données sauvegardées</h3>
        <div className="space-y-2">
          {(Object.keys(DONNEE_SAUVEGARDEE) as DonneeSauvegardee[]).filter((d) => d !== 'AUTRE').map((d) => (
            <Checkbox
              key={d}
              label={DONNEE_SAUVEGARDEE[d]}
              checked={donnees.some((x) => x.typeDonnee === d)}
              onChange={() => toggleData(d)}
            />
          ))}
          <Checkbox
            label="Autre (préciser)"
            checked={donnees.some((x) => x.typeDonnee === 'AUTRE')}
            onChange={() => toggleData('AUTRE')}
          />
          {donnees.some((x) => x.typeDonnee === 'AUTRE') && (
            <Input
              placeholder="Détail des autres données…"
              value={donnees.find((x) => x.typeDonnee === 'AUTRE')?.autreDonnee ?? ''}
              onChange={(e) =>
                setDonnees((prev) => prev.map((d) => (d.typeDonnee === 'AUTRE' ? { ...d, autreDonnee: e.target.value } : d)))
              }
            />
          )}
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-3 mt-0 text-sm font-semibold text-slate-900">Signataires</h3>
        <div className="flex flex-wrap gap-2">
          {SIGNATURE_FORMATAGE_OPTIONS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => toggleSignature(k)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                signateurs.includes(k)
                  ? 'border-blue-600 bg-blue-700 text-white'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {SIGNATURE_FORMATAGE[k]}
            </button>
          ))}
        </div>
        <div className="mt-2">
          <MissingSignatures
            selected={signateurs}
            options={SIGNATURE_FORMATAGE_OPTIONS.map((k) => ({ value: k, label: SIGNATURE_FORMATAGE[k] }))}
            title="Cette fiche de formatage est incomplète : ces signatures manquent"
          />
        </div>
      </div>

      <div className="border-t border-slate-200 pt-5">
        <h3 className="mb-4 text-sm font-semibold text-slate-900">Intervention</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date d'entrée" required error={errors.dateEntree?.message}>
            <Input type="date" {...register('dateEntree')} />
          </Field>
          <Field label="Date de sortie" error={errors.dateSortie?.message}>
            <Input type="date" {...register('dateSortie')} />
          </Field>
          <Field label="Intervenant (informatique)" error={errors.nomIntervenant?.message}>
            <Input {...register('nomIntervenant')} />
          </Field>
          <div className="flex items-end gap-6 pb-2 text-sm">
            <Checkbox
              label="Intervenant informatique présent"
              checked={watch('intervenantInformatique')}
              onChange={(v) => setValue('intervenantInformatique', v)}
              name="intervenantInformatique"
            />
            <Checkbox
              label="Présence utilisateur"
              checked={watch('utilisateur')}
              onChange={(v) => setValue('utilisateur', v)}
              name="utilisateur"
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end border-t border-slate-200 pt-4">
        <Button type="submit" loading={submitting}>
          {initialValues ? 'Enregistrer les modifications' : 'Enregistrer la fiche de formatage'}
        </Button>
      </div>
    </form>
  )
}