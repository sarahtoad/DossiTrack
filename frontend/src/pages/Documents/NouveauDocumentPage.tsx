import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, FileCheck2, FileKey2, FileText, SlidersHorizontal } from 'lucide-react'
import { PageHeader } from '../../components/layout/AppLayout'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import type { TypeDocument } from '../../types'

type StepType = TypeDocument | 'PERSONNALISE' | null
type SubType = 'EB' | 'DD' | null

export default function NouveauDocumentPage() {
  const navigate = useNavigate()
  const [type, setType] = useState<StepType>(null)
  const [sub, setSub] = useState<SubType>(null)

  const go = () => {
    if (type === 'PERSONNALISE') navigate('/documents/nouveau/personnalise')
    else if (type === 'DEPART') navigate('/documents/nouveau/etat-de-besoin?type=DEPART')
    else if (type === 'ARRIVEE' && sub) navigate(sub === 'EB' ? '/documents/nouveau/etat-de-besoin?type=ARRIVEE' : '/documents/nouveau/demande-domaine')
  }

  return (
    <div>
      <PageHeader
        title="Nouveau document"
        subtitle="Choisissez le type de document à créer"
        actions={
          <Button variant="secondary" onClick={() => navigate('/documents')}>
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Button>
        }
      />

      <Card className="max-w-3xl">
        <p className="mb-4 text-sm font-medium text-slate-700">1. Type de document</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              setType('PERSONNALISE')
              setSub(null)
            }}
            className={`flex items-center gap-3 rounded-md border px-4 py-4 text-left transition-colors ${
              type === 'PERSONNALISE' ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className="rounded-full bg-blue-100 p-2 text-blue-700">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">Document personnalisé</span>
              <span className="text-xs text-slate-500">Selon un type configurable</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setType('ARRIVEE')
              setSub(null)
            }}
            className={`flex items-center gap-3 rounded-md border px-4 py-4 text-left transition-colors ${
              type === 'ARRIVEE' ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className="rounded-full bg-emerald-100 p-2 text-emerald-700">
              <ArrowRight className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">Arrivée</span>
              <span className="text-xs text-slate-500">Un bien/équipement arrive au service</span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setType('DEPART')
              setSub(null)
            }}
            className={`flex items-center gap-3 rounded-md border px-4 py-4 text-left transition-colors ${
              type === 'DEPART' ? 'border-violet-500 bg-violet-50' : 'border-slate-300 hover:bg-slate-50'
            }`}
          >
            <span className="rounded-full bg-violet-100 p-2 text-violet-700">
              <ArrowLeft className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-slate-900">Départ</span>
              <span className="text-xs text-slate-500">
                Un départ de la division principale (DIV1, état de besoin)
              </span>
            </span>
          </button>
        </div>

        {type === 'ARRIVEE' && (
          <div className="mt-6">
            <p className="mb-4 text-sm font-medium text-slate-700">2. Type de document arrivée</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSub('EB')}
                className={`flex items-center gap-3 rounded-md border px-4 py-4 text-left transition-colors ${
                  sub === 'EB' ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="rounded-full bg-blue-100 p-2 text-blue-700">
                  <FileCheck2 className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">État de besoin</span>
                  <span className="text-xs text-slate-500">Suivi d'une fiche d'intervention, puis éventuellement d'une fiche de formatage</span>
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSub('DD')}
                className={`flex items-center gap-3 rounded-md border px-4 py-4 text-left transition-colors ${
                  sub === 'DD' ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="rounded-full bg-blue-100 p-2 text-blue-700">
                  <FileKey2 className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">Mot de passe de domaine</span>
                  <span className="text-xs text-slate-500">Demande de changement du mot de passe de domaine</span>
                </span>
              </button>
            </div>
          </div>
        )}

        {type === 'PERSONNALISE' && (
          <div className="mt-6 flex items-start gap-3 rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Choisissez un type de document configuré, renseignez ses champs personnalisés et liez-le à d'autres documents.
            </span>
          </div>
        )}

        {type === 'DEPART' && (
          <div className="mt-6 flex items-start gap-3 rounded-md border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-800">
            <FileText className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Pour un départ, seul un état de besoin à la division principale (DIV1) peut être créé.
            </span>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4">
          <Button
            variant="secondary"
            onClick={() => {
              if (sub) setSub(null)
              else setType(null)
            }}
          >
            Retour
          </Button>
          <Button onClick={go} disabled={!type || (type === 'ARRIVEE' && !sub)}>
            Continuer
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </Card>
    </div>
  )
}