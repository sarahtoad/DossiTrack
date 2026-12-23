import { useEffect, useState } from 'react'
import { ArrowRight, Link2, ListPlus, Plus, Settings2, Trash2 } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, Loading } from '../../components/ui/states'
import { Field } from '../../components/ui/Field'
import { Checkbox, Input, Select, Textarea } from '../../components/ui/inputs'
import { champService, documentTypeService, relationTypeService } from '../../services'
import type { ChampDocument, ChampType, DocumentType, RelationType } from '../../types'

type Tab = 'types' | 'champs' | 'relations'

const CHAMP_TYPE_LABELS: Record<ChampType, string> = {
  TEXTE: 'Texte court',
  TEXTE_LONG: 'Texte long',
  NOMBRE: 'Nombre',
  DATE: 'Date',
  BOOLEEN: 'Oui / Non',
  LISTE: 'Liste de valeurs',
}

function optionsToText(options?: string | null): string {
  if (!options) return ''
  try {
    const parsed = JSON.parse(options)
    return Array.isArray(parsed) ? parsed.join(', ') : ''
  } catch {
    return ''
  }
}

function textToOptions(text: string): string | undefined {
  const values = text
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
  return values.length ? JSON.stringify(values) : undefined
}

function errorMessage(e: unknown, fallback: string): string {
  return e instanceof Error ? e.message : fallback
}

export default function ConfigurationPage() {
  const [tab, setTab] = useState<Tab>('types')
  const [types, setTypes] = useState<DocumentType[]>([])
  const [relations, setRelations] = useState<RelationType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [reload, setReload] = useState(0)

  const [typeNom, setTypeNom] = useState('')
  const [typeCode, setTypeCode] = useState('')
  const [typeDescription, setTypeDescription] = useState('')
  const [typeCouleur, setTypeCouleur] = useState('#2563eb')
  const [savingType, setSavingType] = useState(false)

  const [selectedTypeId, setSelectedTypeId] = useState<number | null>(null)
  const [champNom, setChampNom] = useState('')
  const [champType, setChampType] = useState<ChampType>('TEXTE')
  const [champOptions, setChampOptions] = useState('')
  const [champObligatoire, setChampObligatoire] = useState(false)
  const [champOrdre, setChampOrdre] = useState(0)
  const [savingChamp, setSavingChamp] = useState(false)
  const [editingChamp, setEditingChamp] = useState<ChampDocument | null>(null)

  const [relSource, setRelSource] = useState('')
  const [relCible, setRelCible] = useState('')
  const [relLibelle, setRelLibelle] = useState('')
  const [relSens, setRelSens] = useState<'UNIDIRECTIONNEL' | 'BIDIRECTIONNEL'>('UNIDIRECTIONNEL')
  const [relCardinalite, setRelCardinalite] = useState<'UN' | 'PLUSIEURS'>('PLUSIEURS')
  const [savingRelation, setSavingRelation] = useState(false)

  const [toDeleteType, setToDeleteType] = useState<DocumentType | null>(null)
  const [toDeleteChamp, setToDeleteChamp] = useState<ChampDocument | null>(null)
  const [toDeleteRelation, setToDeleteRelation] = useState<RelationType | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    Promise.all([documentTypeService.list(), relationTypeService.list()])
      .then(([t, r]) => {
        if (!alive) return
        setTypes(t)
        setRelations(r)
        setSelectedTypeId((current) => current ?? t[0]?.idDocumentType ?? null)
      })
      .catch((e) => {
        if (alive) setError(errorMessage(e, 'Erreur de chargement'))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [reload])

  const refresh = () => {
    setError('')
    setReload((r) => r + 1)
  }

  const createType = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSavingType(true)
    try {
      const created = await documentTypeService.create({
        nom: typeNom.trim(),
        code: typeCode.trim() || undefined,
        description: typeDescription.trim() || undefined,
        couleur: typeCouleur || undefined,
      })
      setTypeNom('')
      setTypeCode('')
      setTypeDescription('')
      setSelectedTypeId(created.idDocumentType)
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Erreur de création'))
    } finally {
      setSavingType(false)
    }
  }

  const toggleType = async (type: DocumentType) => {
    setFormError('')
    try {
      await documentTypeService.update(type.idDocumentType, { actif: !type.actif })
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Erreur'))
    }
  }

  const createChamp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTypeId) return
    setFormError('')
    setSavingChamp(true)
    try {
      await champService.create(selectedTypeId, {
        nom: champNom.trim(),
        type: champType,
        options: champType === 'LISTE' ? textToOptions(champOptions) : undefined,
        obligatoire: champObligatoire,
        ordre: champOrdre,
      })
      setChampNom('')
      setChampOptions('')
      setChampObligatoire(false)
      setChampOrdre(0)
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Erreur de création'))
    } finally {
      setSavingChamp(false)
    }
  }

  const saveChampEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingChamp) return
    setFormError('')
    setSavingChamp(true)
    try {
      await champService.update(editingChamp.idChamp, {
        nom: champNom.trim(),
        type: champType,
        options: champType === 'LISTE' ? textToOptions(champOptions) : null,
        obligatoire: champObligatoire,
        ordre: champOrdre,
      })
      setEditingChamp(null)
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Erreur de modification'))
    } finally {
      setSavingChamp(false)
    }
  }

  const openChampEdit = (champ: ChampDocument) => {
    setEditingChamp(champ)
    setChampNom(champ.nom)
    setChampType(champ.type)
    setChampOptions(optionsToText(champ.options))
    setChampObligatoire(champ.obligatoire)
    setChampOrdre(champ.ordre)
    setFormError('')
  }

  const createRelation = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setSavingRelation(true)
    try {
      await relationTypeService.create({
        idTypeSource: Number(relSource),
        idTypeCible: Number(relCible),
        libelle: relLibelle.trim(),
        sens: relSens,
        cardinalite: relCardinalite,
      })
      setRelLibelle('')
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Erreur de création'))
    } finally {
      setSavingRelation(false)
    }
  }

  const toggleRelation = async (relation: RelationType) => {
    setFormError('')
    try {
      await relationTypeService.update(relation.idRelationType, { actif: !relation.actif })
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Erreur'))
    }
  }

  const confirmDelete = async () => {
    setBusy(true)
    setFormError('')
    try {
      if (toDeleteType) await documentTypeService.remove(toDeleteType.idDocumentType)
      else if (toDeleteChamp) await champService.remove(toDeleteChamp.idChamp)
      else if (toDeleteRelation) await relationTypeService.remove(toDeleteRelation.idRelationType)
      setToDeleteType(null)
      setToDeleteChamp(null)
      setToDeleteRelation(null)
      refresh()
    } catch (err) {
      setFormError(errorMessage(err, 'Suppression impossible : cet élément est utilisé.'))
    } finally {
      setBusy(false)
    }
  }

  const selectedType = types.find((t) => t.idDocumentType === selectedTypeId) ?? null
  const tabs: Array<{ id: Tab; label: string; icon: typeof Settings2 }> = [
    { id: 'types', label: 'Types de documents', icon: Settings2 },
    { id: 'champs', label: 'Champs personnalisés', icon: ListPlus },
    { id: 'relations', label: 'Relations entre types', icon: Link2 },
  ]

  return (
    <div>
      <PageHeader
        title="Configuration des documents"
        subtitle="Définissez vos propres types, champs et relations entre documents"
      />

      <div className="mb-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <Button
            key={t.id}
            variant={tab === t.id ? 'primary' : 'secondary'}
            onClick={() => {
              setTab(t.id)
              setFormError('')
            }}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </Button>
        ))}
      </div>

      {formError && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {formError}
        </div>
      )}
      {error && <ErrorState message={error} onRetry={refresh} />}
      {loading ? <Loading /> : null}

      {!loading && !error && tab === 'types' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Nouveau type" subtitle="Un modèle de document adapté à vos besoins">
            <form onSubmit={createType} className="space-y-4">
              <Field label="Nom du type" required>
                <Input
                  placeholder="Ex : Contrat, Bon de commande"
                  value={typeNom}
                  onChange={(e) => setTypeNom(e.target.value)}
                  required
                />
              </Field>
              <Field label="Code" subtitle="Généré automatiquement si vide">
                <Input placeholder="Ex : CONTRAT" value={typeCode} onChange={(e) => setTypeCode(e.target.value)} />
              </Field>
              <Field label="Description">
                <Textarea rows={2} value={typeDescription} onChange={(e) => setTypeDescription(e.target.value)} />
              </Field>
              <Field label="Couleur">
                <Input type="color" value={typeCouleur} onChange={(e) => setTypeCouleur(e.target.value)} className="h-10 w-20 p-1" />
              </Field>
              <Button type="submit" loading={savingType} className="w-full">
                <Plus className="h-4 w-4" />
                Créer le type
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-2">
            {types.length === 0 ? (
              <Card>
                <EmptyState title="Aucun type" message="Créez votre premier type de document pour commencer." />
              </Card>
            ) : (
              <Card title={`${types.length} type(s) de document`}>
                <ul className="divide-y divide-slate-100">
                  {types.map((t) => (
                    <li key={t.idDocumentType} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-3 w-3 rounded-full"
                            style={{ backgroundColor: t.couleur || '#2563eb' }}
                          />
                          <p className="font-medium text-slate-900">{t.nom}</p>
                          <Badge tone="slate">{t.code}</Badge>
                          {!t.actif && <Badge tone="rose">Inactif</Badge>}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {t.champs.length} champ(s) · {t._count?.documents ?? 0} document(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            setSelectedTypeId(t.idDocumentType)
                            setTab('champs')
                          }}
                        >
                          Champs
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => toggleType(t)}>
                          {t.actif ? 'Désactiver' : 'Activer'}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setToDeleteType(t)} aria-label="Supprimer">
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
      )}

      {!loading && !error && tab === 'champs' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Ajouter un champ" subtitle="Les champs apparaîtront dans le formulaire du type">
            {types.length === 0 ? (
              <EmptyState title="Aucun type" message="Créez d'abord un type de document." />
            ) : (
              <form onSubmit={createChamp} className="space-y-4">
                <Field label="Type de document" required>
                  <Select
                    value={selectedTypeId ?? ''}
                    onChange={(e) => setSelectedTypeId(Number(e.target.value))}
                    required
                  >
                    {types.map((t) => (
                      <option key={t.idDocumentType} value={t.idDocumentType}>
                        {t.nom}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Nom du champ" required>
                  <Input placeholder="Ex : Numéro de contrat" value={champNom} onChange={(e) => setChampNom(e.target.value)} required />
                </Field>
                <Field label="Type de valeur" required>
                  <Select value={champType} onChange={(e) => setChampType(e.target.value as ChampType)}>
                    {(Object.keys(CHAMP_TYPE_LABELS) as ChampType[]).map((k) => (
                      <option key={k} value={k}>
                        {CHAMP_TYPE_LABELS[k]}
                      </option>
                    ))}
                  </Select>
                </Field>
                {champType === 'LISTE' && (
                  <Field label="Valeurs possibles" required subtitle="Séparées par une virgule">
                    <Input
                      placeholder="Ex : Brouillon, Validé, Archivé"
                      value={champOptions}
                      onChange={(e) => setChampOptions(e.target.value)}
                      required
                    />
                  </Field>
                )}
                <Field label="Ordre d'affichage">
                  <Input type="number" value={champOrdre} onChange={(e) => setChampOrdre(Number(e.target.value))} />
                </Field>
                <Checkbox label="Champ obligatoire" checked={champObligatoire} onChange={setChampObligatoire} />
                <Button type="submit" loading={savingChamp} disabled={!selectedTypeId} className="w-full">
                  <Plus className="h-4 w-4" />
                  Ajouter le champ
                </Button>
              </form>
            )}
          </Card>

          <div className="lg:col-span-2">
            <Card
              title={selectedType ? `Champs de « ${selectedType.nom} »` : 'Champs personnalisés'}
              subtitle={selectedType?.description || undefined}
            >
              {!selectedType ? (
                <EmptyState title="Aucun type sélectionné" />
              ) : selectedType.champs.length === 0 ? (
                <EmptyState title="Aucun champ" message="Ajoutez des champs pour personnaliser ce type de document." />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {selectedType.champs.map((c) => (
                    <li key={c.idChamp} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-medium text-slate-900">
                          {c.nom} {c.obligatoire && <span className="text-rose-500">*</span>}
                        </p>
                        <p className="text-xs text-slate-500">
                          {CHAMP_TYPE_LABELS[c.type]} · clé <code>{c.cle}</code> · ordre {c.ordre}
                          {c.type === 'LISTE' && optionsToText(c.options) && ` · ${optionsToText(c.options)}`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openChampEdit(c)}>
                          Modifier
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setToDeleteChamp(c)} aria-label="Supprimer">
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
      )}

      {!loading && !error && tab === 'relations' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="Nouvelle relation" subtitle="Définissez comment deux types de documents se lient">
            {types.length < 2 ? (
              <EmptyState title="Deux types minimum" message="Créez au moins deux types de documents." />
            ) : (
              <form onSubmit={createRelation} className="space-y-4">
                <Field label="Type source" required>
                  <Select value={relSource} onChange={(e) => setRelSource(e.target.value)} required>
                    <option value="">Choisir…</option>
                    {types.map((t) => (
                      <option key={t.idDocumentType} value={t.idDocumentType}>
                        {t.nom}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Type cible" required>
                  <Select value={relCible} onChange={(e) => setRelCible(e.target.value)} required>
                    <option value="">Choisir…</option>
                    {types.map((t) => (
                      <option key={t.idDocumentType} value={t.idDocumentType}>
                        {t.nom}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Libellé de la relation" required>
                  <Input
                    placeholder="Ex : justifie, corrige, remplace"
                    value={relLibelle}
                    onChange={(e) => setRelLibelle(e.target.value)}
                    required
                  />
                </Field>
                <Field label="Sens">
                  <Select
                    value={relSens}
                    onChange={(e) => setRelSens(e.target.value as 'UNIDIRECTIONNEL' | 'BIDIRECTIONNEL')}
                  >
                    <option value="UNIDIRECTIONNEL">Unidirectionnel</option>
                    <option value="BIDIRECTIONNEL">Bidirectionnel</option>
                  </Select>
                </Field>
                <Field label="Cardinalité">
                  <Select
                    value={relCardinalite}
                    onChange={(e) => setRelCardinalite(e.target.value as 'UN' | 'PLUSIEURS')}
                  >
                    <option value="PLUSIEURS">Plusieurs liens possibles</option>
                    <option value="UN">Un seul lien par document source</option>
                  </Select>
                </Field>
                <Button type="submit" loading={savingRelation} className="w-full">
                  <Plus className="h-4 w-4" />
                  Créer la relation
                </Button>
              </form>
            )}
          </Card>

          <div className="lg:col-span-2">
            {relations.length === 0 ? (
              <Card>
                <EmptyState title="Aucune relation" message="Créez une relation pour relier vos documents entre eux." />
              </Card>
            ) : (
              <Card title={`${relations.length} relation(s) configurée(s)`}>
                <ul className="divide-y divide-slate-100">
                  {relations.map((r) => (
                    <li key={r.idRelationType} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="flex flex-wrap items-center gap-2 font-medium text-slate-900">
                          {r.source?.nom ?? '?'} <ArrowRight className="h-3.5 w-3.5 text-slate-400" />{' '}
                          {r.cible?.nom ?? '?'}
                          <Badge tone="blue">{r.libelle}</Badge>
                          {!r.actif && <Badge tone="rose">Inactive</Badge>}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {r.sens === 'BIDIRECTIONNEL' ? 'Bidirectionnel' : 'Unidirectionnel'} ·{' '}
                          {r.cardinalite === 'UN' ? '1 lien max' : 'Liens multiples'} · {r._count?.liens ?? 0} lien(s)
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={() => toggleRelation(r)}>
                          {r.actif ? 'Désactiver' : 'Activer'}
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setToDeleteRelation(r)} aria-label="Supprimer">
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
      )}

      <Modal
        open={!!editingChamp}
        onClose={() => setEditingChamp(null)}
        title="Modifier le champ"
        subtitle={editingChamp ? `Type : ${editingChamp.documentType?.nom ?? ''}` : undefined}
      >
        <form onSubmit={saveChampEdit} className="space-y-4">
          <Field label="Nom du champ" required>
            <Input value={champNom} onChange={(e) => setChampNom(e.target.value)} required />
          </Field>
          <Field label="Type de valeur" required>
            <Select value={champType} onChange={(e) => setChampType(e.target.value as ChampType)}>
              {(Object.keys(CHAMP_TYPE_LABELS) as ChampType[]).map((k) => (
                <option key={k} value={k}>
                  {CHAMP_TYPE_LABELS[k]}
                </option>
              ))}
            </Select>
          </Field>
          {champType === 'LISTE' && (
            <Field label="Valeurs possibles" subtitle="Séparées par une virgule">
              <Input value={champOptions} onChange={(e) => setChampOptions(e.target.value)} />
            </Field>
          )}
          <Field label="Ordre d'affichage">
            <Input type="number" value={champOrdre} onChange={(e) => setChampOrdre(Number(e.target.value))} />
          </Field>
          <Checkbox label="Champ obligatoire" checked={champObligatoire} onChange={setChampObligatoire} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingChamp(null)}>
              Annuler
            </Button>
            <Button type="submit" loading={savingChamp}>
              Enregistrer
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!toDeleteType}
        onClose={() => setToDeleteType(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Supprimer le type"
        message={`Supprimer le type « ${toDeleteType?.nom} » et ses champs ? Les documents existants seront conservés sans type.`}
      />
      <ConfirmDialog
        open={!!toDeleteChamp}
        onClose={() => setToDeleteChamp(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Supprimer le champ"
        message={`Supprimer le champ « ${toDeleteChamp?.nom} » et les valeurs saisies ?`}
      />
      <ConfirmDialog
        open={!!toDeleteRelation}
        onClose={() => setToDeleteRelation(null)}
        onConfirm={confirmDelete}
        loading={busy}
        title="Supprimer la relation"
        message={`Supprimer la relation « ${toDeleteRelation?.libelle} » et les liens associés ?`}
      />
    </div>
  )
}
