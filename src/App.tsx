import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { ROUTE_PATHS } from '@/lib/index';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import Dashboard from '@/pages/Dashboard';
import Games from '@/pages/Games';
import TapSpeedGame from '@/pages/TapSpeedGame';
import ReactionTimingGame from '@/pages/ReactionTimingGame';
import Leaderboard from '@/pages/Leaderboard';
import Profile from '@/pages/Profile';
import AdminPanel from '@/pages/AdminPanel';
import Shop from '@/pages/Shop';
import Challenges from '@/pages/Challenges';
import Clans from '@/pages/Clans';
import NotFound from '@/pages/not-found/Index';
import MaintenancePage from '@/pages/MaintenancePage';
import { useMaintenanceMode } from '@/hooks/useMaintenanceMode';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, profile } = useAuth();
  if (loading) return <AppLoader />;
  if (!user) return <Navigate to={ROUTE_PATHS.LOGIN} replace />;
  if (profile?.is_banned) return <BannedScreen />;
  return <>{children}</>;
}

function OwnerRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, isOwner } = useAuth();
  if (loading) return <AppLoader />;
  if (!user) return <Navigate to={ROUTE_PATHS.LOGIN} replace />;
  if (!isOwner) return <Navigate to={ROUTE_PATHS.DASHBOARD} replace />;
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <AppLoader />;
  if (user) return <Navigate to={ROUTE_PATHS.DASHBOARD} replace />;
  return <>{children}</>;
}

function AppLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center animate-pulse">
          <span className="text-2xl font-bold text-primary" style={{ fontFamily: 'Rajdhani, sans-serif' }}>B</span>
        </div>
        <p className="text-muted-foreground text-sm">Loading BLKRAYY HUB...</p>
      </div>
    </div>
  );
}

function BannedScreen() {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center max-w-sm">
        <div className="text-6xl mb-4">🚫</div>
        <h1 className="text-2xl font-bold text-destructive mb-2" style={{ fontFamily: 'Rajdhani, sans-serif' }}>Account Banned</h1>
        <p className="text-muted-foreground mb-6">Your account has been suspended. Contact support if you believe this is an error.</p>
        <button onClick={signOut} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-semibold">
          Sign Out
        </button>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { isMaintenance } = useMaintenanceMode();
  const { isOwner } = useAuth();

  if (isMaintenance && !isOwner) return <MaintenancePage />;

  return (
    <Routes>
      <Route path={ROUTE_PATHS.HOME} element={<Navigate to={ROUTE_PATHS.DASHBOARD} replace />} />
      <Route path={ROUTE_PATHS.LOGIN} element={<PublicRoute><Login /></PublicRoute>} />
      <Route path={ROUTE_PATHS.SIGNUP} element={<PublicRoute><Signup /></PublicRoute>} />
      <Route path={ROUTE_PATHS.DASHBOARD} element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.GAMES} element={<ProtectedRoute><Games /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.GAME_TAP} element={<ProtectedRoute><TapSpeedGame /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.GAME_REACTION} element={<ProtectedRoute><ReactionTimingGame /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.LEADERBOARD} element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.PROFILE} element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.SHOP} element={<ProtectedRoute><Shop /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.CHALLENGES} element={<ProtectedRoute><Challenges /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.CLANS} element={<ProtectedRoute><Clans /></ProtectedRoute>} />
      <Route path={ROUTE_PATHS.ADMIN} element={<OwnerRoute><AdminPanel /></OwnerRoute>} />
      <Route path={ROUTE_PATHS.ADMIN_USERS} element={<OwnerRoute><AdminPanel /></OwnerRoute>} />
      <Route path={ROUTE_PATHS.ADMIN_SETTINGS} element={<OwnerRoute><AdminPanel /></OwnerRoute>} />
      <Route path={ROUTE_PATHS.ADMIN_LOGS} element={<OwnerRoute><AdminPanel /></OwnerRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AuthProvider>
          <AppRoutes />
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: 'oklch(0.16 0.03 250)',
                border: '1px solid oklch(0.28 0.045 250)',
                color: 'oklch(0.92 0.01 270)',
              },
            }}
          />
        </AuthProvider>
      </Router>
    </QueryClientProvider>
  );
}
