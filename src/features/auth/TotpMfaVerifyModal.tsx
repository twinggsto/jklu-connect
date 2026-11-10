import React, { useState } from 'react';
import { ShieldCheck, KeyRound, AlertCircle, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';

interface TotpMfaVerifyModalProps {
  isOpen: boolean;
  factorId?: string;
  onVerify: (code: string) => Promise<boolean>;
  onCancel: () => void;
}

export const TotpMfaVerifyModal: React.FC<TotpMfaVerifyModalProps> = ({
  isOpen,
  onVerify,
  onCancel,
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || code.length !== 6) {
      setError('Please enter a valid 6-digit verification code.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const success = await onVerify(code.trim());
      if (!success) {
        setError('Invalid verification code. Please check your authenticator app and try again.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'TOTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        {/* Header */}
        <div className="bg-zinc-900 p-6 text-white text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-emerald-400" strokeWidth={1.75} />
          </div>
          <DialogTitle className="text-xl font-heading font-semibold text-white tracking-tight">
            Two-Factor Authentication (AAL2)
          </DialogTitle>
          <DialogDescription className="text-xs text-zinc-300 font-sans">
            Institutional Administrator privilege requires mandatory AAL2 elevation.
          </DialogDescription>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 font-sans text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider">
              6-Digit Authenticator Code
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-zinc-400 absolute left-3 top-3" strokeWidth={1.75} />
              <input
                type="text"
                maxLength={6}
                autoFocus
                value={code}
                onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                className="w-full pl-9 pr-4 py-2.5 text-center tracking-[0.3em] font-mono text-xl font-bold text-zinc-900 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] transition-colors"
              />
            </div>
            <p className="text-[11px] text-zinc-500 text-center font-sans">
              Enter the 6-digit code from your authenticator app (Google Authenticator, 1Password, or Authy).
            </p>
          </div>

          <DialogFooter className="mt-4 pt-2 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={loading}
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={loading || code.length !== 6}
              className="shadow-tactile-primary"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Elevating to AAL2...
                </>
              ) : (
                'Verify & Elevate Session'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default TotpMfaVerifyModal;
