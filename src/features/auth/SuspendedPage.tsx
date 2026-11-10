import React from 'react';
import { LogOut, Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';

export const SuspendedPage: React.FC = () => {
  const { profile, signOut } = useAuth();

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-rose-200 overflow-hidden">
        <div className="bg-rose-50 border-b border-rose-200 p-6 text-center">
          <div className="flex justify-center mb-3">
            <img
              src="/images/jklu-emblem.png"
              alt="JK Lakshmipat University Emblem"
              className="h-14 w-auto object-contain"
            />
          </div>
          <h1 className="text-2xl font-heading font-bold text-rose-950">
            Account Access Restricted
          </h1>
          <p className="text-sm text-rose-800 mt-1">
            Status: <span className="font-mono font-bold uppercase">{profile?.account_status || 'SUSPENDED'}</span>
          </p>
        </div>

        <div className="p-6 space-y-4 text-sm text-slate-700">
          <p>
            Per university governance policies (ADR-001 & PRD Section 4.1), access to the alumni directory, mentorship scheduling, and career applications has been suspended for this account.
          </p>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-slate-500" />
              Administrative Support Contact
            </div>
            <p className="text-slate-600">
              If you believe this is in error or wish to appeal an account suspension, please contact the Office of Alumni Affairs & Student Life:
            </p>
            <p className="font-mono text-slate-800 font-medium">alumni.office@jklu.edu.in</p>
          </div>

          <div className="pt-2 flex justify-center">
            <Button
              variant="outline"
              size="md"
              onClick={() => signOut()}
              className="text-slate-700 hover:text-rose-600"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
