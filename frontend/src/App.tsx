import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import DashboardPage from './pages/Dashboard/DashboardPage'
import DocumentsPage from './pages/Documents/DocumentsPage'
import DocumentDetailPage from './pages/Documents/DocumentDetailPage'
import EditDocumentPage from './pages/Documents/EditDocumentPage'
import CreateEtatDeBesoinPage from './pages/Documents/CreateEtatDeBesoinPage'
import CreateDemandeDomainePage from './pages/Documents/CreateDemandeDomainePage'
import CreateDocumentLibrePage from './pages/Documents/CreateDocumentLibrePage'
import NouveauDocumentPage from './pages/Documents/NouveauDocumentPage'
import ConfigurationPage from './pages/Configuration/ConfigurationPage'
import InterventionsPage from './pages/Interventions/InterventionsPage'
import InterventionDetailPage from './pages/Interventions/InterventionDetailPage'
import CreateInterventionPage from './pages/Interventions/CreateInterventionPage'
import OrdinateursPage from './pages/Ordinateurs/OrdinateursPage'
import EmployesPage from './pages/Employes/EmployesPage'
import MotifsPage from './pages/Motifs/MotifsPage'
import ArchivesPage from './pages/Archives/ArchivesPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/documents/nouveau" element={<NouveauDocumentPage />} />
          <Route path="/documents/nouveau/etat-de-besoin" element={<CreateEtatDeBesoinPage />} />
          <Route path="/documents/nouveau/demande-domaine" element={<CreateDemandeDomainePage />} />
          <Route path="/documents/nouveau/personnalise" element={<CreateDocumentLibrePage />} />
          <Route path="/documents/:id" element={<DocumentDetailPage />} />
          <Route path="/documents/:id/modifier" element={<EditDocumentPage />} />
          <Route path="/interventions" element={<InterventionsPage />} />
          <Route path="/interventions/nouveau" element={<CreateInterventionPage />} />
          <Route path="/interventions/:id" element={<InterventionDetailPage />} />
          <Route path="/interventions/:id/modifier" element={<CreateInterventionPage />} />
          <Route path="/ordinateurs" element={<OrdinateursPage />} />
          <Route path="/employes" element={<EmployesPage />} />
          <Route path="/motifs" element={<MotifsPage />} />
          <Route path="/archives" element={<ArchivesPage />} />
          <Route path="/configuration" element={<ConfigurationPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}