// Affiche l'ancienne valeur d'un champ tant que celle-ci a change, avec un
// moyen de restaurer la valeur d'origine. Sert a securiser toutes les fiches
// editables (ordinateurs, documents, interventions...).
export function AncienneValeur({
  ancienne,
  actuelle,
  onRestaurer,
  libelle = 'Annuler la modification',
}: {
  ancienne?: string | null
  actuelle?: string | null
  onRestaurer: () => void
  libelle?: string
}) {
  const avant = String(ancienne ?? '').trim()
  const maintenant = String(actuelle ?? '').trim()
  if (!avant || avant === maintenant) return null
  return (
    <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
      <span className="line-through">{avant}</span>
      <button
        type="button"
        onClick={onRestaurer}
        className="font-medium text-blue-600 hover:underline"
      >
        {libelle}
      </button>
    </p>
  )
}
