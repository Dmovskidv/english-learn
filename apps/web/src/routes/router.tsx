import { createBrowserRouter } from 'react-router-dom';
import { AppShell } from '../components/layout/app-shell';
import { RouteErrorBoundary } from '../components/layout/route-error';
import { DashboardPage } from '../pages/dashboard-page';
import { LoginPage } from '../pages/login-page';
import { RegisterPage } from '../pages/register-page';
import { VocabularyPage } from '../pages/vocabulary-page';
import { StudyPage } from '../pages/study-page';
import { StatisticsPage } from '../pages/statistics-page';
import { AiGeneratorPage } from '../pages/ai-generator-page';
import { SettingsPage } from '../pages/settings-page';
import { NotFoundPage } from '../pages/not-found-page';

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/vocabulary', element: <VocabularyPage /> },
      { path: '/study', element: <StudyPage /> },
      { path: '/ai-generator', element: <AiGeneratorPage /> },
      { path: '/statistics', element: <StatisticsPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
  { path: '/login', element: <LoginPage />, errorElement: <RouteErrorBoundary /> },
  { path: '/register', element: <RegisterPage />, errorElement: <RouteErrorBoundary /> },
  { path: '*', element: <NotFoundPage /> },
]);
