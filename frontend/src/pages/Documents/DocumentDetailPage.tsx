import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Download, FileText, Pencil, Trash2, Upload, Wrench } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Badge } from '../../components/ui/Badge'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { MissingSignatures } from '../../components/ui/MissingSignatures'
import { Input } from '../../components/ui/inputs'
import { documentService } from '../../services'
import type { Document, FichierDocument, StatutDocument } from '../../types'
import {
  RAISON_CHANGEMENT,
  STATUT_DOCUMENT,
  STATUT_DOCUMENT_STYLES,
  TYPE_DOCUMENT,
  TYPE_ETAT,
  TYPE_FICHIER,
} from '../../utils/constants'
import { formatBytes, formatDate, formatDateTime } from '../../utils/format'

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1.5 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value || '—'}</dd>
    </div>
  )
}

export default function DocumentDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [doc, setDoc] = useState<Document | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [toDelete, setToDelete] = useState(false)
  const [toDeleteFile, setToDeleteFile] = useState<FichierDocument | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    documentService
      .get(Number(id))
      .then(setDoc)
      .catch((e) => setError(e instanceof Error ? e.message : 'Erreur de chargement'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(load, [load])

  if (loading) return <Loading />
  if (error || !doc) return <ErrorState message={error} onRetry={load} />

  const eb = doc.etatDeBesoin
  const dd = doc.demandeDomaine
  const archived = doc.statut === 'TRAITER' || doc.statut === 'REFUSER'

  const setStatut = async (statut: StatutDocument) => {
    setBusy(true)
    try {
      const updated = await documentService.updateStatut(doc.idDocument, statut)
      setDoc(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur')
      window.scrollTo(0, 0)
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    setBusy(true)
    try {
      await documentService.remove(doc.idDocument)
      navigate('/documents')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de suppression')
      setToDelete(false)
    } finally {
      setBusy(false)
    }
  }

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) return
    const form = new FormData()
    form.append('file', file)
    setSaving(true)
    try {
      await documentService.uploadFichier(doc.idDocument, form)
      setFile(null)
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur d'envoi")
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteFile = async () => {
    if (!toDeleteFile) return
    setSaving(true)
    try {
      await documentService.removeFichier(toDeleteFile.idFichier)
      setToDeleteFile(null)
      load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur de suppression')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader
        title={doc.reference}
        subtitle={
          <>
            <Badge tone={doc.typeDocument === 'ARRIVEE' ? 'emerald' : 'violet'}>{TYPE_DOCUMENT[doc.typeDocument]}</Badge>{' '}
            <Badge className={STATUT_DOCUMENT_STYLES[doc.statut]}>{STATUT_DOCUMENT[doc.statut]}</Badge>{' '}
            <span className="ml-1 text-slate-500">Division {doc.division}</span>
          </>
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-4 w-4" />
              Retour
            </Button>
            <Button variant="secondary" onClick={() => navigate(`/documents/${doc.idDocument}/modifier`)}>
              <Pencil className="h-4 w-4" />
              Modifier
            </Button>
            {!archived && (
              <>
                <Button variant="success" disabled={busy} onClick={() => setStatut('TRAITER')}>
                  Marquer traité
                </Button>
                <Button variant="danger" disabled={busy} onClick={() => setStatut('REFUSER')}>
                  Refuser
                </Button>
              </>
            )}
            <Button variant="ghost" onClick={() => setToDelete(true)} aria-label="Supprimer">
              <Trash2 className="h-4 w-4 text-rose-500" />
            </Button>
          </>
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Informations" className="lg:col-span-1">
          <dl>
            <DetailRow label="Référence" value={doc.reference} />
            <DetailRow label="Version" value={doc.version} />
            <DetailRow label="Type de fichier" value={TYPE_FICHIER[doc.typeFichier]} />
            <DetailRow label="Division" value={doc.division} />
            <DetailRow label="Créé le" value={formatDateTime(doc.dateCreation)} />
            <DetailRow label="Modifié le" value={formatDateTime(doc.dateModification)} />
          </dl>

          {doc.statut === 'EN_COURS' && (
            <p className="mt-4 text-xs text-slate-500">
              Marquez le document comme traité une fois le traitement terminé.
            </p>
          )}
        </Card>

        <div className="grid gap-6 lg:col-span-2">
          <Card
            title={eb ? 'État de besoin' : 'Demande de mot de passe de domaine'}
            action={
            eb &&
            eb.typesEtatBesoin.length > 0 && (
              <span className="flex flex-wrap gap-1.5">
                {eb.typesEtatBesoin.map((t) => (
                  <Badge key={t.typeEtat} className="bg-blue-50 text-blue-700 ring-blue-600/20">
                    {TYPE_ETAT[t.typeEtat]}
                  </Badge>
                ))}
              </span>
            )
          }
          >
            {eb ? (
              <div className="space-y-4">
                <div className="flex gap-8 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Date d'envoi</p>
                    <p className="font-medium text-slate-900">{formatDate(eb.date)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Date de réception</p>
                    <p className="font-medium text-slate-900">{formatDate(eb.dateReception ?? eb.date)}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Demandeur</p>
                    {eb.employe ? (
                      <p className="font-medium text-slate-900">
                        {eb.employe.nom} {eb.employe.prenom}
                        {eb.employe.poste && (
                          <span className="ml-1 font-normal text-slate-500">— {eb.employe.poste}</span>
                        )}
                      </p>
                    ) : (
                      <p className="text-slate-500">Non renseigné</p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm font-semibold text-slate-900">Besoins détaillés par motif</p>
                  {!eb.motif ? (
                    <p className="text-sm text-slate-500">Aucun motif enregistré.</p>
                  ) : (
                    <div className="rounded-md border border-slate-200">
                      <div className="flex items-center justify-between rounded-t-md bg-slate-50 px-3 py-2">
                        <p className="text-sm font-semibold text-slate-800">{eb.motif.nom}</p>
                        <Badge tone="violet">{eb.items.length} article(s)</Badge>
                      </div>
                      {eb.items.length === 0 ? (
                        <p className="px-3 py-3 text-sm text-slate-500">Aucun article enregistré.</p>
                      ) : (
                        <table className="w-full text-sm">
                          <tbody>
                            {eb.items.map((it) => (
                              <tr key={it.idItem} className="border-t border-slate-100">
                                <td className="px-3 py-2">
                                  <p className="font-medium text-slate-800">{it.designation}</p>
                                  {it.observation && <p className="text-xs text-slate-500">{it.observation}</p>}
                                </td>
                                <td className="w-20 px-3 py-2 text-right">
                                  <Badge tone="blue">×{it.quantite}</Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ) : dd ? (
              <>
                <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  <DetailRow label="Employé" value={`${dd.employe?.nom ?? dd.nomDemandeur} ${dd.employe?.prenom ?? dd.prenomDemandeur}`} />
                  <DetailRow label="Division" value={dd.division} />
                  <DetailRow label="Service" value={dd.service} />
                  <DetailRow label="Département" value={dd.departement} />
                  <DetailRow label="Poste de garde" value={dd.posteGarde} />
                  <DetailRow label="Domaine" value={dd.domaine} />
                  <DetailRow label="Raison" value={RAISON_CHANGEMENT[dd.raisonChangement]} />
                  {dd.raisonChangement === 'AUTRE' && <DetailRow label="Autre raison" value={dd.raisonAutre} />}
                  <DetailRow label="Date" value={formatDate(dd.dateDemande)} />
                  <DetailRow label="Signature demandeur" value={dd.signatureDemandeur ? 'Oui' : 'Non'} />
                  <DetailRow label="Visa secteur" value={dd.visaSecteur ? 'Oui' : 'Non'} />
                </dl>
                <div className="mt-3">
                  <MissingSignatures
                    selected={[dd.visaSecteur ? 'VISASECTEUR' : '', dd.signatureDemandeur ? 'SIGNATUREDEMANDEUR' : ''].filter(Boolean)}
                    options={[
                    { value: 'VISASECTEUR', label: 'Visa du secteur' },
                    { value: 'SIGNATUREDEMANDEUR', label: 'Signature du demandeur' },
                  ]}
                  title="Cette demande est incomplète : ces signatures manquent"
                />
              </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">Détail du document non disponible.</p>
            )}
          </Card>

          {eb && (
            <Card
              title="Fiches liées"
              subtitle="Les autres fiches rattachées à cet état de besoin"
            >
              {eb.intervention ? (
                <ul className="divide-y divide-slate-100">
                  <li className="py-3">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800">Fiche d'intervention</p>
                        <p className="text-xs text-slate-500">
                          Intervenant : {eb.intervention.nomIntervenant} · Créée le {formatDateTime(eb.intervention.dateCreation)}
                        </p>
                      </div>
                      <Link to={`/interventions/${eb.intervention.idIntervention}`} className="shrink-0">
                        <Button variant="secondary" size="sm">
                          Voir
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </li>
                  {eb.intervention.formatage && (
                    <li className="py-3">
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800">Fiche de formatage</p>
                          <p className="text-xs text-slate-500">
                            Créée le {formatDate(eb.intervention.formatage.dateCreation)}
                          </p>
                        </div>
                        <Link to={`/interventions/${eb.intervention.idIntervention}`} className="shrink-0">
                          <Button variant="secondary" size="sm">
                            Voir
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </li>
                  )}
                </ul>
              ) : doc.typeDocument === 'ARRIVEE' ? (
                <div className="rounded-md bg-blue-50 p-3 text-sm text-blue-800">
                  <p className="mb-2 font-medium">Ce document attend une intervention.</p>
                  <Link to={`/interventions/nouveau?idEtat=${eb.idEtat}`}>
                    <Button size="sm">
                      <Wrench className="h-4 w-4" />
                      Créer l'intervention
                    </Button>
                  </Link>
                </div>
              ) : (
                <EmptyState title="Aucune fiche liée" message="Aucune intervention n'est rattachée à cet état de besoin." />
              )}
            </Card>
          )}

          <Card
            title="Fichiers liés"
            subtitle={doc.fichiers.length ? `${doc.fichiers.length} fichier(s)` : 'Aucun fichier'}
          >
            <form onSubmit={handleUpload} className="mb-4 flex flex-wrap items-end gap-3">
              <div className="flex-1">
                <label className="mb-1 block text-sm font-medium text-slate-700">Ajouter un fichier</label>
                <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="p-2" />
              </div>
              <Button type="submit" disabled={!file} loading={saving}>
                <Upload className="h-4 w-4" />
                Envoyer
              </Button>
            </form>

            {doc.fichiers.length === 0 ? (
              <EmptyState title="Aucun fichier" message="Importez le fichier scanné ou téléversé correspondant." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {doc.fichiers.map((f) => (
                  <li key={f.idFichier} className="flex items-center justify-between gap-4 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="rounded-md bg-slate-100 p-2 text-slate-500">
                        <FileText className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{f.nomFichier}</p>
                        <p className="text-xs text-slate-500">
                          {f.typeMime} · {formatBytes(f.taille)} · {formatDate(f.dateAjout)}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <a href={f.cheminFichier} target="_blank" rel="noreferrer">
                        <Button variant="secondary" size="sm">
                          <Download className="h-4 w-4" />
                          Ouvrir
                        </Button>
                      </a>
                      <Button variant="ghost" size="sm" onClick={() => setToDeleteFile(f)} aria-label="Supprimer le fichier">
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={toDelete}
        onClose={() => setToDelete(false)}
        onConfirm={handleDelete}
        loading={busy}
        title="Supprimer le document"
        message={`Voulez-vous vraiment supprimer « ${doc.reference} » et tous les fichiers associés ? Cette action est irréversible.`}
      />
      <ConfirmDialog
        open={!!toDeleteFile}
        onClose={() => setToDeleteFile(null)}
        onConfirm={handleDeleteFile}
        loading={saving}
        title="Supprimer le fichier"
        message={`Supprimer le fichier « ${toDeleteFile?.nomFichier} » ?`}
      />
    </div>
  )
}