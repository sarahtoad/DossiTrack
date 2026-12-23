import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field } from '../../components/ui/Field'
import { Checkbox, Input, Select } from '../../components/ui/inputs'
import { MissingSignatures } from '../../components/ui/MissingSignatures'
import { AncienneValeur } from '../../components/ui/AncienneValeur'
import { ErrorState, Loading } from '../../components/ui/states'
import { EmployeSelect } from '../../components/selectors/EmployeSelect'
import {
  draftDepuisEmploye,
  employeVide,
  employeVersPayload,
  type EmployeDraft,
  type ModeEmploye,
} from '../../components/selectors/employeDraft'
import { documentService, employeService, motifService } from '../../services'
import type {
  Division,
  EmployeInput,
  Motif,
  RaisonChangement,
  StatutDocument,
  TypeDocument,
  TypeEtat,
  Version,
} from '../../types'
import {
  DIVISIONS,
  RAISON_CHANGEMENT,
  STATUT_DOCUMENT,
  TYPE_DOCUMENT,
  TYPE_ETAT,
  TYPE_ETAT_OPTIONS,
  VERSIONS,
} from '../../utils/constants'

interface General {
  reference: string
  version: Version
  typeDocument: TypeDocument
  statut: StatutDocument
  division: Division
}

interface EbItem {
  designation: string
  quantite: number
  observation: string
}

interface EbForm {
  types: TypeEtat[]
  date: string
  dateReception: string
  idMotif: string
  items: EbItem[]
}

interface DdForm {
  mode: ModeEmploye
  employe: EmployeDraft
  nomDemandeur: string
  prenomDemandeur: string
  division: Division
  service: string
  departement: string
  posteGarde: string
  domaine: string
  raisonChangement: RaisonChangement
  raisonAutre: string
  visaSecteur: boolean
  signatureDemandeur: boolean
  dateDemande: string
}

const emptyEbItem = (): EbItem => ({ designation: '', quantite: 1, observation: '' })

export default function EditDocumentPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [typeFichier, setTypeFichier] = useState('')

  const [general, setGeneral] = useState<General>({
    reference: '',
    version: 'V1',
    typeDocument: 'ARRIVEE',
    statut: 'EN_COURS',
    division: 'DIV1',
  })
  const [motifs, setMotifs] = useState<Motif[]>([])
  const [eb, setEb] = useState<EbForm | null>(null)
  const [dd, setDd] = useState<DdForm | null>(null)
  const [original, setOriginal] = useState<{ general: General; eb: EbForm | null; dd: DdForm | null } | null>(null)

  useEffect(() => {
    Promise.all([documentService.get(Number(id)), motifService.list(), employeService.list()])
      .then(([doc, ms, es]) => {
        setTypeFichier(doc.typeFichier)
        setMotifs(ms)
        const g: General = {
          reference: doc.reference,
          version: doc.version,
          typeDocument: doc.typeDocument,
          statut: doc.statut,
          division: doc.division,
        }
        let ebForm: EbForm | null = null
        if (doc.etatDeBesoin) {
          ebForm = {
            types: doc.etatDeBesoin.typesEtatBesoin.map((t) => t.typeEtat),
            date: String(doc.etatDeBesoin.date).slice(0, 10),
            dateReception: String(doc.etatDeBesoin.dateReception ?? doc.etatDeBesoin.date).slice(0, 10),
            idMotif: String(doc.etatDeBesoin.idMotif),
            items: doc.etatDeBesoin.items.map((it) => ({
              designation: it.designation,
              quantite: it.quantite,
              observation: it.observation ?? '',
            })),
          }
        }
        let ddForm: DdForm | null = null
        if (doc.demandeDomaine) {
          const employe = es.find((e) => e.idEmploye === doc.demandeDomaine?.idEmploye) ?? null
          ddForm = {
            mode: 'EXISTANT',
            employe: employe ? draftDepuisEmploye(employe) : employeVide(),
            nomDemandeur: doc.demandeDomaine.nomDemandeur,
            prenomDemandeur: doc.demandeDomaine.prenomDemandeur,
            division: doc.demandeDomaine.division,
            service: doc.demandeDomaine.service ?? '',
            departement: doc.demandeDomaine.departement ?? '',
            posteGarde: doc.demandeDomaine.posteGarde ?? '',
            domaine: doc.demandeDomaine.domaine ?? '',
            raisonChangement: doc.demandeDomaine.raisonChangement,
            raisonAutre: doc.demandeDomaine.raisonAutre ?? '',
            visaSecteur: doc.demandeDomaine.visaSecteur,
            signatureDemandeur: doc.demandeDomaine.signatureDemandeur,
            dateDemande: String(doc.demandeDomaine.dateDemande).slice(0, 10),
          }
        }
        setGeneral(g)
        setEb(ebForm)
        setDd(ddForm)
        setOriginal({ general: g, eb: ebForm, dd: ddForm })
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [id])

  const isDepart = general.typeDocument === 'DEPART'

  const setG = (patch: Partial<General>) => setGeneral((prev) => ({ ...prev, ...patch }))
  const setEbPatch = (patch: Partial<EbForm>) => setEb((prev) => (prev ? { ...prev, ...patch } : prev))
  const setDdPatch = (patch: Partial<DdForm>) => setDd((prev) => (prev ? { ...prev, ...patch } : prev))

  const toggleTypeEtat = (t: TypeEtat) =>
    setEbPatch({ types: eb?.types.includes(t) ? eb.types.filter((x) => x !== t) : [...(eb?.types ?? []), t] })

  const updateEbItem = (i: number, patch: Partial<EbItem>) =>
    setEbPatch({ items: (eb?.items ?? []).map((it, idx) => (idx === i ? { ...it, ...patch } : it)) })

  const submit = async () => {
    setError('')
    if (!general.reference.trim()) {
      setError('La référence est requise.')
      return
    }
    if (eb) {
      if (!eb.idMotif) {
        setError('Sélectionnez le motif de l’état de besoin.')
        return
      }
      if (eb.types.length === 0) {
        setError('Sélectionnez au moins un type d’état de besoin.')
        return
      }
      const itemsOk = eb.items.every((it) => it.designation.trim())
      if (eb.items.length === 0 || !itemsOk) {
        setError('Chaque article du motif doit avoir une désignation.')
        return
      }
    }
      if (dd) {
        if (dd.mode === 'NOUVEAU' && (!dd.employe.nom.trim() || !dd.employe.prenom.trim())) {
          setError('Le nom et le prénom du demandeur sont requis.')
          return
        }
        if (dd.mode === 'EXISTANT' && !dd.employe.idEmploye) {
          setError('Sélectionnez un employé déjà enregistré.')
          return
        }
        if (!dd.dateDemande) {
          setError('La date de la demande est requise.')
          return
        }
      }


    setSaving(true)
    try {
      const payload: Record<string, unknown> = {
        reference: general.reference.trim(),
        version: general.version,
        typeDocument: general.typeDocument,
        statut: general.statut,
        division: general.division,
      }
      if (eb) {
        payload.etatDeBesoin = {
          types: eb.types,
          date: eb.date,
          dateReception: eb.dateReception || eb.date,
          idMotif: Number(eb.idMotif),
          items: eb.items
            .filter((it) => it.designation.trim())
            .map((it) => ({
              designation: it.designation.trim(),
              quantite: Number(it.quantite) || 1,
              observation: it.observation || null,
            })),
        }
      }
      if (dd) {
        const employe: EmployeInput | undefined =
          dd.mode === 'NOUVEAU'
            ? {
                nom: dd.employe.nom.trim(),
                prenom: dd.employe.prenom.trim(),
                ...employeVersPayload(dd.employe),
              }
            : undefined
        payload.demandeDomaine = {
          idEmploye: dd.mode === 'EXISTANT' && dd.employe.idEmploye ? dd.employe.idEmploye : undefined,
          employe,
          nomDemandeur: dd.employe.nom.trim(),
          prenomDemandeur: dd.employe.prenom.trim(),
          division: dd.division,
          service: dd.service,
          departement: dd.departement,
          posteGarde: dd.posteGarde,
          domaine: dd.domaine,
          raisonChangement: dd.raisonChangement,
          raisonAutre: dd.raisonAutre,
          visaSecteur: dd.visaSecteur,
          signatureDemandeur: dd.signatureDemandeur,
          dateDemande: dd.dateDemande,
        }
      }
      await documentService.update(Number(id), payload)
      navigate(`/documents/${id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d'enregistrement")
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />
  if (error && !saving) return <ErrorState message={error} onRetry={() => window.location.reload()} />
  if (!original) return <Loading />

  return (
    <div>
      <PageHeader
        title="Modifier le document"
        subtitle="Les valeurs actuelles sont pré-remplies, modifiez-les puis enregistrez."
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Annuler
          </Button>
        }
      />

      {error && <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="space-y-6">
        <Card className="max-w-2xl" title="Informations générales">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Référence" required>
              <Input value={general.reference} onChange={(e) => setG({ reference: e.target.value })} />
              <AncienneValeur
                ancienne={original.general.reference}
                actuelle={general.reference}
                onRestaurer={() => setG({ reference: original.general.reference })}
              />
            </Field>
            <Field label="Version" required>
              <Select value={general.version} onChange={(e) => setG({ version: e.target.value as Version })}>
                {VERSIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
              <AncienneValeur
                ancienne={original.general.version}
                actuelle={general.version}
                onRestaurer={() => setG({ version: original.general.version })}
              />
            </Field>
            <Field label="Type de document" required>
              <Select
                value={general.typeDocument}
                onChange={(e) => setG({ typeDocument: e.target.value as TypeDocument })}
              >
                {(Object.keys(TYPE_DOCUMENT) as TypeDocument[]).map((t) => (
                  <option key={t} value={t}>
                    {TYPE_DOCUMENT[t]}
                  </option>
                ))}
              </Select>
              <AncienneValeur
                ancienne={TYPE_DOCUMENT[original.general.typeDocument]}
                actuelle={TYPE_DOCUMENT[general.typeDocument]}
                onRestaurer={() => setG({ typeDocument: original.general.typeDocument })}
              />
            </Field>
            <Field label="Statut" required>
              <Select value={general.statut} onChange={(e) => setG({ statut: e.target.value as StatutDocument })}>
                {(Object.keys(STATUT_DOCUMENT) as StatutDocument[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUT_DOCUMENT[s]}
                  </option>
                ))}
              </Select>
              <AncienneValeur
                ancienne={STATUT_DOCUMENT[original.general.statut]}
                actuelle={STATUT_DOCUMENT[general.statut]}
                onRestaurer={() => setG({ statut: original.general.statut })}
              />
            </Field>
            <Field label="Division" required>
              <Select value={general.division} disabled={isDepart} onChange={(e) => setG({ division: e.target.value as Division })}>
                {isDepart ? (
                  <option value="DIV1">Division principale</option>
                ) : (
                  DIVISIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))
                )}
              </Select>
              {isDepart && (
                <p className="mt-1 text-xs text-slate-500">
                  Les documents de départ sont à la division principale (DIV1).
                </p>
              )}
              <AncienneValeur
                ancienne={original.general.division}
                actuelle={general.division}
                onRestaurer={() => setG({ division: original.general.division })}
              />
            </Field>
          </div>
        </Card>

        {typeFichier === 'ETAT_DE_BESOIN' && eb && (
          <Card className="max-w-3xl" title="État de besoin">
            <div className="space-y-5">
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
                        eb.types.includes(k)
                          ? 'border-blue-600 bg-blue-700 text-white'
                          : 'border-slate-300 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {TYPE_ETAT[k]}
                    </button>
                  ))}
                </div>
                <AncienneValeur
                  ancienne={original.eb ? original.eb.types.map((t) => TYPE_ETAT[t]).join(', ') : undefined}
                  actuelle={eb.types.map((t) => TYPE_ETAT[t]).join(', ')}
                  onRestaurer={() => original.eb && setEbPatch({ types: original.eb.types })}
                />
                {eb.types.length === 0 && (
                  <p className="mt-1 text-sm text-rose-600">Sélectionnez au moins un type d'état de besoin.</p>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date d'envoi" required>
                  <Input type="date" value={eb.date} onChange={(e) => setEbPatch({ date: e.target.value })} />
                  <AncienneValeur
                    ancienne={original.eb?.date}
                    actuelle={eb.date}
                    onRestaurer={() => original.eb && setEbPatch({ date: original.eb.date })}
                  />
                </Field>
                <Field label="Date de réception" required>
                  <Input
                    type="date"
                    value={eb.dateReception}
                    onChange={(e) => setEbPatch({ dateReception: e.target.value })}
                  />
                  <AncienneValeur
                    ancienne={original.eb?.dateReception}
                    actuelle={eb.dateReception}
                    onRestaurer={() => original.eb && setEbPatch({ dateReception: original.eb.dateReception })}
                  />
                </Field>
              </div>

              <Field label="Motif" required>
                <Select value={eb.idMotif} onChange={(e) => setEbPatch({ idMotif: e.target.value })}>
                  <option value="">Sélectionner un motif…</option>
                  {motifs.map((m) => (
                    <option key={m.idMotif} value={m.idMotif}>
                      {m.nom}
                    </option>
                  ))}
                </Select>
                <AncienneValeur
                  ancienne={motifs.find((m) => String(m.idMotif) === String(original.eb?.idMotif))?.nom}
                  actuelle={motifs.find((m) => String(m.idMotif) === String(eb.idMotif))?.nom}
                  onRestaurer={() => original.eb && setEbPatch({ idMotif: original.eb.idMotif })}
                />
              </Field>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-700">Articles du besoin</p>
                  <Button variant="secondary" size="sm" type="button" onClick={() => setEbPatch({ items: [...(eb.items ?? []), emptyEbItem()] })}>
                    <Plus className="h-3.5 w-3.5" />
                    Article
                  </Button>
                </div>
                <div className="space-y-2">
                  {eb.items.length === 0 && (
                    <p className="rounded-md bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
                      Aucun article. Ajoutez un article pour détailler le besoin.
                    </p>
                  )}
                  {eb.items.map((it, i) => (
                    <div key={i} className="grid grid-cols-12 items-start gap-2">
                      <div className="col-span-6">
                        <Input
                          placeholder="Désignation"
                          value={it.designation}
                          onChange={(e) => updateEbItem(i, { designation: e.target.value })}
                        />
                      </div>
                      <div className="col-span-2">
                        <Input
                          type="number"
                          min={1}
                          placeholder="Qté"
                          value={it.quantite}
                          onChange={(e) => updateEbItem(i, { quantite: Number(e.target.value) || 1 })}
                        />
                      </div>
                      <div className="col-span-3">
                        <Input
                          placeholder="Observation"
                          value={it.observation}
                          onChange={(e) => updateEbItem(i, { observation: e.target.value })}
                        />
                      </div>
                      <div className="col-span-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          onClick={() => setEbPatch({ items: (eb.items ?? []).filter((_, idx) => idx !== i) })}
                          aria-label="Retirer l'article"
                        >
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}

        {typeFichier === 'DEMANDE_DOMAINE' && dd && (
          <Card className="max-w-3xl" title="Demande de mot de passe de domaine">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <EmployeSelect
                    value={dd.employe}
                    onChange={(draft) =>
                      setDdPatch({
                        employe: draft,
                        nomDemandeur: draft.nom,
                        prenomDemandeur: draft.prenom,
                        division: (draft.division || dd.division) as Division,
                        service: draft.service || dd.service,
                      })
                    }
                    mode={dd.mode}
                    onModeChange={(mode) =>
                      setDdPatch({
                        mode,
                        employe: mode === 'EXISTANT' ? { ...dd.employe, nom: '', prenom: '' } : employeVide(),
                      })
                    }
                    error={error ?? undefined}
                    nomLabel="Nom du demandeur"
                    prenomLabel="Prénom du demandeur"
                  />
                  <AncienneValeur
                    ancienne={original.dd ? `${original.dd.nomDemandeur} ${original.dd.prenomDemandeur}`.trim() : undefined}
                    actuelle={`${dd.nomDemandeur} ${dd.prenomDemandeur}`.trim()}
                    onRestaurer={() =>
                      original.dd &&
                      setDdPatch({
                        employe: original.dd.employe,
                        nomDemandeur: original.dd.nomDemandeur,
                        prenomDemandeur: original.dd.prenomDemandeur,
                      })
                    }
                  />
                </div>
                <Field label="Division" required>
                  <Select value={dd.division} onChange={(e) => setDdPatch({ division: e.target.value as Division })}>
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </Select>
                  <AncienneValeur
                    ancienne={original.dd?.division}
                    actuelle={dd.division}
                    onRestaurer={() => original.dd && setDdPatch({ division: original.dd.division })}
                  />
                </Field>
                <Field label="Service">
                  <Input value={dd.service} onChange={(e) => setDdPatch({ service: e.target.value })} />
                  <AncienneValeur
                    ancienne={original.dd?.service}
                    actuelle={dd.service}
                    onRestaurer={() => original.dd && setDdPatch({ service: original.dd.service })}
                  />
                </Field>
                <Field label="Département">
                  <Input value={dd.departement} onChange={(e) => setDdPatch({ departement: e.target.value })} />
                  <AncienneValeur
                    ancienne={original.dd?.departement}
                    actuelle={dd.departement}
                    onRestaurer={() => original.dd && setDdPatch({ departement: original.dd.departement })}
                  />
                </Field>
                <Field label="Poste de garde">
                  <Input value={dd.posteGarde} onChange={(e) => setDdPatch({ posteGarde: e.target.value })} />
                  <AncienneValeur
                    ancienne={original.dd?.posteGarde}
                    actuelle={dd.posteGarde}
                    onRestaurer={() => original.dd && setDdPatch({ posteGarde: original.dd.posteGarde })}
                  />
                </Field>
                <Field label="Domaine">
                  <Input value={dd.domaine} onChange={(e) => setDdPatch({ domaine: e.target.value })} />
                  <AncienneValeur
                    ancienne={original.dd?.domaine}
                    actuelle={dd.domaine}
                    onRestaurer={() => original.dd && setDdPatch({ domaine: original.dd.domaine })}
                  />
                </Field>
                <Field label="Raison du changement" required>
                  <Select
                    value={dd.raisonChangement}
                    onChange={(e) => setDdPatch({ raisonChangement: e.target.value as RaisonChangement })}
                  >
                    {(Object.keys(RAISON_CHANGEMENT) as RaisonChangement[]).map((r) => (
                      <option key={r} value={r}>
                        {RAISON_CHANGEMENT[r]}
                      </option>
                    ))}
                  </Select>
                  <AncienneValeur
                    ancienne={original.dd ? RAISON_CHANGEMENT[original.dd.raisonChangement] : undefined}
                    actuelle={RAISON_CHANGEMENT[dd.raisonChangement]}
                    onRestaurer={() => original.dd && setDdPatch({ raisonChangement: original.dd.raisonChangement })}
                  />
                </Field>
                {dd.raisonChangement === 'AUTRE' && (
                  <Field label="Autre raison">
                    <Input value={dd.raisonAutre} onChange={(e) => setDdPatch({ raisonAutre: e.target.value })} />
                    <AncienneValeur
                      ancienne={original.dd?.raisonAutre}
                      actuelle={dd.raisonAutre}
                      onRestaurer={() => original.dd && setDdPatch({ raisonAutre: original.dd.raisonAutre })}
                    />
                  </Field>
                )}
                <Field label="Date de la demande" required>
                  <Input type="date" value={dd.dateDemande} onChange={(e) => setDdPatch({ dateDemande: e.target.value })} />
                  <AncienneValeur
                    ancienne={original.dd?.dateDemande}
                    actuelle={dd.dateDemande}
                    onRestaurer={() => original.dd && setDdPatch({ dateDemande: original.dd.dateDemande })}
                  />
                </Field>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <Checkbox
                  label="Visa du secteur"
                  checked={dd.visaSecteur}
                  onChange={(v) => setDdPatch({ visaSecteur: v })}
                />
                <Checkbox
                  label="Signature du demandeur"
                  checked={dd.signatureDemandeur}
                  onChange={(v) => setDdPatch({ signatureDemandeur: v })}
                />
              </div>
              {original.dd && (
                <AncienneValeur
                  ancienne={`Visa : ${original.dd.visaSecteur ? 'oui' : 'non'} — Signature : ${original.dd.signatureDemandeur ? 'oui' : 'non'}`}
                  actuelle={`Visa : ${dd.visaSecteur ? 'oui' : 'non'} — Signature : ${dd.signatureDemandeur ? 'oui' : 'non'}`}
                  onRestaurer={() =>
                    setDdPatch({
                      visaSecteur: original.dd!.visaSecteur,
                      signatureDemandeur: original.dd!.signatureDemandeur,
                    })
                  }
                />
              )}
              <MissingSignatures
                selected={[dd.visaSecteur ? 'VISASECTEUR' : '', dd.signatureDemandeur ? 'SIGNATUREDEMANDEUR' : ''].filter(Boolean)}
                options={[
                  { value: 'VISASECTEUR', label: 'Visa du secteur' },
                  { value: 'SIGNATUREDEMANDEUR', label: 'Signature du demandeur' },
                ]}
                title="Cette demande est incomplète : ces signatures manquent"
              />
            </div>
          </Card>
        )}

        <Card className="max-w-2xl">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              {typeFichier ? `Type de fichier : ${typeFichier}` : ''}
            </p>
            <Button onClick={submit} loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer les modifications
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}