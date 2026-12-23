import { AlertTriangle } from 'lucide-react'

export interface SignatureOption {
  value: string
  label: string
}

export function MissingSignatures({
  selected,
  options,
  title = 'Signatures manquantes',
}: {
  selected: string[]
  options: SignatureOption[]
  title?: string
}) {
  const missing = options.filter((o) => !selected.includes(o.value))
  if (missing.length === 0) return null
  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <p className="flex items-center gap-1.5 font-medium">
        <AlertTriangle className="h-4 w-4" />
        {title}
      </p>
      <ul className="mt-1 space-y-0.5">
        {missing.map((o) => (
          <li key={o.value} className="text-amber-700">
            <span className="mr-1.5">•</span>
            {o.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

// Variante informative : rappelle ce qui reste à cocher sans présenter la fiche comme bloquée.
export function SignaturesRestantes({
  selected,
  options,
}: {
  selected: string[]
  options: SignatureOption[]
}) {
  const missing = options.filter((o) => !selected.includes(o.value))
  if (missing.length === 0) return null
  if (selected.length === 0) {
    return (
      <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
        <p className="flex items-center gap-1.5 font-medium">
          <AlertTriangle className="h-4 w-4" />
          Sélectionnez au moins un signataire pour enregistrer la fiche.
        </p>
      </div>
    )
  }
  return (
    <p className="text-xs text-slate-500">
      Facultatif — non signé : {missing.map((o) => o.label).join(', ')}.
    </p>
  )
}