import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import { AuthProvider } from './auth/AuthContext';
import { ProgressProvider } from './progress/ProgressContext';
import ProtectedRoute from './components/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import SignInPage from './pages/SignInPage';
import LoadingState from './components/LoadingState';
import RouteLoadBoundary from './components/RouteLoadBoundary';
import './App.css';
import './styles/theme.css';
import './styles/eureka-design.css';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const FocusPage = lazy(() => import('./pages/FocusPage'));
const WelcomePage = lazy(() => import('./pages/WelcomePage'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ProgressProvider>
          <RouteLoadBoundary><Suspense fallback={<LoadingState title="Opening your study space…" kind="page"/>}><Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/app" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
            <Route path="/focus" element={<ProtectedRoute><FocusPage /></ProtectedRoute>} />
            <Route path="/welcome" element={<ProtectedRoute><WelcomePage /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes></Suspense></RouteLoadBoundary>
        </ProgressProvider>
      </BrowserRouter>
    </AuthProvider>
  );
}
