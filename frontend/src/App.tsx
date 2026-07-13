import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { useAuthStore } from './stores';

// Pages
const HomePage = lazy(() => import('./pages/HomePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const PlannerPage = lazy(() => import('./pages/PlannerPage'));
const CoursePage = lazy(() => import('./pages/CoursePage'));

// Components
import { ProtectedRoute } from './components/auth/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

function AppContent() {
  const { loadUser, token } = useAuthStore();

  useEffect(() => {
    if (token) {
      loadUser();
    }
  }, [token, loadUser]);

  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center bg-slate-50"><div className="h-8 w-8 animate-spin rounded-full border-2 border-illinois-orange border-t-transparent" /></div>}>
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route path="/account" element={<AccountPage />} />
        <Route path="/planner" element={<PlannerPage />} />
        <Route path="/planner/:planId" element={<PlannerPage />} />
      </Route>

      <Route path="/courses/:subject/:number" element={<CoursePage />} />

      {/* 404 */}
      <Route path="*" element={<div className="flex items-center justify-center h-screen">Page Not Found</div>} />
    </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppContent />
        </BrowserRouter>
    </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
