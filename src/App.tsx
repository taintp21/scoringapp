/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppDataProvider, useAppData } from './context/AppDataContext';
import { ClassificationPage } from './pages/ClassificationPage';
import { CriteriaPage } from './pages/CriteriaPage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LoginPage } from './pages/LoginPage';
import { PersonnelDetailPage } from './pages/PersonnelDetailPage';
import { PersonnelPage } from './pages/PersonnelPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReportPage } from './pages/ReportPage';
import { ScoringPage } from './pages/ScoringPage';
import { SettingsPage } from './pages/SettingsPage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { SystemLogPage } from './pages/SystemLogPage';
import { UsersPage } from './pages/UsersPage';

function AppRouter() {
  const { isAuthenticated, currentRoute } = useAppData();

  if (!isAuthenticated || currentRoute === 'login') {
    return <LoginPage />;
  }

  switch (currentRoute) {
    case 'dashboard':
      return <DashboardPage />;
    case 'scoring':
      return <ScoringPage />;
    case 'subjects':
      return <SubjectsPage />;
    case 'subject-detail':
      return <SubjectDetailPage />;
    case 'personnel':
      return <PersonnelPage />;
    case 'personnel-detail':
      return <PersonnelDetailPage />;
    case 'classification':
      return <ClassificationPage />;
    case 'thresholds':
      return <SettingsPage />;
    case 'report':
      return <ReportPage />;
    case 'history':
      return <HistoryPage />;
    case 'criteria':
      return <CriteriaPage />;
    case 'users':
      return <UsersPage />;
    case 'profile':
      return <ProfilePage />;
    case 'settings':
      return <SettingsPage />;
    case 'system-log':
      return <SystemLogPage />;
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <AppDataProvider>
      <AppRouter />
    </AppDataProvider>
  );
}
