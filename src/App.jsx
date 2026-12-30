import { Routes, Route } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import AppShell from './components/AppShell';
import HomePage from './pages/HomePage';
import MaterialDetallePage from './pages/MaterialDetallePage';
import CRMAdminPage from './pages/CRMAdminPage';
import LoginPage from './pages/LoginPage';
import ActivitiesPage from './activities/pages/ActivitiesPage';
import ActivityPlayPage from './activities/pages/ActivityPlayPage';

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Public site wrapped in header + footer shell.
            The home page IS the app: a single scrolling site where the full
            repository is rendered as you scroll. /repositorio deep-links into it. */}
        <Route element={<AppShell />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/repositorio" element={<HomePage />} />
          <Route path="/material/:id" element={<MaterialDetallePage />} />
          <Route path="/actividades" element={<ActivitiesPage />} />
          <Route path="/actividades/:id" element={<ActivityPlayPage />} />
        </Route>

        {/* Auth */}
        <Route path="/acceder" element={<LoginPage />} />

        {/* Admin (full-page layout, no public header/footer) */}
        <Route path="/panel-crm" element={<CRMAdminPage />} />
        <Route path="/panel-crm/actividades" element={<CRMAdminPage />} />
        <Route path="/panel-crm/config" element={<CRMAdminPage />} />
        <Route path="/panel-crm/landing" element={<CRMAdminPage />} />

        {/* Fallback */}
        <Route path="*" element={<HomePage />} />
      </Routes>
    </AuthProvider>
  );
}