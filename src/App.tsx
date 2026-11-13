import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';

import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { LandingPage } from './features/landing/LandingPage';
import { LoginRouteShell } from './features/auth/LoginRouteShell';
import { SignupRouteShell } from './features/auth/SignupRouteShell';
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './features/auth/ResetPasswordPage';
import { SuspendedPage } from './features/auth/SuspendedPage';
import { DashboardRouteShell } from './features/dashboard/DashboardRouteShell';
import { ProfilePage } from './features/profile/ProfilePage';
import { DirectoryRouteShell } from './features/directory/DirectoryRouteShell';
import { RequestsRouteShell } from './features/requests/RequestsRouteShell';
import { SessionsRouteShell } from './features/sessions/SessionsRouteShell';
import { CareersRouteShell } from './features/careers/CareersRouteShell';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { AdminRouteShell } from './features/admin/AdminRouteShell';
import { NotFoundPage } from './features/notfound/NotFoundPage';
import { ScrollToTop } from './components/common/ScrollToTop';
import { AuthHashHandler } from './components/auth/AuthHashHandler';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthHashHandler />
      <AuthProvider>
        <NotificationProvider>
          <Toaster position="top-right" richColors />
          <Routes>
          <Route element={<Layout />}>
            {/* Public Visitor Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginRouteShell />} />
            <Route path="/signup" element={<SignupRouteShell />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/suspended" element={<SuspendedPage />} />

            {/* Authenticated User Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardRouteShell />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/directory"
              element={
                <ProtectedRoute>
                  <DirectoryRouteShell />
                </ProtectedRoute>
              }
            />
            <Route
              path="/requests"
              element={
                <ProtectedRoute>
                  <RequestsRouteShell />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sessions"
              element={
                <ProtectedRoute>
                  <SessionsRouteShell />
                </ProtectedRoute>
              }
            />
            <Route
              path="/careers"
              element={
                <ProtectedRoute>
                  <CareersRouteShell />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />

            {/* Privileged Administrator Console (AAL2 MFA Enforced) */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']} requireAal2={true}>
                  <AdminRouteShell />
                </ProtectedRoute>
              }
            />

            {/* Canonical Route Aliases & Notification Redirects */}
            <Route path="/network" element={<Navigate to="/requests?tab=received" replace />} />
            <Route path="/mentorship" element={<Navigate to="/sessions?tab=requests" replace />} />
            <Route path="/mentorship/sessions" element={<Navigate to="/sessions?tab=sessions" replace />} />
            <Route path="/careers/referrals" element={<Navigate to="/careers?tab=referrals" replace />} />

            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
