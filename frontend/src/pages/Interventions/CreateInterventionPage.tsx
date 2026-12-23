import { useEffect, useState } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate, useParams, useSearchParams, Link } from 'react-router-dom'
import { ArrowLeft, Monitor, Plus, Save, Trash2, UserPlus } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field } from '../../components/ui/Field'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/inputs'
import { SignaturesRestantes } from '../../components/ui/MissingSignatures'
import { Modal } from '../../components/ui/Modal'
import { AncienneValeur } from '../../components/ui/AncienneValeur'
import { EmptyState } from '../../components/ui/states'
import { documentService, employeService, interventionService, ordinateurService } from '../../services'
import type {
  Division,
  DocumentBrief,
  EmployeBrief,
  FicheIntervention,
  OrdinateurBrief,
  OrdinateurInput,
  TypeMateriel,
  TypeSignatureIntervention,
} from '../../types'
import { DIVISIONS, SIGNATURE_INTERVENTION, SIGNATURE_INTERVENTION_OPTIONS, TYPE_MATERIEL } from '../../utils/constants'
import { todayInputValue } from '../../utils/format'

const ordinateurSchema = z.object({
  numeroInventaire: z.string().optional(),
  numeroSerie: z.string().optional(),
  marque: z.string().optional(),
  modele: z.string().optional(),
  processeur: z.string().optional(),
  ram: z.string().optional(),
  stockage: z.string().optional(),
  systemeExploitation: z.string().optional(),
  adresseMac: z.string().optional(),
  adresseIp: z.string().optional(),
  domaine: z.string().optional(),
  observation: z.string().optional(),
})

// Champs du modal de création. Tous optionnels ici : la fiche principale
// n'exige que l'employé sélectionné (idEmploye), pas les champs du modal.
const employeSchema = z.object({
  nom: z.string().optional(),
  prenom: z.string().optional(),
  poste: z.string().optional(),
  structure: z.string().optional(),
  service: z.string().optional(),
  numeroPoste: z.string().optional(),
  division: z.string().optional(),
  telephone: z.string().optional(),
  email: z.string().optional().or(z.literal('')),
})

// L'employé est choisi dans une liste, donc ses champs restent facultatifs sur la fiche.
// La modale de création valide le nom et le prénom séparément, avant l'envoi.
const employeFicheSchema = employeSchema.partial()

const schema = z.object({
  idEtat: z.string().min(1, "Sélectionnez l'état de besoin concerné"),
  interventionUrgente: z.boolean(),
  signalePar: z.string().min(1, 'Obligatoire'),
  apresEtatBesoin: z.boolean(),
  typeMateriel: z.enum(['UNITE_CENTRALE', 'LAPTOP', 'IMPRIMANTE', 'MONITEUR', 'LOGICIEL', 'AUTRE']),
  idEmploye: z.string().min(1, "Sélectionnez l'utilisateur de la fiche"),
  employe: employeFicheSchema,
  structure: z.string().min(1, 'Obligatoire'),
  division: z.enum(DIVISIONS),
  numeroPoste: z.string().min(1, 'Obligatoire'),
  marqueModele: z.string(),
  numeroSerie: z.string(),
  defautSignale: z.string().min(1, 'Obligatoire'),
  defautConstater: z.string(),
  nomIntervenant: z.string().min(1, 'Obligatoire'),
  materielTesterEnEtatMarche: z.boolean(),
  materielEnvoierParSuitMaintenance: z.boolean(),
  materielRecuParUtilisateur: z.boolean(),
  idOrdinateur: z.string().optional(),
  nouvelOrdinateur: z.boolean(),
  ordinateur: ordinateurSchema,
  dateDebutIntervention: z.string().min(1, 'Obligatoire'),
  dateFinIntervention: z.string().optional(),
  taches: z.array(z.object({ nomTache: z.string().min(1, 'Décrivez la tâche') })).min(1, 'Ajoutez au moins une tâche'),
})
type Form = z.infer<typeof schema>
type Signateur = TypeSignatureIntervention

// Affiche les valeurs enregistrées dans la fiche et permet de les restaurer.
function ValeursActuelles({
  titre,
  lignes,
  estActuel,
  onRestaurer,
}: {
  titre: string
  lignes: [string, string][]
  estActuel: boolean
  onRestaurer: () => void
}) {
  return (
    <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-600">{titre}</p>
        {estActuel ? (
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            Valeurs actuelles
          </span>
        ) : (
          <button
            type="button"
            onClick={onRestaurer}
            className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
          >
            Restaurer ces valeurs
          </button>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
        {lignes.map(([cle, valeur]) => (
          <div key={cle} className="min-w-0">
            <dt className="text-[11px] uppercase tracking-wide text-slate-400">{cle}</dt>
            <dd className="truncate text-xs text-slate-700" title={valeur}>
              {valeur}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const LIBELLES_CHAMPS: Record<string, string> = {
  idEtat: 'État de besoin',
  signalePar: 'Signale par',
  idEmploye: 'Utilisateur',
  structure: 'Structure',
  numeroPoste: 'Numéro de poste',
  defautSignale: 'Défaut signalé',
  nomIntervenant: 'Intervenant',
  dateDebutIntervention: 'Date de début',
  taches: 'Tâches effectuées',
}

// Transforme les erreurs du formulaire en une liste « champ -> message ».
function champsEnErreur(errors: Record<string, unknown>, prefixe = ''): { champ: string; message: string }[] {
  const sortie: { champ: string; message: string }[] = []
  // Les erreurs d'un élément de tableau sont préfixées par leur index : taches.0.nomTache
  const dansTache = /^taches\.(\d+)\b/.exec(prefixe)
  for (const [cle, valeur] of Object.entries(errors)) {
    if (!valeur || typeof valeur !== 'object') continue
    const objet = valeur as { message?: unknown; type?: unknown }
    const chemin = prefixe ? `${prefixe}.${cle}` : cle
    const estIndex = /^\d+$/.test(cle)
    if (typeof objet.message === 'string' && objet.type) {
      const champ = dansTache
        ? `Tâche ${Number(dansTache[1]) + 1}`
        : estIndex && cle === 'root'
          ? 'Tâches effectuées'
          : LIBELLES_CHAMPS[chemin] ?? LIBELLES_CHAMPS[prefixe] ?? cle
      sortie.push({ champ, message: objet.message })
      continue
    }
    sortie.push(...champsEnErreur(objet as Record<string, unknown>, chemin))
  }
  return sortie
}

const emptyEmploye = () => ({
  nom: '',
  prenom: '',
  poste: '',
  structure: '',
  service: '',
  numeroPoste: '',
  division: '',
  telephone: '',
  email: '',
})

const emptyOrdinateur = () => ({
  numeroInventaire: '',
  numeroSerie: '',
  marque: '',
  modele: '',
  processeur: '',
  ram: '',
  stockage: '',
  systemeExploitation: '',
  adresseMac: '',
  adresseIp: '',
  domaine: '',
  observation: '',
})


export default function CreateInterventionPage() {
  const navigate = useNavigate()
  const { id: idParam } = useParams()
  const [searchParams] = useSearchParams()
  const idEtatParam = searchParams.get('idEtat')
  const idEdit = idParam ? Number(idParam) : null
  const editing = Boolean(idEdit)

  const [etats, setEtats] = useState<DocumentBrief[]>([])
  const [ordinateurs, setOrdinateurs] = useState<OrdinateurBrief[]>([])
  const [employes, setEmployes] = useState<EmployeBrief[]>([])
  const [signateurs, setSignateurs] = useState<Signateur[]>([])
  const [nouvelEmployeOpen, setNouvelEmployeOpen] = useState(false)
  const [creationEmploye, setCreationEmploye] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [tentativeEnvoi, setTentativeEnvoi] = useState(false)
  const [erreursEmploye, setErreursEmploye] = useState<{ nom?: string; prenom?: string; global?: string }>({})
  const [ficheInitiale, setFicheInitiale] = useState<FicheIntervention | null>(null)

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    getValues,
    reset,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      idEtat: idEtatParam ?? '',
      interventionUrgente: false,
      signalePar: '',
      apresEtatBesoin: Boolean(idEtatParam),
      typeMateriel: 'UNITE_CENTRALE',
      idEmploye: '',
      employe: emptyEmploye(),
      structure: '',
      division: 'DIV1',
      numeroPoste: '',
      marqueModele: '',
      numeroSerie: '',
      defautSignale: '',
      defautConstater: '',
      nomIntervenant: '',
      materielTesterEnEtatMarche: true,
      materielEnvoierParSuitMaintenance: false,
      materielRecuParUtilisateur: true,
      idOrdinateur: '',
      nouvelOrdinateur: false,
      ordinateur: emptyOrdinateur(),
      dateDebutIntervention: todayInputValue(),
      dateFinIntervention: '',
      taches: [{ nomTache: '' }],
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'taches' })
  const nouvelOrdinateur = watch('nouvelOrdinateur')

  type ChampTexte =
    | 'signalePar'
    | 'structure'
    | 'numeroPoste'
    | 'marqueModele'
    | 'numeroSerie'
    | 'defautSignale'
    | 'defautConstater'
    | 'nomIntervenant'
    | 'dateDebutIntervention'
    | 'dateFinIntervention'

  // Affiche la valeur enregistree d'un champ tant qu'elle a change.
  const ancienneChamp = (champ: ChampTexte, valeur?: string | null) =>
    editing && ficheInitiale ? (
      <AncienneValeur
        ancienne={valeur}
        actuelle={String(watch(champ) ?? '')}
        onRestaurer={() => setValue(champ, valeur ?? '')}
      />
    ) : null

  useEffect(() => {
    setLoading(true)
    Promise.all([
      documentService.list({ type: 'ARRIVEE', limit: 100 }),
      ordinateurService.list(),
      employeService.list(),
      idEdit ? interventionService.get(idEdit) : Promise.resolve(null),
    ])
      .then(([docs, ords, emps, inter]) => {
        setEtats(docs.data.filter((d) => d.etatDeBesoin))
        setOrdinateurs(ords)
        setEmployes(emps)
        if (inter) {
          fillExisting(inter)
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idEdit])

  const fillExisting = (inter: FicheIntervention) => {
    reset({
      idEtat: String(inter.idEtat),
      interventionUrgente: inter.interventionUrgente,
      signalePar: inter.signalePar,
      apresEtatBesoin: inter.apresEtatBesoin,
      typeMateriel: inter.typeMateriel,
      idEmploye: inter.idEmploye ? String(inter.idEmploye) : '',
      employe: emptyEmploye(),
      structure: inter.structure,
      division: inter.division,
      numeroPoste: inter.numeroPoste,
      marqueModele: inter.marqueModele || '',
      numeroSerie: inter.numeroSerie || '',
      defautSignale: inter.defautSignale,
      defautConstater: inter.defautConstater || '',
      nomIntervenant: inter.nomIntervenant,
      materielTesterEnEtatMarche: inter.materielTesterEnEtatMarche,
      materielEnvoierParSuitMaintenance: inter.materielEnvoierParSuitMaintenance,
      materielRecuParUtilisateur: inter.materielRecuParUtilisateur,
      idOrdinateur: inter.idOrdinateur ? String(inter.idOrdinateur) : '',
      nouvelOrdinateur: false,
      ordinateur: emptyOrdinateur(),
      dateDebutIntervention: String(inter.dateDebutIntervention).slice(0, 10),
      dateFinIntervention: inter.dateFinIntervention ? String(inter.dateFinIntervention).slice(0, 10) : '',
      taches: inter.taches.length ? inter.taches.map((t) => ({ nomTache: t.nomTache })) : [{ nomTache: '' }],
    })
    setSignateurs(inter.signatures.map((s) => s.typeSignature))
    setFicheInitiale(inter)
  }

  const toggleSignateur = (t: Signateur) =>
    setSignateurs((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  const buildOrdinateurInput = (values: Form): OrdinateurInput | undefined => {
    if (!values.nouvelOrdinateur) return undefined
    const o = values.ordinateur
    return {
      numeroInventaire: o.numeroInventaire || undefined,
      numeroSerie: o.numeroSerie || values.numeroSerie || undefined,
      marque: o.marque || undefined,
      modele: o.modele || undefined,
      marqueModele: values.marqueModele || undefined,
      processeur: o.processeur || undefined,
      ram: o.ram || undefined,
      stockage: o.stockage || undefined,
      systemeExploitation: o.systemeExploitation || undefined,
      adresseMac: o.adresseMac || undefined,
      adresseIp: o.adresseIp || undefined,
      domaine: o.domaine || undefined,
      observation: o.observation || 'Créé depuis la fiche d’intervention',
    }
  }

  const payload = (values: Form) => {
    const idEmploye = Number(values.idEmploye)
    const employe = employes.find((e) => e.idEmploye === idEmploye)
    return {
      idEtat: Number(values.idEtat),
      interventionUrgente: values.interventionUrgente,
      signalePar: values.signalePar,
      apresEtatBesoin: values.apresEtatBesoin,
      typeMateriel: values.typeMateriel,
      utilisateur: employe ? `${employe.nom} ${employe.prenom}` : values.idEmploye,
      idEmploye,
      structure: values.structure,
      division: values.division,
      numeroPoste: values.numeroPoste,
      marqueModele: values.marqueModele,
      numeroSerie: values.numeroSerie,
      defautSignale: values.defautSignale,
      defautConstater: values.defautConstater,
      nomIntervenant: values.nomIntervenant,
      materielTesterEnEtatMarche: values.materielTesterEnEtatMarche,
      materielEnvoierParSuitMaintenance: values.materielEnvoierParSuitMaintenance,
      materielRecuParUtilisateur: values.materielRecuParUtilisateur,
      idOrdinateur: values.idOrdinateur ? Number(values.idOrdinateur) : null,
      ordinateur: buildOrdinateurInput(values),
      dateDebutIntervention: values.dateDebutIntervention,
      dateFinIntervention: values.dateFinIntervention || null,
      taches: values.taches.map((t) => ({ nomTache: t.nomTache })),
      signateurs,
    }
  }

  // Crée l'employé dans la table des employés puis le sélectionne dans la liste.
  const creerEmploye = async () => {
    setError('')
    setErreursEmploye({})
    const nom = (getValues('employe.nom') ?? '').trim()
    const prenom = (getValues('employe.prenom') ?? '').trim()
    if (!nom || !prenom) {
      setErreursEmploye({
        ...(nom ? {} : { nom: 'Nom requis' }),
        ...(prenom ? {} : { prenom: 'Prénom requis' }),
      })
      return
    }
    setCreationEmploye(true)
    try {
      const champs = getValues('employe')
      const division = champs.division as Division | undefined
      const cree = await employeService.create({
        nom,
        prenom,
        poste: champs.poste?.trim() || undefined,
        structure: champs.structure?.trim() || undefined,
        service: champs.service?.trim() || undefined,
        numeroPoste: champs.numeroPoste?.trim() || undefined,
        division: division || undefined,
        telephone: champs.telephone?.trim() || undefined,
        email: champs.email?.trim() || undefined,
      })
      setEmployes((prev) =>
        [...prev.filter((e) => e.idEmploye !== cree.idEmploye), cree].sort((a, b) =>
          a.nom.localeCompare(b.nom, 'fr'),
        ),
      )
      setValue('idEmploye', String(cree.idEmploye), { shouldValidate: true })
      setValue('employe', emptyEmploye())
      setNouvelEmployeOpen(false)
    } catch (e) {
      setErreursEmploye({ global: e instanceof Error ? e.message : "Erreur lors de la création de l'utilisateur" })
    } finally {
      setCreationEmploye(false)
    }
  }

  const enregistrer = handleSubmit(async (values) => {
    setError('')
    if (signateurs.length === 0) {
      setTentativeEnvoi(false)
      setError('Sélectionnez au moins un signataire.')
      return
    }
    setSaving(true)
    try {
      const saved = editing && idEdit
        ? await interventionService.update(idEdit, payload(values))
        : await interventionService.create(payload(values))
      navigate(`/interventions/${saved.idIntervention}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'enregistrement")
    } finally {
      setSaving(false)
    }
  })

  const onSubmit = (e: React.FormEvent) => {
    setTentativeEnvoi(true)
    enregistrer(e)
  }

  const resumeErreurs = champsEnErreur(errors as unknown as Record<string, unknown>)

  if (!editing && !idEtatParam) {
    return (
      <div>
        <PageHeader
          title="Nouvelle fiche d'intervention"
          actions={
            <Button variant="secondary" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
              Retour
            </Button>
          }
        />
        <Card className="max-w-3xl">
          <EmptyState
            title="État de besoin requis"
            message="Une fiche d'intervention ne peut être remplie qu'à partir d'un état de besoin arrivée. Ouvrez l'état de besoin concerné puis cliquez sur « Créer une intervention » dans sa fiche."
            action={
              <Link to="/documents?type=ARRIVEE">
                <Button size="sm">Voir les états de besoin</Button>
              </Link>
            }
          />
        </Card>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={editing ? "Modifier la fiche d'intervention" : "Nouvelle fiche d'intervention"}
        subtitle={
          editing
            ? 'Les valeurs actuelles sont pré-remplies, modifiez-les puis enregistrez.'
            : 'Intervention technique suite à un état de besoin arrivée'
        }
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Annuler
          </Button>
        }
      />

      {error && <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <Card className="max-w-4xl">
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Chargement…</p>
        ) : (
          <form onSubmit={onSubmit} className="space-y-6">
            {tentativeEnvoi && resumeErreurs.length > 0 && (
              <div className="rounded-md border border-rose-300 bg-rose-50 px-4 py-3">
                <p className="text-sm font-semibold text-rose-800">
                  Le formulaire est incomplet. Veuillez corriger les champs suivants :
                </p>
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-rose-700">
                  {resumeErreurs.map(({ champ, message }, i) => (
                    <li key={`${champ}-${i}`}>
                      <span className="font-medium">{champ}</span> : {message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="État de besoin" required error={errors.idEtat?.message}>
                <Select {...register('idEtat')} disabled={Boolean(idEtatParam) || editing}>
                  <option value="">Sélectionner un état de besoin…</option>
                  {etats.map((d) => (
                    <option key={d.etatDeBesoin!.idEtat} value={d.etatDeBesoin!.idEtat}>
                      {d.reference}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Type de matériel" required error={errors.typeMateriel?.message}>
                <Select {...register('typeMateriel')}>
                  {(Object.keys(TYPE_MATERIEL) as TypeMateriel[]).map((t) => (
                    <option key={t} value={t}>
                      {TYPE_MATERIEL[t]}
                    </option>
                  ))}
                </Select>
                {editing && ficheInitiale && (
                  <AncienneValeur
                    ancienne={TYPE_MATERIEL[ficheInitiale.typeMateriel]}
                    actuelle={TYPE_MATERIEL[watch('typeMateriel')]}
                    onRestaurer={() => setValue('typeMateriel', ficheInitiale.typeMateriel)}
                  />
                )}
              </Field>
              <Field label="Intervention urgente" error={errors.interventionUrgente?.message}>
                <Checkbox
                  label="Intervention urgente"
                  checked={watch('interventionUrgente')}
                  onChange={(v) => setValue('interventionUrgente', v)}
                  name="interventionUrgente"
                />
              </Field>
              <Field label="Signale par" required error={errors.signalePar?.message}>
                <Input {...register('signalePar')} />
                {ancienneChamp('signalePar', ficheInitiale?.signalePar)}
              </Field>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="mb-4 text-sm font-semibold text-slate-900">Poste concerné</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Utilisateur"
                  required
                  error={errors.idEmploye?.message}
                  className="sm:col-span-2"
                >
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Select {...register('idEmploye')}>
                      <option value="">Sélectionner un utilisateur…</option>
                      {employes.map((e) => (
                        <option key={e.idEmploye} value={e.idEmploye}>
                          {e.nom} {e.prenom}
                          {e.poste ? ` — ${e.poste}` : ''}
                          {e.numeroPoste ? ` (${e.numeroPoste})` : ''}
                        </option>
                      ))}
                    </Select>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setNouvelEmployeOpen(true)}
                      className="shrink-0"
                    >
                      <UserPlus className="h-4 w-4" />
                      Créer un utilisateur
                    </Button>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    La fiche est rattachée à l'utilisateur choisi. S'il n'existe pas encore, utilisez « Créer un
                    utilisateur » : il est ajouté à la table des employés et affecté au poste de la fiche.
                  </p>
                  {ficheInitiale?.employe && (
                    <ValeursActuelles
                      titre="Employé actuellement enregistré"
                      onRestaurer={() => {
                        setValue('idEmploye', String(ficheInitiale.idEmploye ?? ''))
                        setValue('numeroPoste', ficheInitiale.numeroPoste)
                        setValue('structure', ficheInitiale.structure)
                        setValue('division', ficheInitiale.division)
                        setValue('signalePar', ficheInitiale.signalePar)
                      }}
                      estActuel={ficheInitiale.idEmploye === Number(watch('idEmploye'))}
                      lignes={[
                        ['Nom', `${ficheInitiale.employe.nom} ${ficheInitiale.employe.prenom}`],
                        ['Poste', ficheInitiale.employe.poste || '—'],
                        ['Structure', ficheInitiale.employe.structure || '—'],
                        ['Service', ficheInitiale.employe.service || '—'],
                        ['Division', ficheInitiale.employe.division || '—'],
                        ['Téléphone', ficheInitiale.employe.telephone || '—'],
                        ['Email', ficheInitiale.employe.email || '—'],
                        ['Numéro de poste', ficheInitiale.numeroPoste || '—'],
                      ]}
                    />
                  )}
                </Field>
                <Field label="Structure" required error={errors.structure?.message}>
                  <Input {...register('structure')} />
                  {ancienneChamp('structure', ficheInitiale?.structure)}
                </Field>
                <Field label="Division" required error={errors.division?.message}>
                  <Select {...register('division')}>
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                  {editing && ficheInitiale && (
                    <AncienneValeur
                      ancienne={ficheInitiale.division}
                      actuelle={watch('division')}
                      onRestaurer={() => setValue('division', ficheInitiale.division)}
                    />
                  )}
                </Field>
                <Field label="Numéro de poste" required error={errors.numeroPoste?.message}>
                  <Input {...register('numeroPoste')} />
                  {ancienneChamp('numeroPoste', ficheInitiale?.numeroPoste)}
                </Field>
                <Field label="Marque / Modèle" error={errors.marqueModele?.message}>
                  <Input {...register('marqueModele')} />
                  {ancienneChamp('marqueModele', ficheInitiale?.marqueModele)}
                </Field>
                <Field label="Numéro de série" error={errors.numeroSerie?.message}>
                  <Input {...register('numeroSerie')} />
                  {ancienneChamp('numeroSerie', ficheInitiale?.numeroSerie)}
                </Field>
                <Field
                  label="Ordinateur"
                  required={nouvelOrdinateur}
                  error={errors.idOrdinateur?.message}
                  className={nouvelOrdinateur ? 'sm:col-span-2' : ''}
                >
                  <Select {...register('idOrdinateur')} disabled={nouvelOrdinateur}>
                    <option value="">Non référencé</option>
                      {ordinateurs.map((o) => (
                        <option key={o.idOrdinateur} value={o.idOrdinateur}>
                          {o.numeroInventaire || o.numeroSerie} — {o.marque} {o.modele} ({o.statut})
                        </option>
                      ))}
                    </Select>
                    {ficheInitiale?.ordinateur && (
                      <ValeursActuelles
                        titre="Ordinateur actuellement enregistré"
                        onRestaurer={() => {
                          setValue('idOrdinateur', String(ficheInitiale.idOrdinateur ?? ''))
                          setValue('nouvelOrdinateur', false)
                        }}
                        estActuel={ficheInitiale.idOrdinateur === Number(watch('idOrdinateur'))}
                        lignes={[
                          ["N° d'inventaire", ficheInitiale.ordinateur.numeroInventaire || '—'],
                          ['N° de série', ficheInitiale.ordinateur.numeroSerie || '—'],
                          ['Marque', `${ficheInitiale.ordinateur.marque || '—'} ${ficheInitiale.ordinateur.modele || ''}`.trim()],
                          ['Processeur', ficheInitiale.ordinateur.processeur || '—'],
                          ['RAM', ficheInitiale.ordinateur.ram || '—'],
                          ['Stockage', ficheInitiale.ordinateur.stockage || '—'],
                          ['Système', ficheInitiale.ordinateur.systemeExploitation || '—'],
                          ['Adresse IP', ficheInitiale.ordinateur.adresseIp || '—'],
                        ]}
                      />
                    )}
                  </Field>
                <Field
                  label="Poste non enregistré"
                  className="sm:col-span-2"
                  error={errors.ordinateur?.numeroSerie?.message}
                >
                  <div className="flex flex-wrap items-center gap-4 rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                    <Checkbox
                      label="Créer automatiquement cet ordinateur dans la table des ordinateurs"
                      checked={watch('nouvelOrdinateur')}
                      onChange={(v) => {
                        setValue('nouvelOrdinateur', v)
                        if (v) setValue('idOrdinateur', '')
                      }}
                    />
                    <span className="text-xs text-slate-500">
                      Un numéro de série déjà connu rattachera la fiche à l’ordinateur existant.
                    </span>
                  </div>
                </Field>
                {nouvelOrdinateur && (
                  <div className="grid gap-4 rounded-md border border-dashed border-blue-300 bg-blue-50/40 p-4 sm:col-span-2 sm:grid-cols-2">
                    <p className="flex items-center gap-2 text-sm font-semibold text-blue-800 sm:col-span-2">
                      <Monitor className="h-4 w-4" />
                      Nouvel ordinateur
                    </p>
                    <Field label="N° d'inventaire (généré si vide)" error={errors.ordinateur?.numeroInventaire?.message}>
                      <Input placeholder="Ex : INV-0042" {...register('ordinateur.numeroInventaire')} />
                    </Field>
                    <Field label="N° de série" error={errors.ordinateur?.numeroSerie?.message}>
                      <Input placeholder={watch('numeroSerie') || 'Généré si vide'} {...register('ordinateur.numeroSerie')} />
                    </Field>
                    <Field label="Marque" error={errors.ordinateur?.marque?.message}>
                      <Input placeholder={watch('marqueModele')?.split(' ')[0] || 'Ex : Dell'} {...register('ordinateur.marque')} />
                    </Field>
                    <Field label="Modèle" error={errors.ordinateur?.modele?.message}>
                      <Input {...register('ordinateur.modele')} />
                    </Field>
                    <Field label="Processeur" error={errors.ordinateur?.processeur?.message}>
                      <Input {...register('ordinateur.processeur')} />
                    </Field>
                    <Field label="RAM" error={errors.ordinateur?.ram?.message}>
                      <Input {...register('ordinateur.ram')} />
                    </Field>
                    <Field label="Stockage" error={errors.ordinateur?.stockage?.message}>
                      <Input {...register('ordinateur.stockage')} />
                    </Field>
                    <Field label="Système d'exploitation" error={errors.ordinateur?.systemeExploitation?.message}>
                      <Input {...register('ordinateur.systemeExploitation')} />
                    </Field>
                    <Field label="Adresse MAC" error={errors.ordinateur?.adresseMac?.message}>
                      <Input {...register('ordinateur.adresseMac')} />
                    </Field>
                    <Field label="Adresse IP" error={errors.ordinateur?.adresseIp?.message}>
                      <Input {...register('ordinateur.adresseIp')} />
                    </Field>
                    <Field label="Domaine" error={errors.ordinateur?.domaine?.message}>
                      <Input {...register('ordinateur.domaine')} />
                    </Field>
                    <Field label="Observation" className="sm:col-span-2" error={errors.ordinateur?.observation?.message}>
                      <Input {...register('ordinateur.observation')} />
                    </Field>
                  </div>
                )}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="mb-4 text-sm font-semibold text-slate-900">Constats</h3>
              <div className="grid gap-4">
                <Field label="Défaut signalé" required error={errors.defautSignale?.message}>
                  <Textarea rows={2} {...register('defautSignale')} />
                  {ancienneChamp('defautSignale', ficheInitiale?.defautSignale)}
                </Field>
                <Field label="Défaut constaté" error={errors.defautConstater?.message}>
                  <Textarea rows={2} {...register('defautConstater')} />
                  {ancienneChamp('defautConstater', ficheInitiale?.defautConstater)}
                </Field>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Tâches effectuées</h3>
                <Button variant="secondary" size="sm" type="button" onClick={() => append({ nomTache: '' })}>
                  <Plus className="h-3.5 w-3.5" />
                  Ajouter
                </Button>
              </div>
              {typeof errors.taches?.message === 'string' && (
      <p className="mb-3 text-xs font-medium text-rose-600">{errors.taches.message}</p>
    )}
              <div className="space-y-2">
                {fields.map((f, i) => (
                  <div key={f.id} className="flex items-center gap-2">
                    <Input placeholder={`Tâche ${i + 1}`} {...register(`taches.${i}.nomTache`)} />
                    <Button variant="ghost" size="sm" type="button" onClick={() => remove(i)} aria-label="Retirer">
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5">
              <h3 className="mb-3 text-sm font-semibold text-slate-900">Signataires</h3>
              <div className="flex flex-wrap gap-2">
                {SIGNATURE_INTERVENTION_OPTIONS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => toggleSignateur(k)}
                    className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      signateurs.includes(k)
                        ? 'border-blue-600 bg-blue-700 text-white'
                        : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {SIGNATURE_INTERVENTION[k]}
                  </button>
                ))}
              </div>
              <div className="mt-2">
                <SignaturesRestantes
                  selected={signateurs}
                  options={SIGNATURE_INTERVENTION_OPTIONS.map((k) => ({ value: k, label: SIGNATURE_INTERVENTION[k] }))}
                />
              </div>
            </div>

            <div className="grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
              <Field label="Intervenant" required error={errors.nomIntervenant?.message}>
                <Input {...register('nomIntervenant')} />
                {ancienneChamp('nomIntervenant', ficheInitiale?.nomIntervenant)}
              </Field>
              <Field label="Date de début" required error={errors.dateDebutIntervention?.message}>
                <Input type="date" {...register('dateDebutIntervention')} />
                {ancienneChamp('dateDebutIntervention', ficheInitiale ? String(ficheInitiale.dateDebutIntervention).slice(0, 10) : undefined)}
              </Field>
              <Field label="Date de fin (clôture)" error={errors.dateFinIntervention?.message}>
                <Input type="date" {...register('dateFinIntervention')} />
                {ancienneChamp('dateFinIntervention', ficheInitiale?.dateFinIntervention ? String(ficheInitiale.dateFinIntervention).slice(0, 10) : undefined)}
              </Field>
              <div className="flex flex-col justify-end gap-2">
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                  <Checkbox
                    label="Matériel testé en état de marche"
                    checked={watch('materielTesterEnEtatMarche')}
                    onChange={(v) => setValue('materielTesterEnEtatMarche', v)}
                  />
                  <Checkbox
                    label="Envoyé suivi maintenance"
                    checked={watch('materielEnvoierParSuitMaintenance')}
                    onChange={(v) => setValue('materielEnvoierParSuitMaintenance', v)}
                  />
                  <Checkbox
                    label="Réceptionné par l'utilisateur"
                    checked={watch('materielRecuParUtilisateur')}
                    onChange={(v) => setValue('materielRecuParUtilisateur', v)}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-slate-200 pt-4">
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" />
                {editing ? 'Enregistrer les modifications' : 'Enregistrer'}
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Modal
        open={nouvelEmployeOpen}
        onClose={() => setNouvelEmployeOpen(false)}
        title="Créer un utilisateur"
        subtitle="Il sera ajouté à la table des employés puis sélectionné automatiquement."
        size="lg"
      >
        {erreursEmploye.global && (
          <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {erreursEmploye.global}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nom" required error={erreursEmploye.nom}>
            <Input
              {...register('employe.nom', {
                onChange: () => setErreursEmploye((p) => ({ ...p, nom: undefined })),
              })}
            />
          </Field>
          <Field label="Prénom" required error={erreursEmploye.prenom}>
            <Input
              {...register('employe.prenom', {
                onChange: () => setErreursEmploye((p) => ({ ...p, prenom: undefined })),
              })}
            />
          </Field>
          <Field label="Poste occupé" error={errors.employe?.poste?.message}>
            <Input placeholder="Ex : Chargé de bureau" {...register('employe.poste')} />
          </Field>
          <Field label="N° poste" error={errors.employe?.numeroPoste?.message}>
            <Input placeholder="Ex : P-1042" {...register('employe.numeroPoste')} />
          </Field>
          <Field label="Structure" error={errors.employe?.structure?.message}>
            <Input placeholder="Ex : Direction SI" {...register('employe.structure')} />
          </Field>
          <Field label="Service" error={errors.employe?.service?.message}>
            <Input placeholder="Ex : Maintenance" {...register('employe.service')} />
          </Field>
          <Field label="Division" error={errors.employe?.division?.message}>
            <Select {...register('employe.division')}>
              <option value="">Division de la fiche</option>
              {DIVISIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Téléphone" error={errors.employe?.telephone?.message}>
            <Input {...register('employe.telephone')} />
          </Field>
          <Field label="Email" className="sm:col-span-2" error={errors.employe?.email?.message}>
            <Input type="email" {...register('employe.email')} />
          </Field>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setNouvelEmployeOpen(false)}>
            Annuler
          </Button>
          <Button type="button" onClick={creerEmploye} loading={creationEmploye}>
            <UserPlus className="h-4 w-4" />
            Créer l'utilisateur
          </Button>
        </div>
      </Modal>
    </div>
  )
}
