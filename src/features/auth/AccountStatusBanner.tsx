import React from 'react';
import { Mail, Clock, ShieldAlert } from 'lucide-react';
import type { AccountStatus } from '../../types/auth';

interface AccountStatusBannerProps {
  status: AccountStatus | undefined;
  email?: string;
  role?: string;
}

export const AccountStatusBanner: React.FC<AccountStatusBannerProps> = ({
  status,
  email,
}) => {
  if (!status || status === 'ACTIVE') return null;

  if (status === 'PENDING_EMAIL_VERIFICATION') {
    return (
      <div className="bg-amber-500/10 border-b border-amber-300 text-amber-900 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <Mail className="w-4 h-4 text-amber-600 flex-shrink-0" />
            <div>
              <span className="font-semibold">Email Verification Required:</span> A confirmation link was sent to{' '}
              <strong className="font-mono text-amber-950">{email || 'your address'}</strong>. Please check your inbox and confirm your address to activate your account.
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'PENDING_ENROLMENT_VERIFICATION') {
    return (
      <div className="bg-blue-500/10 border-b border-blue-300 text-blue-900 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <div>
              <span className="font-semibold">Academic Enrolment Verification Pending:</span> Mailbox verified, but institutional student enrolment record has not yet matched the semester roster. An administrator will review your institutional enrollment.
            </div>
          </div>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-blue-100 text-blue-800 flex-shrink-0">
            Pending Roster Match
          </span>
        </div>
      </div>
    );
  }

  if (status === 'PENDING_ALUMNI_VERIFICATION') {
    return (
      <div className="bg-purple-500/10 border-b border-purple-300 text-purple-900 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-purple-600 flex-shrink-0" />
            <div>
              <span className="font-semibold">Alumni Degree Verification Under Review:</span> Your submitted Student ID / Degree document is currently under administrative review by the University Alumni Office. You will receive full mentor and directory access once verified.
            </div>
          </div>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-purple-100 text-purple-800 flex-shrink-0">
            Awaiting Admin Vetting
          </span>
        </div>
      </div>
    );
  }

  if (status === 'SUSPENDED' || status === 'DEACTIVATED') {
    return (
      <div className="bg-rose-500/15 border-b border-rose-300 text-rose-950 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-start sm:items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <div>
              <span className="font-semibold">Account Suspended:</span> Your account has been suspended per university policy. Platform directory and scheduling functions are disabled. Please contact the administrator.
            </div>
          </div>
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-200 text-rose-900 flex-shrink-0">
            Suspended
          </span>
        </div>
      </div>
    );
  }

  return null;
};
