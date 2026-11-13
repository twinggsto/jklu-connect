import React, { useState, useRef } from 'react';
import { Mail, KeyRound, User, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';

export const StudentSignUpForm: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [institutionalCategory, setInstitutionalCategory] = useState<'IET' | 'IM' | 'IOD' | ''>('');
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successData, setSuccessData] = useState<{ email: string } | null>(null);

  const fieldRefs = {
    fullName: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    institutionalCategory: useRef<HTMLSelectElement>(null),
    password: useRef<HTMLInputElement>(null),
    confirmPassword: useRef<HTMLInputElement>(null),
  };

  const { signUpStudent } = useAuth();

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

    if (!fullName.trim()) {
      errors.fullName = 'Full name is required.';
    }

    const trimmedEmail = email.trim().toLowerCase();
    const emailParts = trimmedEmail.split('@');
    if (!trimmedEmail) {
      errors.email = 'Institutional email address is required.';
    } else if (emailParts.length !== 2 || !emailParts[0] || emailParts[1] !== 'jklu.edu.in') {
      errors.email = 'Student registration is strictly restricted to institutional @jklu.edu.in email addresses.';
    }

    if (!institutionalCategory) {
      errors.institutionalCategory = 'Please select your academic institute category.';
    }

    if (!password) {
      errors.password = 'Password is required.';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirming your password is required.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setFormError('Please resolve the highlighted errors before submitting.');
      const errorKeys = Object.keys(errors) as (keyof typeof fieldRefs)[];
      const firstField = errorKeys[0];
      const targetElement = fieldRefs[firstField]?.current;
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetElement.focus();
      }
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    const trimmedEmail = email.trim().toLowerCase();

    try {
      await signUpStudent({
        email: trimmedEmail,
        password,
        fullName: fullName.trim(),
        institutionalCategory: institutionalCategory as 'IET' | 'IM' | 'IOD',
      });
      setSuccessData({ email: trimmedEmail });
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="p-6 text-center space-y-4 animate-in fade-in duration-200 font-sans">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" strokeWidth={1.75} />
        </div>
        <h3 className="text-xl font-heading font-bold text-zinc-900">
          Verification Email Sent
        </h3>
        <p className="text-xs text-zinc-600 max-w-md mx-auto">
          A confirmation link has been dispatched to <strong className="font-mono text-zinc-900">{successData.email}</strong>.
        </p>

        <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200/80 text-left text-xs text-sky-950 space-y-2 max-w-md mx-auto">
          <div className="font-bold flex items-center gap-1.5 text-sky-950 font-heading">
            <Mail className="w-4 h-4 text-sky-700" strokeWidth={1.75} />
            Institutional Enrolment Verification Process
          </div>
          <p className="text-zinc-700 text-xs leading-relaxed">
            1. <strong>Step 1 (Mailbox Verification):</strong> Click the confirmation link in your email to verify ownership of your institutional address.
          </p>
          <p className="text-zinc-700 text-xs leading-relaxed">
            2. <strong>Step 2 (Enrolment Verification):</strong> Once confirmed, the system matches your institutional email against the active academic roster. If matched, your account activates immediately. If not yet listed, your account is queued for registrar verification.
          </p>
        </div>

        <div className="pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSuccessData(null)}
            className="text-xs"
          >
            Register Another Account
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4 font-sans text-xs">
      {formError && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
          <span>{formError}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 font-mono">
          Full Name <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <User className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
          <Input
            ref={fieldRefs.fullName}
            type="text"
            value={fullName}
            onChange={e => {
              setFullName(e.target.value);
              clearFieldError('fullName');
            }}
            error={!!fieldErrors.fullName}
            placeholder="e.g. Aarav Sharma"
            className="pl-9"
          />
        </div>
        {fieldErrors.fullName && (
          <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.fullName}</p>
        )}
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 font-mono">
          JKLU Institutional Email <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
          <Input
            ref={fieldRefs.email}
            type="email"
            value={email}
            onChange={e => {
              setEmail(e.target.value);
              clearFieldError('email');
            }}
            error={!!fieldErrors.email}
            placeholder="student.name@jklu.edu.in"
            className="pl-9"
          />
        </div>
        {fieldErrors.email && (
          <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.email}</p>
        )}
        <p className="text-[11px] text-zinc-500 mt-1">
          Must be an active <code className="font-mono text-zinc-800 font-semibold">@jklu.edu.in</code> student account.
        </p>
      </div>

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 font-mono">
          Academic Category <span className="text-red-500">*</span>
        </label>
        <select
          ref={fieldRefs.institutionalCategory}
          value={institutionalCategory}
          onChange={e => {
            setInstitutionalCategory(e.target.value as 'IET' | 'IM' | 'IOD');
            clearFieldError('institutionalCategory');
          }}
          className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0036A1] focus:border-[#0036A1] bg-white text-zinc-900 transition-colors ${
            fieldErrors.institutionalCategory
              ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
              : 'border-zinc-300'
          }`}
        >
          <option value="" disabled>
            Select your institute
          </option>
          <option value="IET">IET — Institute of Engineering & Technology</option>
          <option value="IM">IM — Institute of Management</option>
          <option value="IOD">IOD — Institute of Design</option>
        </select>
        {fieldErrors.institutionalCategory && (
          <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.institutionalCategory}</p>
        )}
        <p className="text-[11px] text-zinc-500">
          Institutional academic category at JK Lakshmipat University.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 font-mono">
            Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
            <Input
              ref={fieldRefs.password}
              type="password"
              minLength={8}
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                clearFieldError('password');
              }}
              error={!!fieldErrors.password}
              placeholder="••••••••••••"
              className="pl-9"
            />
          </div>
          {fieldErrors.password && (
            <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.password}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 font-mono">
            Confirm Password <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
            <Input
              ref={fieldRefs.confirmPassword}
              type="password"
              minLength={8}
              value={confirmPassword}
              onChange={e => {
                setConfirmPassword(e.target.value);
                clearFieldError('confirmPassword');
              }}
              error={!!fieldErrors.confirmPassword}
              placeholder="••••••••••••"
              className="pl-9"
            />
          </div>
          {fieldErrors.confirmPassword && (
            <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.confirmPassword}</p>
          )}
        </div>
      </div>

      <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900 space-y-1">
        <p className="font-semibold flex items-center gap-1 font-heading">
          <AlertCircle className="w-3.5 h-3.5 text-amber-700" strokeWidth={1.75} />
          Institutional Enrolment Validation Notice
        </p>
        <p className="leading-relaxed">
          Domain validation (<code className="font-mono">@jklu.edu.in</code>) confirms email delivery capability, not semester enrolment. After clicking your email confirmation link, your enrolment is verified against the registrar roster.
        </p>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="md"
        className="w-full text-xs shadow-tactile-primary"
        isLoading={loading}
      >
        Register Student Profile
        <ArrowRight className="w-4 h-4 ml-1.5" strokeWidth={1.75} />
      </Button>
    </form>
  );
};

export default StudentSignUpForm;
