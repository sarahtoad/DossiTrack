import { Checkbox, Input, Select, Textarea } from '../ui/inputs'
import type { ChampDocument } from '../../types'

export function parseChampOptions(options?: string | null): string[] {
  if (!options) return []
  try {
    const parsed = JSON.parse(options)
    return Array.isArray(parsed) ? parsed.map(String) : []
  } catch {
    return []
  }
}

export function ChampControl({
  champ,
  value,
  onChange,
}: {
  champ: ChampDocument
  value: string
  onChange: (value: string) => void
}) {
  if (champ.type === 'TEXTE_LONG') {
    return (
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={champ.obligatoire}
        placeholder={champ.nom}
      />
    )
  }
  if (champ.type === 'LISTE') {
    return (
      <Select value={value} onChange={(e) => onChange(e.target.value)} required={champ.obligatoire}>
        <option value="">—</option>
        {parseChampOptions(champ.options).map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </Select>
    )
  }
  if (champ.type === 'BOOLEEN') {
    return <Checkbox label="Oui" checked={value === 'true'} onChange={(checked) => onChange(checked ? 'true' : 'false')} />
  }
  if (champ.type === 'NOMBRE') {
    return (
      <Input
        type="number"
        step="any"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={champ.obligatoire}
        placeholder={champ.nom}
      />
    )
  }
  if (champ.type === 'DATE') {
    return (
      <Input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={champ.obligatoire}
      />
    )
  }
  return <Input value={value} onChange={(e) => onChange(e.target.value)} required={champ.obligatoire} placeholder={champ.nom} />
}
