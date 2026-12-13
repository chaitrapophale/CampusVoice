import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from '@/context/AppContext';
import { AppShell } from '@/components/AppShell';
import { LandingPage } from '@/pages/LandingPage';
import { AuthPage } from '@/pages/AuthPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { DiscoverCollegePage } from '@/pages/DiscoverCollegePage';
import { JoinInvitePage } from '@/pages/JoinInvitePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CommunityPage } from '@/pages/CommunityPage';
import { SubcommunitiesPage } from '@/pages/SubcommunitiesPage';
import { ResourcesPage } from '@/pages/ResourcesPage';
import { AssistantPage } from '@/pages/AssistantPage';
import { NoticesPage } from '@/pages/NoticesPage';
import { DeadlinesPage } from '@/pages/DeadlinesPage';
import { AdmissionsPage } from '@/pages/AdmissionsPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AdminDashboardPage } from '@/pages/AdminDashboardPage';
import { SuperAdminPage } from '@/pages/SuperAdminPage';

const RequireAuth: React.FC<{ children: React.ReactNode; allowIncomplete?: boolean }> = ({
  children,
  allowIncomplete = false,
}) => {
  const { user, authLoading } = useApp();
  const location = useLocation();
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-3 border-[#6D28D9] border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-500">Restoring your CampusVoice session...</p>
        </div>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  if (user.onboardingCompleted === false && !allowIncomplete && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route
            path="/onboarding"
            element={
              <RequireAuth allowIncomplete>
                <OnboardingPage />
              </RequireAuth>
            }
          />
          <Route path="/join/:code" element={<JoinInvitePage />} />

          {/* Publicly accessible discovery or inside shell if signed in */}
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/community" element={<CommunityPage />} />
            <Route path="/subcommunities" element={<SubcommunitiesPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/assistant" element={<AssistantPage />} />
            <Route path="/notices" element={<NoticesPage />} />
            <Route path="/deadlines" element={<DeadlinesPage />} />
            <Route path="/admissions" element={<AdmissionsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/super-admin" element={<SuperAdminPage />} />
          </Route>

          <Route
            path="/discover"
            element={
              <DiscoverWrapper />
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

const DiscoverWrapper: React.FC = () => {
  const { user } = useApp();
  if (user) {
    return (
      <Routes>
        <Route element={<AppShell />}>
          <Route path="*" element={<DiscoverCollegePage />} />
        </Route>
      </Routes>
    );
  }
  return (
    <div className="min-h-screen bg-[#F8F7FC] dark:bg-[#0D0B14] p-4 sm:p-8">
      <DiscoverCollegePage />
    </div>
  );
};

export default App;
