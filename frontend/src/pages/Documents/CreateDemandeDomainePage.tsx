import { useState } from 'react'
import { useForm } from 'react-hook-form'
import type { UseFormRegister } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field } from '../../components/ui/Field'
import { Input, Select, Textarea } from '../../components/ui/inputs'
import { MissingSignatures } from '../../components/ui/MissingSignatures'
import { EmployeSelect } from '../../components/selectors/EmployeSelect'
import { employeVide, employeVersPayload } from '../../components/selectors/employeDraft'
import type { ModeEmploye } from '../../components/selectors/employeDraft'
import { documentService } from '../../services'
import type { RaisonChangement } from '../../types'
import { DIVISIONS, RAISON_CHANGEMENT, VERSIONS } from '../../utils/constants'
import { todayInputValue } from '../../utils/format'

const schema = z.object({
  reference: z.string().min(1, 'La référence est requise'),
  version: z.enum(VERSIONS),
  typeDocument: z.enum(['ARRIVEE', 'DEPART']),
  division: z.enum(DIVISIONS),
  demandeDomaine: z.object({
    raisonChangement: z.enum(['EXPIRATION', 'SECURITE', 'OMISSION', 'AUTRE']),
    raisonAutre: z.string().optional(),
    visaSecteur: z.boolean(),
    signatureDemandeur: z.boolean(),
    dateDemande: z.string().min(1, 'La date est requise'),
  }),
})
type Form = z.infer<typeof schema>

export default function CreateDemandeDomainePage() {
  const navigate = useNavigate()
  const [modeEmploye, setModeEmploye] = useState<ModeEmploye>('EXISTANT')
  const [employe, setEmploye] = useState(employeVide())
  const [employeError, setEmployeError] = useState('')
  const [domaine, setDomaine] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: {
      reference: '',
      version: 'V1',
      typeDocument: 'ARRIVEE',
      division: 'DIV1',
      demandeDomaine: {
        raisonChangement: 'EXPIRATION',
        raisonAutre: '',
        visaSecteur: false,
        signatureDemandeur: false,
        dateDemande: todayInputValue(),
      },
    },
  })

  const isDepart = watch('typeDocument') === 'DEPART'

  const raison = watch('demandeDomaine.raisonChangement')
  const onSubmit = handleSubmit(async (values) => {
    setError('')
    setEmployeError('')
    if (modeEmploye === 'EXISTANT' && !employe.idEmploye) {
      setEmployeError('Sélectionnez un employé ou choisissez « Nouvel employé ».')
      return
    }
    if (modeEmploye === 'NOUVEAU' && (!employe.nom.trim() || !employe.prenom.trim())) {
      setEmployeError('Le nom et le prénom du demandeur sont obligatoires.')
      return
    }
    setSaving(true)
    const dd = values.demandeDomaine
    const nouveauEmploye = modeEmploye === 'NOUVEAU'
    try {
      const doc = await documentService.createDemandeDomaine({
        reference: values.reference,
        version: values.version,
        typeDocument: values.typeDocument,
        division: values.division,
        demandeDomaine: {
          idEmploye: !nouveauEmploye ? employe.idEmploye : undefined,
          employe: nouveauEmploye
            ? {
                nom: employe.nom.trim(),
                prenom: employe.prenom.trim(),
                ...employeVersPayload(employe),
              }
            : undefined,
          // Les valeurs du document proviennent de la fiche employé.
          nomDemandeur: employe.nom,
          prenomDemandeur: employe.prenom,
          division: values.division,
          service: employe.service || null,
          posteGarde: employe.poste || null,
          domaine: domaine || null,
          raisonChangement: dd.raisonChangement,
          raisonAutre: dd.raisonAutre || null,
          visaSecteur: dd.visaSecteur,
          signatureDemandeur: dd.signatureDemandeur,
          dateDemande: dd.dateDemande,
        },
      })
      navigate(`/documents/${doc.idDocument}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur lors de l'enregistrement")
    } finally {
      setSaving(false)
    }
  })

  return (
    <div>
      <PageHeader
        title="Nouvelle demande de mot de passe de domaine"
        subtitle="Document d'arrivée — demande de changement du mot de passe de domaine"
        actions={
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            Annuler
          </Button>
        }
      />

      {error && (
        <div className="mb-4 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <Card className="max-w-4xl">
        <form onSubmit={onSubmit} className="space-y-5">
          <Field label="Type de document" required error={errors.typeDocument?.message}>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-800">
                Arrivée
              </span>
              <span className="text-xs text-slate-500">Demande de changement du mot de passe de domaine</span>
            </div>
            <input type="hidden" {...register('typeDocument')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Référence" required error={errors.reference?.message}>
              <Input placeholder="Ex : DD-2026-001" {...register('reference')} />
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

          <div className="border-t border-slate-200 pt-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-900">Demande de mot de passe de domaine</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Raison du changement" required error={errors.demandeDomaine?.raisonChangement?.message}>
                <Select {...register('demandeDomaine.raisonChangement')}>
                  {(Object.keys(RAISON_CHANGEMENT) as RaisonChangement[]).map((r) => (
                    <option key={r} value={r}>
                      {RAISON_CHANGEMENT[r]}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="sm:col-span-2 rounded-md border border-slate-200 p-4">
                <p className="mb-3 text-sm font-semibold text-slate-900">Employé demandeur</p>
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

              <Field label="Domaine demandé">
                <Input placeholder="Ex : domain.example.com" value={domaine} onChange={(e) => setDomaine(e.target.value)} />
              </Field>

              {raison === 'AUTRE' && (
                <Field label="Précisez la raison" error={errors.demandeDomaine?.raisonAutre?.message} className="sm:col-span-2">
                  <Textarea rows={2} {...register('demandeDomaine.raisonAutre')} />
                </Field>
              )}

              <Field label="Date de la demande" required error={errors.demandeDomaine?.dateDemande?.message}>
                <Input type="date" {...register('demandeDomaine.dateDemande')} />
              </Field>

              <div className="space-y-3 sm:col-span-2">
                <CheckboxField
                  label="Signature du demandeur apposée"
                  registration={register('demandeDomaine.signatureDemandeur')}
                />
                <CheckboxField label="Visa du secteur obtenu" registration={register('demandeDomaine.visaSecteur')} />
                <MissingSignatures
                  selected={[
                    watch('demandeDomaine.visaSecteur') ? 'VISASECTEUR' : '',
                    watch('demandeDomaine.signatureDemandeur') ? 'SIGNATUREDEMANDEUR' : '',
                  ].filter(Boolean)}
                  options={[
                    { value: 'VISASECTEUR', label: 'Visa du secteur' },
                    { value: 'SIGNATUREDEMANDEUR', label: 'Signature du demandeur' },
                  ]}
                  title="Cette demande sera incomplète : ces signatures manquent"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-200 pt-4">
            <Button type="submit" loading={saving}>
              <Save className="h-4 w-4" />
              Enregistrer
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

function CheckboxField({ label, registration }: { label: string; registration: ReturnType<UseFormRegister<Form>> }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" {...registration} />
      {label}
    </label>
  )
}