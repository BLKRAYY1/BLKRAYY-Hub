import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import DocsLayout from './components/DocsLayout';
import HomePage from './pages/HomePage';
import GettingStartedPage from './pages/GettingStartedPage';
import FeaturesPage from './pages/FeaturesPage';
import ArchitecturePage from './pages/ArchitecturePage';
import AdminGuidePage from './pages/AdminGuidePage';
import DatabaseSchemaPage from './pages/DatabaseSchemaPage';
import GameSystemPage from './pages/GameSystemPage';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<DocsLayout />}>
          <Route index element={<HomePage />} />
          <Route path="getting-started" element={<GettingStartedPage />} />
          <Route path="features" element={<FeaturesPage />} />
          <Route path="architecture" element={<ArchitecturePage />} />
          <Route path="admin-guide" element={<AdminGuidePage />} />
          <Route path="database-schema" element={<DatabaseSchemaPage />} />
          <Route path="game-system" element={<GameSystemPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
