import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, FileCog, Pencil, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Badge, StatusBadge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { SignaturesRestantes } from '../../components/ui/MissingSignatures'
import { FormatageForm, type FormatageInitialValues } from './FormatageForm'
import { interventionService } from '../../services'
import type { FicheFormatage, FicheIntervention } from '../../types'
import {
  SIGNATURE_FORMATAGE,
  SIGNATURE_FORMATAGE_OPTIONS,
  SIGNATURE_INTERVENTION,
  SIGNATURE_INTERVENTION_OPTIONS,
  TYPE_MATERIEL,
} from '../../utils/constants'
import { formatDate, formatDateTime, todayInputValue } from '../../utils/format'

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
    </div>
  )
}

export default function InterventionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [inter, setInter] = useState<FicheIntervention | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [formatageOpen, setFormatageOpen] = useState(false)
  const [formatageEditOpen, setFormatageEditOpen] = useState(false)
  const [formatageToDelete, setFormatageToDelete] = useState(false)
  const [toDelete, setToDelete] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    interventionService
      .get(Number(id))
      .then(setInter)
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(load, [load])

  if (loading) return <Loading />
  if (error || !inter) return <ErrorState message={error} onRetry={load} />

  const closed = Boolean(inter.dateFinIntervention)
  const docRef = inter.etatDeBesoin?.document?.reference ?? 'Document'

  const close = async () => {
    setBusy(true)
    try {
      await interventionService.update(inter.idIntervention, { dateFinIntervention: todayInputValue() })
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await interventionService.remove(inter.idIntervention)
      navigate('/interventions')
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de suppression")
      setToDelete(false)
    } finally {
      setBusy(false)
    }
  }

  const handleDeleteFormatage = async () => {
    if (!inter?.formatage) return
    setBusy(true)
    try {
      await interventionService.removeFormatage(inter.formatage.idFormatage)
      setFormatageToDelete(false)
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de suppression")
      setFormatageToDelete(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title={`Fiche d'intervention`}
        subtitle={
          <>
            <Link to={`/documents/${inter.etatDeBesoin?.idDocument}`} className="font-medium text-blue-700 hover:underline">
              {docRef}
            </Link>{' '}
            <Badge className="ml-1 bg-slate-100 text-slate-700 ring-slate-500/20">{TYPE_MATERIEL[inter.typeMateriel]}</Badge>{' '}
            {inter.interventionUrgente && <Badge tone="rose">Urgente</Badge>}{' '}
            {closed ? <StatusBadge label="Clôturée" tone="emerald" /> : <StatusBadge label="En cours" tone="amber" />}
          </>
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
              Retour
            </Button>
            {!closed && (
              <Button variant="success" onClick={close} loading={busy}>
                <Check className="h-4 w-4" />
                Clôturer
              </Button>
            )}
            <Button variant="secondary" onClick={() => navigate(`/interventions/${inter.idIntervention}/modifier`)}>
              <Pencil className="h-4 w-4" />
              Modifier
            </Button>
            <Button variant="ghost" onClick={() => setToDelete(true)} aria-label="Supprimer">
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </>
        }
      />

      {error && <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Informations" className="lg:col-span-1">
          <dl>
            <Row label="Signale par" value={inter.signalePar} />
            <Row label="Utilisateur" value={inter.utilisateur} />
            <Row label="Structure" value={inter.structure} />
            <Row label="Division" value={inter.division} />
            <Row label="Poste" value={inter.numeroPoste} />
            <Row label="Marque / Modèle" value={inter.marqueModele} />
            <Row label="N° série" value={inter.numeroSerie} />
            <Row label="Intervenant" value={inter.nomIntervenant} />
            <Row label="Début" value={formatDateTime(inter.dateDebutIntervention)} />
            <Row label="Fin" value={inter.dateFinIntervention ? formatDateTime(inter.dateFinIntervention) : '—'} />
            {inter.ordinateur && (
              <Row
                label="Ordinateur"
                value={
                  <Link to={`/ordinateurs`} className="text-blue-700 hover:underline">
                    {inter.ordinateur.numeroInventaire || inter.ordinateur.numeroSerie}
                  </Link>
                }
              />
            )}
          </dl>
          <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-sm">
            <Flag checked={inter.materielTesterEnEtatMarche} label="Testé en état de marche" />
            <Flag checked={inter.materielEnvoierParSuitMaintenance} label="Envoyé suivi maintenance" />
            <Flag checked={inter.materielRecuParUtilisateur} label="Réceptionné par l'utilisateur" />
          </div>
        </Card>

        <div className="grid gap-6 lg:col-span-2">
          <Card title="Constats">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Défaut signalé</p>
                <p className="text-sm text-slate-800">{inter.defautSignale || '—'}</p>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Défaut constaté</p>
                <p className="text-sm text-slate-800">{inter.defautConstater || '—'}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Tâches effectuées ({inter.taches.length})
                </p>
                {inter.taches.length === 0 ? (
                  <p className="text-sm text-slate-400">Aucune tâche enregistrée.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {inter.taches.map((t) => (
                      <li key={t.idTache} className="flex items-center gap-2 text-sm text-slate-700">
                        <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                        {t.nomTache}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Signataires</p>
                <div className="flex flex-wrap gap-1.5">
                  {inter.signatures.map((s) => (
                    <Badge key={s.idSignature}>{SIGNATURE_INTERVENTION[s.typeSignature]}</Badge>
                  ))}
                </div>
                <div className="mt-2">
                  <SignaturesRestantes
                    selected={inter.signatures.map((s) => s.typeSignature)}
                    options={SIGNATURE_INTERVENTION_OPTIONS.map((k) => ({ value: k, label: SIGNATURE_INTERVENTION[k] }))}
                  />
                </div>
              </div>
            </div>
          </Card>

          <Card
            title="Fiche de formatage"
            subtitle={inter.formatage ? `Créée le ${formatDate(inter.formatage.dateCreation)}` : 'Non réalisée'}
            action={
              inter.formatage ? (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setFormatageEditOpen(true)}>
                    <Pencil className="h-4 w-4" />
                    Modifier
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setFormatageToDelete(true)}
                    aria-label="Supprimer la fiche de formatage"
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              ) : (
                <Button size="sm" onClick={() => setFormatageOpen(true)}>
                  <FileCog className="h-4 w-4" />
                  Renseigner
                </Button>
              )
            }
          >
            {inter.formatage ? (
              <FormatageSummary formatage={inter.formatage} />
            ) : (
              <EmptyState title="Pas de formatage" message="Renseignez la fiche de formatage si une réinstallation a eu lieu." />
            )}
          </Card>
        </div>
      </div>

      <FormatageModal
        open={formatageOpen}
        onClose={() => setFormatageOpen(false)}
        interventionId={inter.idIntervention}
        onSaved={load}
        defaultDivision={inter.division}
        defaultEmploye={inter.employe ?? null}
      />

      {inter.formatage && (
        <FormatageEditModal
          open={formatageEditOpen}
          onClose={() => setFormatageEditOpen(false)}
          formatage={inter.formatage}
          onSaved={load}
          defaultDivision={inter.division}
          defaultEmploye={inter.employe ?? null}
        />
      )}

      <ConfirmDialog
        open={formatageToDelete}
        onClose={() => setFormatageToDelete(false)}
        onConfirm={handleDeleteFormatage}
        loading={busy}
        title="Supprimer la fiche de formatage"
        message="Cette fiche de formatage sera définitivement supprimée de l'intervention."
      />

      <ConfirmDialog
        open={toDelete}
        onClose={() => setToDelete(false)}
        onConfirm={handleDelete}
        loading={busy}
        title="Supprimer l'intervention"
        message={`Supprimer cette fiche d'intervention et son formatage éventuel ?`}
      />
    </div>
  )
}

function Flag({ checked, label }: { checked: boolean; label: string }) {
  return (
    <p className={checked ? 'flex items-center gap-2 text-slate-700' : 'flex items-center gap-2 text-slate-400'}>
      <span className={`h-2 w-2 rounded-full ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`} />
      {label}
    </p>
  )
}

function FormatageSummary({ formatage }: { formatage: NonNullable<FicheIntervention['formatage']> }) {
  const fmt = formatage
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap gap-x-8 gap-y-2">
        <Row label="Utilisateur" value={`${fmt.prenomUtilisateur} ${fmt.nomUtilisateur}`} />
        <Row
          label="Fiche employé"
          value={fmt.employe ? `${fmt.employe.nom} ${fmt.employe.prenom}` : 'Non rattachée'}
        />
        <Row label="Division" value={fmt.division} />
        <Row label="Poste" value={fmt.numeroPoste} />
        <Row label="Cause" value={fmt.autreCause || fmt.causeFormatage} />
        <Row label="Motif" value={fmt.motif || '—'} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Machine</p>
          <dl>
            <Row
              label="Ordinateur"
              value={
                fmt.ordinateur
                  ? `${fmt.ordinateur.marque} ${fmt.ordinateur.modele}${fmt.ordinateur.numeroInventaire ? ` — ${fmt.ordinateur.numeroInventaire}` : ''} (${fmt.ordinateur.numeroSerie})`
                  : 'Non rattaché'
              }
            />
            <Row label="Marque / modèle" value={fmt.marqueEtModel} />
            <Row label="N° série" value={fmt.numSerie} />
            <Row label="Processeur" value={fmt.precesseur} />
            <Row label="RAM" value={fmt.ram} />
            <Row label="Disque SSD" value={fmt.disqueSsd} />
            <Row label="Partition OS" value={fmt.partitionOs} />
            <Row label="OS installé" value={fmt.osInstalle} />
            <Row label="Licence OS" value={fmt.licenceOs} />
            <Row label="Antivirus" value={fmt.antivirusInstalle} />
          </dl>
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Réseau & logiciel</p>
          <dl>
            <Row label="Connecté réseau" value={fmt.pcConnecterReseau ? 'Oui' : 'Non'} />
            <Row label="Mode de connexion" value={fmt.modeConnection} />
            <Row label="Application" value={fmt.nomApplication} />
            <Row label="Licence" value={fmt.licence} />
            <Row label="Entrée" value={formatDate(fmt.dateEntree)} />
            <Row label="Sortie" value={formatDate(fmt.dateSortie)} />
          </dl>
          <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Données sauvegardées</p>
          <div className="flex flex-wrap gap-1.5">
            {fmt.donneesSauvegardees.map((d) => (
              <Badge key={d.idDonnee} tone="violet">
                {d.typeDonnee}
                {d.autreDonnee ? ` — ${d.autreDonnee}` : ''}
              </Badge>
            ))}
          </div>
          <p className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Signataires</p>
          <div className="flex flex-wrap gap-1.5">
            {fmt.signateur.map((s) => (
              <Badge key={s.idSignature} tone="blue">
                {s.typeSignature}
              </Badge>
            ))}
          </div>
          <div className="mt-2">
            <SignaturesRestantes
              selected={fmt.signateur.map((s) => s.typeSignature)}
              options={SIGNATURE_FORMATAGE_OPTIONS.map((k) => ({ value: k, label: SIGNATURE_FORMATAGE[k] }))}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

function FormatageModal({
  open,
  onClose,
  interventionId,
  onSaved,
  defaultDivision,
  defaultEmploye,
}: {
  open: boolean
  onClose: () => void
  interventionId: number
  onSaved: () => void
  defaultDivision: FicheIntervention['division']
  defaultEmploye?: FicheIntervention['employe']
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (values: unknown) => {
    setError('')
    setSaving(true)
    try {
      await interventionService.createFormatage(interventionId, values)
      onClose()
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d'enregistrement")
    } finally {
      setSaving(false)
    }
  }

return (
    <Modal open={open} onClose={onClose} title="Fiche de formatage" subtitle="Renseignez les détails de la réinstallation" size="xl">
      {error && <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <FormatageForm
        defaultDivision={defaultDivision}
        defaultEmploye={defaultEmploye}
        submitting={saving}
        onSubmit={submit}
      />
    </Modal>
  )
}

/** Traduit une fiche enregistrée en valeurs initiales pour le formulaire. */
function valeursInitialesFormatage(fmt: FicheFormatage): FormatageInitialValues {
  return {
    causeFormatage: fmt.causeFormatage,
    autreCause: fmt.autreCause ?? '',
    motif: fmt.motif ?? '',
    nomIntervenant: fmt.nomIntervenant ?? '',
    precesseur: fmt.precesseur ?? '',
    ram: fmt.ram ?? '',
    disqueSsd: fmt.disqueSsd ?? '',
    partitionOs: fmt.partitionOs ?? '',
    osInstalle: fmt.osInstalle ?? '',
    licenceOs: fmt.licenceOs ?? '',
    antivirusInstalle: fmt.antivirusInstalle ?? '',
    modeConnection: fmt.modeConnection,
    nomApplication: fmt.nomApplication ?? '',
    licence: fmt.licence ?? undefined,
    dateEntree: fmt.dateEntree,
    dateSortie: fmt.dateSortie ?? null,
    intervenantInformatique: fmt.intervenantInformatique,
    utilisateur: fmt.utilisateur,
    pcConnecterReseau: fmt.pcConnecterReseau,
    marqueEtModel: fmt.marqueEtModel ?? null,
    numSerie: fmt.numSerie ?? null,
    nomUtilisateur: fmt.nomUtilisateur,
    prenomUtilisateur: fmt.prenomUtilisateur,
    division: fmt.division,
    numeroPoste: fmt.numeroPoste,
    idEmploye: fmt.idEmploye ?? null,
    employe: fmt.employe ?? null,
    idOrdinateur: fmt.idOrdinateur ?? null,
    ordinateur: fmt.ordinateur ?? null,
    donneesSauvegardees: fmt.donneesSauvegardees ?? [],
    signateurs: (fmt.signateur ?? []).map((s) => s.typeSignature),
  }
}

function FormatageEditModal({
  open,
  onClose,
  formatage,
  onSaved,
  defaultDivision,
  defaultEmploye,
}: {
  open: boolean
  onClose: () => void
  formatage: FicheFormatage
  onSaved: () => void
  defaultDivision: FicheIntervention['division']
  defaultEmploye?: FicheIntervention['employe']
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const submit = async (values: unknown) => {
    setError('')
    setSaving(true)
    try {
      await interventionService.updateFormatage(formatage.idFormatage, values)
      onClose()
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur d'enregistrement")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Modifier la fiche de formatage"
      subtitle="Mettez à jour les informations de la réinstallation"
      size="xl"
    >
      {error && <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <FormatageForm
        defaultDivision={defaultDivision}
        defaultEmploye={defaultEmploye}
        submitting={saving}
        onSubmit={submit}
        initialValues={valeursInitialesFormatage(formatage)}
      />
    </Modal>
  )
}
