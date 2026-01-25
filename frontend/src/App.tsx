import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { useAuthStore } from './stores';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import AccountPage from './pages/AccountPage';
import PlannerPage from './pages/PlannerPage';

// Components
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AddCourseModal } from './components/planner/AddCourseModal';
import { CourseDetailsModal } from './components/planner/CourseDetailsModal';

// Get Google Client ID from environment or use placeholder
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID';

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

      {/* Course page route (for Gemini's implementation) */}
      <Route path="/courses/:subject/:number" element={<div>Course Page (Coming Soon)</div>} />

      {/* 404 */}
      <Route path="*" element={<div className="flex items-center justify-center h-screen">Page Not Found</div>} />
    </Routes>
  );
}

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppContent />
          <AddCourseModal />
          <CourseDetailsModal />
        </BrowserRouter>
      </QueryClientProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
