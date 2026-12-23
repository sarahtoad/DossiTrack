import type { ReactNode } from 'react'

export function Field({
  label,
  subtitle,
  error,
  required = false,
  children,
  className = '',
}: {
  label: string
  subtitle?: string
  error?: string
  required?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>
      {subtitle && <p className="mb-1 text-xs text-slate-500">{subtitle}</p>}
      <div className={error ? '[&_input]:border-rose-400 [&_select]:border-rose-400 [&_textarea]:border-rose-400' : ''}>
        {children}
      </div>
      {error && <p className="mt-1 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  )
}