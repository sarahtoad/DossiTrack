import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { Field } from '../../components/ui/Field'
import { Input, Select } from '../../components/ui/inputs'
import { ChampControl } from '../../components/documents/ChampControl'
import { documentService, documentTypeService, relationTypeService } from '../../services'
import type { Division, DocumentBrief, DocumentType, RelationType, StatutDocument, TypeDocument, Version } from '../../types'
import { DIVISIONS, STATUT_DOCUMENT, TYPE_DOCUMENT, VERSIONS } from '../../utils/constants'

export default function CreateDocumentLibrePage() {
  const navigate = useNavigate()
  const [types, setTypes] = useState<DocumentType[]>([])
  const [relations, setRelations] = useState<RelationType[]>([])
  const [documents, setDocuments] = useState<DocumentBrief[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const [idDocumentType, setIdDocumentType] = useState('')
  const [reference, setReference] = useState('')
  const [version, setVersion] = useState<Version>('V1')
  const [typeDocument, setTypeDocument] = useState<TypeDocument>('ARRIVEE')
  const [division, setDivision] = useState<Division>('DIV1')
  const [statut, setStatut] = useState<StatutDocument>('EN_COURS')
  const [valeurs, setValeurs] = useState<Record<string, string>>({})
  const [liens, setLiens] = useState<Record<number, string>>({})

  useEffect(() => {
    let alive = true
    Promise.all([
      documentTypeService.list(true),
      relationTypeService.list(true),
      documentService.list({ limit: 100 }),
    ])
      .then(([t, r, d]) => {
        if (!alive) return
        setTypes(t)
        setRelations(r)
        setDocuments(d.data)
        if (t.length) setIdDocumentType(String(t[0].idDocumentType))
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : 'Erreur de chargement')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [])

  const selectedType = types.find((t) => String(t.idDocumentType) === idDocumentType) ?? null

  const relationsDisponibles = relations.filter((r) => {
    if (!selectedType) return false
    const id = selectedType.idDocumentType
    return r.idTypeSource === id || (r.sens === 'BIDIRECTIONNEL' && r.idTypeCible === id)
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    if (!selectedType) {
      setFormError('Choisissez un type de document.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        reference: reference.trim(),
        version,
        typeDocument,
        division,
        statut,
        idDocumentType: selectedType.idDocumentType,
        valeurs,
        liens: relationsDisponibles
          .map((r) => {
            const cible = liens[r.idRelationType]
            if (!cible) return null
            return {
              idRelationType: r.idRelationType,
              idDocumentCible: Number(cible),
              inverse: r.idTypeSource !== selectedType.idDocumentType,
            }
          })
          .filter(Boolean),
      }
      const created = await documentService.createLibre(payload)
      navigate(`/documents/${created.idDocument}`)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erreur de création')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />

  return (
    <div>
      <PageHeader
        title="Nouveau document personnalisé"
        subtitle="Créez un document selon un type configuré dans DossiTrack"
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>
        }
      />

      {types.length === 0 ? (
        <Card>
          <EmptyState
            title="Aucun type de document"
            message="Configurez d'abord vos types de documents dans le menu « Configuration »."
          />
          <div className="mt-4">
            <Button onClick={() => navigate('/configuration')}>Ouvrir la configuration</Button>
          </div>
        </Card>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          {formError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <Card title="Informations générales">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Type de document" required>
                <Select
                  value={idDocumentType}
                  onChange={(e) => {
                    setIdDocumentType(e.target.value)
                    setValeurs({})
                    setLiens({})
                  }}
                  required
                >
                  {types.map((t) => (
                    <option key={t.idDocumentType} value={t.idDocumentType}>
                      {t.nom}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Référence" required>
                <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Ex : REF-2026-001" required />
              </Field>
              <Field label="Version" required>
                <Select value={version} onChange={(e) => setVersion(e.target.value as Version)}>
                  {VERSIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Sens" required>
                <Select value={typeDocument} onChange={(e) => setTypeDocument(e.target.value as TypeDocument)}>
                  {(Object.keys(TYPE_DOCUMENT) as TypeDocument[]).map((k) => (
                    <option key={k} value={k}>
                      {TYPE_DOCUMENT[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Division" required>
                <Select value={division} onChange={(e) => setDivision(e.target.value as Division)}>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Statut" required>
                <Select value={statut} onChange={(e) => setStatut(e.target.value as StatutDocument)}>
                  {(Object.keys(STATUT_DOCUMENT) as StatutDocument[]).map((k) => (
                    <option key={k} value={k}>
                      {STATUT_DOCUMENT[k]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {selectedType?.description && <p className="mt-4 text-sm text-slate-500">{selectedType.description}</p>}
          </Card>

          <Card
            title="Champs personnalisés"
            subtitle={selectedType ? `${selectedType.champs.length} champ(s) pour « ${selectedType.nom} »` : undefined}
          >
            {!selectedType?.champs.length ? (
              <EmptyState
                title="Aucun champ configuré"
                message="Ajoutez des champs à ce type dans la page Configuration pour personnaliser le formulaire."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {selectedType.champs
                  .slice()
                  .sort((a, b) => a.ordre - b.ordre)
                  .map((champ) => (
                    <Field key={champ.idChamp} label={champ.nom} required={champ.obligatoire}>
                      <ChampControl
                        champ={champ}
                        value={valeurs[champ.cle] ?? ''}
                        onChange={(v) => setValeurs((prev) => ({ ...prev, [champ.cle]: v }))}
                      />
                    </Field>
                  ))}
              </div>
            )}
          </Card>

          {relationsDisponibles.length > 0 && (
            <Card title="Liens avec d'autres documents" subtitle="Facultatif — vous pourrez aussi les ajouter après création">
              <div className="space-y-4">
                {relationsDisponibles.map((r) => {
                  const inverse = r.idTypeSource !== selectedType?.idDocumentType
                  const cibleId = inverse ? r.idTypeSource : r.idTypeCible
                  const candidats = documents.filter((d) => d.documentType?.idDocumentType === cibleId)
                  return (
                    <Field key={r.idRelationType} label={`Relation « ${r.libelle} »`}>
                      <Select
                        value={liens[r.idRelationType] ?? ''}
                        onChange={(e) => setLiens((prev) => ({ ...prev, [r.idRelationType]: e.target.value }))}
                      >
                        <option value="">Aucun lien</option>
                        {candidats.map((d) => (
                          <option key={d.idDocument} value={d.idDocument}>
                            {d.reference} {d.documentType ? `(${d.documentType.nom})` : ''}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )
                })}
              </div>
            </Card>
          )}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Annuler
            </Button>
            <Button type="submit" loading={saving}>
              <Plus className="h-4 w-4" />
              Créer le document
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
