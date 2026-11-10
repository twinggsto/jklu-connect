import React, { useState } from 'react';
import { UserPlus, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';

interface SendConnectionModalProps {
  isOpen: boolean;
  recipientName: string;
  recipientRole: string;
  onSend: (personalNote?: string) => Promise<void>;
  onCancel: () => void;
}

export const SendConnectionModal: React.FC<SendConnectionModalProps> = ({
  isOpen,
  recipientName,
  recipientRole,
  onSend,
  onCancel,
}) => {
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await onSend(note);
      onCancel();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send connection request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-50 border-b border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#0099FF]/10 text-[#0099FF] flex items-center justify-center flex-shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-slate-900 text-base">
                Connect with {recipientName}
              </h3>
              <p className="text-xs text-slate-500 capitalize">{recipientRole.toLowerCase()} Member</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Personal Note (Optional)
              </label>
              <span className="text-[10px] text-slate-400 font-mono">
                {note.length} / 300
              </span>
            </div>
            <Textarea
              maxLength={300}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="Hi, I would love to connect and learn more about your engineering journey..."
              minHeight={84}
              maxHeight={180}
            />
            <p className="text-[10px] text-slate-500 mt-1">
              A brief personalized note increases acceptance probability per PRD networking guidelines.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={loading}
              className="bg-[#0099FF] hover:bg-[#007acc] text-white"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send Request'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
