import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

/**
 * Intercepts Supabase Auth fragments (#error=..., #access_token=..., etc.)
 * across all routes before rendering children, ensuring reliable recovery flows.
 */
export const AuthHashHandler: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;

    // Remove leading #
    const rawHash = hash.startsWith('#') ? hash.substring(1) : hash;
    const params = new URLSearchParams(rawHash);

    const error = params.get('error');
    const errorCode = params.get('error_code');
    const type = params.get('type');
    const accessToken = params.get('access_token');

    // 1. Errors (e.g. otp_expired, access_denied)
    if (error || errorCode) {
      if (location.pathname !== '/login') {
        navigate(`/login#${rawHash}`, { replace: true });
      }
      return;
    }

    // 2. Password recovery callback
    if (type === 'recovery') {
      if (location.pathname !== '/reset-password') {
        navigate(`/reset-password#${rawHash}`, { replace: true });
      }
      return;
    }

    // 3. Email verification success callback
    if (accessToken && (type === 'signup' || type === 'email_change' || type === 'invite')) {
      if (location.pathname !== '/login' && location.pathname !== '/dashboard') {
        navigate(`/login?verified=true#${rawHash}`, { replace: true });
      }
    }
  }, [location, navigate]);

  return null;
};

export default AuthHashHandler;
