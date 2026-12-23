import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Archive,
  FilePlus2,
  FileText,
  LayoutDashboard,
  ListChecks,
  Monitor,
  Settings2,
  Users,
  Wrench,
} from 'lucide-react'
import type { ReactNode } from 'react'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/documents', label: 'Documents', icon: FileText, end: false },
  { to: '/interventions', label: 'Interventions', icon: Wrench, end: false },
  { to: '/ordinateurs', label: 'Ordinateurs', icon: Monitor, end: false },
  { to: '/employes', label: 'Employes', icon: Users, end: false },
  { to: '/motifs', label: 'Motifs', icon: ListChecks, end: false },
  { to: '/archives', label: 'Archives', icon: Archive, end: false },
  { to: '/configuration', label: 'Configuration', icon: Settings2, end: false },
]

const createLinks = [
  { to: '/documents/nouveau', label: 'Nouveau document' },
  { to: '/documents/nouveau/personnalise', label: 'Document personnalisé' },
]

const pageNames: Array<{ match: RegExp; name: string }> = [
  { match: /^\/documents\/nouveau\/etat-de-besoin/, name: "Nouvel etat de besoin" },
  { match: /^\/documents\/nouveau\/demande-domaine/, name: 'Nouvelle demande de mot de passe domaine' },
  { match: /^\/documents\/nouveau\/personnalise/, name: 'Nouveau document personnalisé' },
  { match: /^\/documents\/nouveau/, name: 'Nouveau document' },
  { match: /^\/documents\/\d+/, name: 'Detail du document' },
  { match: /^\/documents/, name: 'Documents' },
  { match: /^\/interventions\/nouveau/, name: "Nouvelle fiche d'intervention" },
  { match: /^\/interventions\/\d+/, name: "Detail de l'intervention" },
  { match: /^\/interventions/, name: 'Interventions' },
  { match: /^\/ordinateurs/, name: 'Ordinateurs' },
  { match: /^\/employes/, name: 'Employes' },
  { match: /^\/motifs/, name: 'Motifs' },
  { match: /^\/archives/, name: 'Archives' },
  { match: /^\/configuration/, name: 'Configuration des documents' },
]

function sidebarItemClass({ isActive }: { isActive: boolean }): string {
  return `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-blue-900/60 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
  }`
}

function SidebarLink({ to, label, icon: Icon, end = false }: { to: string; label: string; icon: typeof FileText; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={sidebarItemClass}>
      <Icon className="h-4.5 w-4.5 shrink-0" />
      {label}
    </NavLink>
  )
}

export function AppLayout() {
  const { pathname } = useLocation()
  const current = pageNames.find((p) => p.match.test(pathname))?.name ?? 'Dashboard'

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 flex w-60 flex-col bg-slate-900">
        <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-5">
          <span className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-700 text-sm font-bold text-white">
            DT
          </span>
          <div className="leading-tight">
            <p className="text-sm font-semibold text-white">DossiTrack</p>
            <p className="text-xs text-slate-400">Gestion documentaire</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {nav.map((item) => (
            <SidebarLink key={item.to} to={item.to} label={item.label} icon={item.icon} end={item.end} />
          ))}

          <div className="pt-4">
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Nouveau</p>
            <div className="space-y-1">
              {createLinks.map((l) => (
                <NavLink key={l.to} to={l.to} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white">
                  <FilePlus2 className="h-4.5 w-4.5 shrink-0" />
                  {l.label}
                </NavLink>
              ))}
            </div>
          </div>
        </nav>

        <div className="border-t border-slate-800 px-5 py-3 text-xs text-slate-500">
          Application locale
        </div>
      </aside>

      <div className="ml-60 flex flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6">
          <h1 className="text-lg font-semibold text-slate-900">{current}</h1>
          <div className="text-sm text-slate-500">{new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </header>
        <main className="flex-1 px-6 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  )
}
