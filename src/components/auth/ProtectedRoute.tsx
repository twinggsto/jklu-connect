import React, { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { JkluPreloader } from '../ui/JkluPreloader';
import { ShieldAlert, Lock, ArrowLeft } from 'lucide-react';
import { Button } from '../ui/Button';
import { TotpMfaVerifyModal } from '../../features/auth/TotpMfaVerifyModal';
import type { UserRole } from '../../types/auth';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  allowedRoles?: UserRole[];
  requireAal2?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requireAal2 = false,
}) => {
  const { user, profile, aalLevel, isLoading, challengeAndVerifyTotp } = useAuth();
  const location = useLocation();
  const [showMfaModal, setShowMfaModal] = useState(false);

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <JkluPreloader isLoading={true} subtext="Validating session & permissions..." />
      </div>
    );
  }

  // 1. Unauthenticated -> Redirect to login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Suspended / Deactivated -> Redirect to suspended page
  if (profile?.account_status === 'SUSPENDED' || profile?.account_status === 'DEACTIVATED') {
    if (location.pathname !== '/suspended') {
      return <Navigate to="/suspended" replace />;
    }
  }

  // 3. Role-based check
  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return (
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-200 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-heading font-bold text-slate-900">Access Denied (403)</h2>
          <p className="text-xs text-slate-600">
            Your current role (<strong className="font-mono text-slate-800">{profile.role}</strong>) does not have authorization to access this area.
          </p>
          <div className="pt-2 flex justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.history.back()}
              className="inline-flex items-center"
            >
              <ArrowLeft className="w-4 h-4 mr-1.5" />
              Go Back
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Admin MFA / AAL2 Check
  const needsAal2 = requireAal2 || (allowedRoles?.includes('ADMIN') && profile?.role === 'ADMIN');
  if (needsAal2 && aalLevel !== 'aal2') {
    return (
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-purple-200 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-purple-100 text-[#994073] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-heading font-bold text-slate-900">AAL2 Elevation Required</h2>
          <p className="text-xs text-slate-600">
            Per Security Architecture ADR-002, this administrative console requires Multi-Factor Authentication elevation to <code className="font-mono text-purple-900 bg-purple-50 px-1 py-0.5 rounded">aal2</code>.
          </p>
          <div className="pt-2 flex justify-center">
            <Button
              variant="primary"
              size="md"
              onClick={() => setShowMfaModal(true)}
              className="bg-[#994073] hover:bg-[#80265B] text-white"
            >
              Enter Authenticator Code
            </Button>
          </div>

          <TotpMfaVerifyModal
            isOpen={showMfaModal}
            onVerify={async (code) => {
              const res = await challengeAndVerifyTotp(code);
              if (res) setShowMfaModal(false);
              return res;
            }}
            onCancel={() => setShowMfaModal(false)}
          />
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
