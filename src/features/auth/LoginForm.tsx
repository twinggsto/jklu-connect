import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { KeyRound, Mail, AlertCircle, CheckCircle2, RotateCw, ArrowLeft, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { TotpMfaVerifyModal } from './TotpMfaVerifyModal';
import { toast } from 'sonner';

export const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [verifiedMessage, setVerifiedMessage] = useState<string | null>(null);

  // OTP expired / recovery card state
  const [isOtpExpired, setIsOtpExpired] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  // MFA modal state
  const [showMfaModal, setShowMfaModal] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | undefined>();

  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const { user, profile, isLoading: authLoading, signIn, challengeAndVerifyTotp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

  // Cooldown timer effect for resending verification email
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Inspect email verification callback params (from query string or hash fragment)
  useEffect(() => {
    const hash = window.location.hash;
    const rawHash = hash.startsWith('#') ? hash.substring(1) : hash;
    const hashParams = new URLSearchParams(rawHash);

    const errorCode = searchParams.get('error_code') || hashParams.get('error_code');
    const errorParam = searchParams.get('error') || hashParams.get('error');
    const errorDesc = searchParams.get('error_description') || hashParams.get('error_description');

    if (errorCode === 'otp_expired' || errorParam === 'access_denied') {
      setIsOtpExpired(true);
      setFormError('Verification link expired or invalid');
      return;
    }

    if (errorDesc) {
      setFormError(`Verification issue: ${decodeURIComponent(errorDesc.replace(/\+/g, ' '))}`);
      return;
    }

    const verifiedParam = searchParams.get('verified');
    const type = hashParams.get('type');
    if (verifiedParam === 'true' || type === 'signup') {
      setVerifiedMessage('Email verified successfully! Initializing your session...');
    }
  }, [searchParams]);

  // If user is already authenticated, navigate to role dashboard
  useEffect(() => {
    if (!authLoading && user && profile) {
      if (profile.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    }
  }, [user, profile, authLoading, navigate, from]);

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    const trimmedEmail = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!emailRegex.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setFormError('Please resolve the highlighted errors before signing in.');
      if (errors.email && emailInputRef.current) {
        emailInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        emailInputRef.current.focus();
      } else if (errors.password && passwordInputRef.current) {
        passwordInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        passwordInputRef.current.focus();
      }
      return false;
    }

    return true;
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const { requiresMfa, factorId } = await signIn(email.trim().toLowerCase(), password);

      if (requiresMfa) {
        setMfaFactorId(factorId);
        setShowMfaModal(true);
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Invalid login credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (resendEmail || email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!targetEmail || !emailRegex.test(targetEmail)) {
      toast.error('Please enter a valid email address to resend confirmation.');
      return;
    }

    if (resendCooldown > 0) {
      toast.info(`Please wait ${resendCooldown}s before requesting another verification email.`);
      return;
    }

    setResendLoading(true);
    setResendMessage(null);

    try {
      const redirectTo = `${window.location.origin}/login?verified=true`;
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: redirectTo,
        },
      });

      if (error) {
        // If rate limited or error, report gracefully
        if (error.status === 429) {
          setResendCooldown(60);
          setResendMessage('Too many requests. Please wait 60 seconds before trying again.');
        } else {
          setResendMessage(error.message);
        }
      } else {
        setResendCooldown(60);
        setResendMessage('If an unverified account exists for this address, a fresh verification email has been dispatched. Please check your inbox.');
        toast.success('Verification link dispatched.');
      }
    } catch (err) {
      setResendMessage('Failed to deliver verification link. Please check your network and try again.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleMfaVerify = async (code: string): Promise<boolean> => {
    const success = await challengeAndVerifyTotp(code, mfaFactorId);
    if (success) {
      setShowMfaModal(false);
      navigate('/admin', { replace: true });
      return true;
    }
    return false;
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md space-y-4">
        <Card variant="default" className="shadow-lg border border-zinc-200/80 bg-white">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-2">
              <img
                src="/images/jklu-emblem.png"
                alt="JK Lakshmipat University Emblem"
                className="h-14 w-auto object-contain"
              />
            </div>
            <CardTitle className="text-2xl font-heading font-semibold text-zinc-900 tracking-tight">
              {isOtpExpired ? 'Email Verification Recovery' : 'Sign In to JKLU CONNECT'}
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500 font-sans mt-1">
              {isOtpExpired
                ? 'Your verification link has expired or has already been used'
                : 'Enter your institutional credentials to access your account'}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 font-sans">
            {verifiedMessage && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                <div>
                  <p className="font-semibold">{verifiedMessage}</p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">Redirecting to your role workspace...</p>
                </div>
              </div>
            )}

            {/* OTP Expired / Verification Error Recovery Card */}
            {isOtpExpired ? (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-semibold text-amber-950 font-heading">
                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" strokeWidth={2} />
                    <span>Verification link expired or invalid</span>
                  </div>
                  <p className="text-[11px] text-amber-800 leading-relaxed font-sans">
                    Verification links are single-use and expire quickly for security reasons. Enter your email below to receive a new verification link immediately.
                  </p>
                </div>

                <form onSubmit={handleResendVerification} className="space-y-3">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-zinc-700">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
                      <Input
                        type="email"
                        value={resendEmail || email}
                        onChange={(e) => setResendEmail(e.target.value)}
                        placeholder="your.email@jklu.edu.in"
                        className="pl-9 text-xs"
                        disabled={resendLoading}
                        required
                      />
                    </div>
                  </div>

                  {resendMessage && (
                    <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                      {resendMessage}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={resendLoading || resendCooldown > 0}
                    className="w-full text-xs shadow-tactile-primary flex items-center justify-center gap-1.5"
                  >
                    {resendLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Sending Link...</span>
                      </>
                    ) : resendCooldown > 0 ? (
                      <span>Resend available in {resendCooldown}s</span>
                    ) : (
                      <>
                        <RotateCw className="w-3.5 h-3.5" />
                        <span>Resend Verification Email</span>
                      </>
                    )}
                  </Button>
                </form>

                <div className="pt-2 text-center border-t border-zinc-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsOtpExpired(false);
                      setFormError(null);
                    }}
                    className="text-xs text-zinc-600 hover:text-zinc-900 font-medium inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Return to standard Sign In</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Standard Sign In Form */
              <>
                {formError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleSignIn} noValidate className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-zinc-700">
                      Institutional Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
                      <Input
                        ref={emailInputRef}
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          clearFieldError('email');
                        }}
                        error={!!fieldErrors.email}
                        placeholder="name@jklu.edu.in"
                        className="pl-9 text-xs"
                        disabled={loading}
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.email}</p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-medium text-zinc-700">
                        Password <span className="text-red-500">*</span>
                      </label>
                      <Link
                        to="/forgot-password"
                        className="text-[11px] text-[#D94E28] hover:underline font-medium"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
                      <Input
                        ref={passwordInputRef}
                        type="password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          clearFieldError('password');
                        }}
                        error={!!fieldErrors.password}
                        placeholder="••••••••"
                        className="pl-9 text-xs"
                        disabled={loading}
                      />
                    </div>
                    {fieldErrors.password && (
                      <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.password}</p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={loading}
                    isLoading={loading}
                    className="w-full text-xs shadow-tactile-primary mt-2"
                  >
                    Sign In
                  </Button>
                </form>
              </>
            )}
          </CardContent>

          <CardFooter className="border-t border-zinc-100 flex items-center justify-center p-4 bg-zinc-50/50">
            <p className="text-xs text-zinc-500 font-sans">
              Need an account?{' '}
              <Link to="/signup" className="text-[#D94E28] font-semibold hover:underline">
                Register as Student or Alumni
              </Link>
            </p>
          </CardFooter>
        </Card>

        {/* TOTP 2FA Verification Modal */}
        <TotpMfaVerifyModal
          isOpen={showMfaModal}
          factorId={mfaFactorId}
          onVerify={handleMfaVerify}
          onCancel={() => setShowMfaModal(false)}
        />
      </div>
    </div>
  );
};

export default LoginForm;
