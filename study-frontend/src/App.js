import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProgressProvider } from './progress/ProgressContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import WelcomePage from './pages/WelcomePage';
import './App.css';
import './styles/theme.css';
import './styles/eureka-design.css';

// Keep the dashboard, games, exports and focus controls out of public entry.
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const FocusPage = lazy(() => import('./pages/FocusPage'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ProgressProvider>
          <Suspense fallback={<div className="route-loading" role="status">Opening your study space…</div>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/signin" element={<SignInPage />} />
              <Route path="/app" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/focus" element={<ProtectedRoute><FocusPage /></ProtectedRoute>} />
              <Route path="/welcome" element={<ProtectedRoute><WelcomePage /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </ProgressProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
