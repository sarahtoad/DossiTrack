export function formatDate(value?: string | number | Date | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatDateTime(value?: string | number | Date | null): string {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatBytes(bytes?: number | null): string {
  if (bytes == null) return '—'
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10)
}

export function initials(nom?: string, prenom?: string): string {
  return `${(nom || '')[0] || ''}${(prenom || '')[0] || ''}`.toUpperCase() || '?'
}

export function fullName(emp?: { nom?: string; prenom?: string } | null): string {
  if (!emp) return '—'
  return `${emp.nom ?? ''} ${emp.prenom ?? ''}`.trim() || '—'
}

export function toError(err: unknown): string {
  if (err instanceof Error) return err.message
  if (typeof err === 'string') return err
  return 'Une erreur est survenue'
}