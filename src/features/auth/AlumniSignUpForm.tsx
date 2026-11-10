import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  KeyRound,
  User,
  GraduationCap,
  FileText,
  Upload,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';

interface ProgrammeOption {
  id: string;
  name: string;
  code: string;
}

const CANONICAL_PROGRAMMES: ProgrammeOption[] = [
  { id: '20000000-0000-4000-a000-000000000001', name: 'Institute of Engineering & Technology', code: 'IET' },
  { id: '20000000-0000-4000-a000-000000000002', name: 'Institute of Management', code: 'IM' },
  { id: '20000000-0000-4000-a000-000000000003', name: 'Institute of Design', code: 'IOD' },
];

export const AlumniSignUpForm: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [graduationYear, setGraduationYear] = useState<string>('2020');
  const [programmeId, setProgrammeId] = useState('');
  const [programmes, setProgrammes] = useState<ProgrammeOption[]>([]);
  const [programmesLoading, setProgrammesLoading] = useState(true);
  const [programmesError, setProgrammesError] = useState<string | null>(null);
  const [documentFile, setDocumentFile] = useState<File | null>(null);

  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successData, setSuccessData] = useState<{ email: string } | null>(null);

  // Field refs for auto-scrolling
  const fieldRefs = {
    fullName: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
    confirmPassword: useRef<HTMLInputElement>(null),
    programmeId: useRef<HTMLSelectElement>(null),
    graduationYear: useRef<HTMLInputElement>(null),
    rollNumber: useRef<HTMLInputElement>(null),
    documentFile: useRef<HTMLInputElement>(null),
  };

  const { signUpAlumni } = useAuth();

  const loadProgrammes = async () => {
    setProgrammesLoading(true);
    setProgrammesError(null);
    try {
      const { data, error } = await supabase
        .from('academic_programmes')
        .select('id, name, code')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;

      if (data && data.length > 0) {
        setProgrammes(data);
      } else {
        setProgrammes(CANONICAL_PROGRAMMES);
      }
    } catch (err: unknown) {
      console.warn('Failed to load academic programmes from database, using canonical fallback:', err);
      setProgrammes(CANONICAL_PROGRAMMES);
      setProgrammesError('Could not sync latest categories with server. Using institutional catalog defaults.');
    } finally {
      setProgrammesLoading(false);
    }
  };

  useEffect(() => {
    loadProgrammes();
  }, []);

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    clearFieldError('documentFile');
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors(prev => ({ ...prev, documentFile: 'Document file size must not exceed 5 MB.' }));
      setDocumentFile(null);
      return;
    }

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFieldErrors(prev => ({ ...prev, documentFile: 'Only PDF, JPEG, PNG, or WebP files are accepted.' }));
      setDocumentFile(null);
      return;
    }

    setDocumentFile(file);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fullName.trim()) {
      errors.fullName = 'Full name is required.';
    }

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

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirming your password is required.';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (!programmeId) {
      errors.programmeId = 'Academic category is required. Please select your institute.';
    }

    const gradYearNum = parseInt(graduationYear, 10);
    if (!graduationYear || isNaN(gradYearNum)) {
      errors.graduationYear = 'Graduation year is required.';
    } else if (gradYearNum < 2000 || gradYearNum > 2030) {
      errors.graduationYear = 'Graduation year must be between 2000 and 2030.';
    }

    if (!rollNumber.trim()) {
      errors.rollNumber = 'Claimed university roll number is required.';
    }

    if (!documentFile) {
      errors.documentFile = 'Please upload a Student ID or Degree certificate scan for verification.';
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      setFormError('Please resolve the highlighted errors before submitting.');
      // Auto-scroll to first invalid element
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

    try {
      await signUpAlumni({
        email: email.trim().toLowerCase(),
        password,
        fullName: fullName.trim(),
        rollNumber: rollNumber.trim().toUpperCase(),
        programmeId,
        graduationYear: parseInt(graduationYear, 10),
        documentFile: documentFile!,
      });

      setSuccessData({ email: email.trim() });
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Alumni registration failed.');
    } finally {
      setLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="p-6 text-center space-y-4 animate-in fade-in duration-200 font-sans">
        <div className="w-14 h-14 rounded-full bg-purple-100 text-[#994073] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-8 h-8" strokeWidth={1.75} />
        </div>
        <h3 className="text-xl font-heading font-bold text-zinc-900">
          Alumni Registration Submitted
        </h3>
        <p className="text-xs text-zinc-600 max-w-md mx-auto">
          A confirmation link has been sent to <strong className="font-mono text-zinc-900">{successData.email}</strong>.
        </p>

        <div className="p-4 rounded-xl bg-purple-50/70 border border-purple-200 text-left text-xs text-purple-950 space-y-2 max-w-md mx-auto">
          <div className="font-bold flex items-center gap-1.5 text-purple-950 font-heading">
            <GraduationCap className="w-4 h-4 text-[#994073]" strokeWidth={1.75} />
            Administrative Degree Vetting Process
          </div>
          <p className="text-zinc-700 leading-relaxed">
            1. <strong>Mailbox Confirmation:</strong> First confirm your email address via the link sent to your inbox.
          </p>
          <p className="text-zinc-700 leading-relaxed">
            2. <strong>Administrative Review:</strong> Your uploaded document will be reviewed by the University Alumni Office. Identity documents confirm attendance, but administrative review validates degree completion.
          </p>
          <p className="text-zinc-700 leading-relaxed">
            3. <strong>Full Access:</strong> Once approved by an Administrator with AAL2 MFA, your account is activated, unlocking mentor listings, career postings, and directory discovery.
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

      {programmesError && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center justify-between gap-2">
          <span>{programmesError}</span>
          <button
            type="button"
            onClick={loadProgrammes}
            className="inline-flex items-center gap-1 text-amber-900 font-semibold hover:underline"
          >
            <RefreshCw className="w-3 h-3" /> Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              placeholder="e.g. Vikramaditya Singhania"
              className="pl-9"
            />
          </div>
          {fieldErrors.fullName && (
            <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.fullName}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 font-mono">
            Email Address <span className="text-red-500">*</span>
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
              placeholder="alumni@personal.com or @jklu.edu.in"
              className="pl-9"
            />
          </div>
          {fieldErrors.email && (
            <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.email}</p>
          )}
        </div>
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

      <div className="border-t border-zinc-100 pt-3">
        <h4 className="text-xs font-bold text-zinc-800 uppercase tracking-wider mb-2 flex items-center gap-1.5 font-mono">
          <GraduationCap className="w-4 h-4 text-[#0036A1]" strokeWidth={1.75} />
          Claimed Academic Background
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase font-mono">
              Academic Category <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              {programmesLoading ? (
                <div className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg bg-zinc-50 text-zinc-500 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0036A1]" />
                  <span>Loading academic categories...</span>
                </div>
              ) : (
                <select
                  ref={fieldRefs.programmeId}
                  value={programmeId}
                  onChange={e => {
                    setProgrammeId(e.target.value);
                    clearFieldError('programmeId');
                  }}
                  className={`w-full px-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-1 focus:ring-[#0036A1] focus:border-[#0036A1] bg-white text-zinc-900 transition-colors ${
                    fieldErrors.programmeId
                      ? 'border-red-500 focus:ring-red-500 focus:border-red-500'
                      : 'border-zinc-300'
                  }`}
                >
                  <option value="" disabled>
                    Select your institute
                  </option>
                  {programmes.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
              )}
            </div>
            {fieldErrors.programmeId && (
              <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.programmeId}</p>
            )}
            <p className="text-[10px] text-zinc-400 font-sans">
              Choose from JKLU&apos;s 3 institutional categories: IET, IM, or IOD.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-zinc-700 uppercase font-mono">
              Graduation Year <span className="text-red-500">*</span>
            </label>
            <Input
              ref={fieldRefs.graduationYear}
              type="number"
              min={2000}
              max={2030}
              value={graduationYear}
              onChange={e => {
                setGraduationYear(e.target.value);
                clearFieldError('graduationYear');
              }}
              error={!!fieldErrors.graduationYear}
              className="font-mono text-xs"
            />
            {fieldErrors.graduationYear && (
              <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.graduationYear}</p>
            )}
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <label className="block text-[11px] font-semibold text-zinc-700 uppercase font-mono">
            Claimed University Roll Number <span className="text-red-500">*</span>
          </label>
          <Input
            ref={fieldRefs.rollNumber}
            type="text"
            value={rollNumber}
            onChange={e => {
              setRollNumber(e.target.value);
              clearFieldError('rollNumber');
            }}
            error={!!fieldErrors.rollNumber}
            placeholder="e.g. 2016BTECH042"
            className="uppercase font-mono text-xs"
          />
          {fieldErrors.rollNumber && (
            <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.rollNumber}</p>
          )}
        </div>
      </div>

      <div className="border-t border-zinc-100 pt-3">
        <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1 font-mono">
          Verification Document (Student ID / Degree Scan) <span className="text-red-500">*</span>
        </label>
        <div
          className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-dashed rounded-lg transition-colors bg-zinc-50/50 ${
            fieldErrors.documentFile
              ? 'border-red-400 bg-red-50/20'
              : 'border-zinc-300 hover:border-[#0036A1]'
          }`}
        >
          <div className="space-y-1 text-center">
            <Upload className="mx-auto h-8 w-8 text-zinc-400" strokeWidth={1.75} />
            <div className="flex text-xs text-zinc-600 justify-center">
              <label
                htmlFor="document-upload"
                className="relative cursor-pointer bg-white rounded-md font-medium text-[#0036A1] hover:underline px-2 py-0.5 border border-zinc-200"
              >
                <span>Select file</span>
                <input
                  ref={fieldRefs.documentFile}
                  id="document-upload"
                  name="document-upload"
                  type="file"
                  accept=".pdf,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={handleFileChange}
                />
              </label>
              <p className="pl-1 pt-0.5">or drag and drop</p>
            </div>
            <p className="text-[10px] text-zinc-400 font-mono">PDF, PNG, JPG, WebP up to 5 MB</p>
            {documentFile && (
              <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                <FileText className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                <span>{documentFile.name} ({(documentFile.size / 1024).toFixed(0)} KB)</span>
              </div>
            )}
          </div>
        </div>
        {fieldErrors.documentFile && (
          <p className="text-red-600 text-[11px] mt-1 font-sans">{fieldErrors.documentFile}</p>
        )}
      </div>

      <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/80 text-[11px] text-zinc-600 space-y-1">
        <p className="font-semibold text-zinc-800 flex items-center gap-1 font-heading">
          <AlertCircle className="w-3.5 h-3.5 text-[#0036A1]" strokeWidth={1.75} />
          Alumni Verification Policy (PRD Section 4.2)
        </p>
        <p className="leading-relaxed">
          Uploaded documents are stored privately in encrypted storage (<code className="font-mono">verification-documents</code>) and inspected exclusively by verified Administrators with AAL2 MFA. An identity document does not constitute proof of degree completion until approved.
        </p>
      </div>

      <Button
        type="submit"
        variant="primary"
        size="md"
        className="w-full text-xs shadow-tactile-primary"
        isLoading={loading}
      >
        Submit Alumni Registration
        <ArrowRight className="w-4 h-4 ml-1.5" strokeWidth={1.75} />
      </Button>
    </form>
  );
};

export default AlumniSignUpForm;
