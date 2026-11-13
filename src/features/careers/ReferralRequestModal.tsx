// ============================================================================
// JKLU CONNECT — ReferralRequestModal Component (Right-Side Sheet Conversion)
// File: src/features/careers/ReferralRequestModal.tsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import { UploadCloud, FileText, UserCheck, Loader2, Shield } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Textarea } from '../../components/ui/Textarea';
import { Opportunity } from '../../types/careers';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

interface AlumniOption {
  id: string;
  full_name: string;
  headline: string | null;
}

interface ReferralRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunity: Opportunity | null;
  onSubmit: (opportunityId: string, alumniId: string, resumeFile: File, statementOfPurpose: string) => Promise<void>;
}

export const ReferralRequestModal: React.FC<ReferralRequestModalProps> = ({
  isOpen,
  onClose,
  opportunity,
  onSubmit,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [statement, setStatement] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alumniOptions, setAlumniOptions] = useState<AlumniOption[]>([]);
  const [selectedAlumniId, setSelectedAlumniId] = useState<string>('');

  useEffect(() => {
    if (!isOpen || !opportunity) return;

    const loadAlumni = async () => {
      const { data } = await supabase
        .from('profile_directory_view')
        .select('id, full_name, headline')
        .eq('role', 'ALUMNI')
        .order('full_name');

      const list: AlumniOption[] = (data || []) as AlumniOption[];
      setAlumniOptions(list);

      if (opportunity.creator?.role === 'ALUMNI' && opportunity.creator_id) {
        setSelectedAlumniId(opportunity.creator_id);
      } else if (list.length > 0) {
        setSelectedAlumniId(list[0].id);
      } else {
        setSelectedAlumniId('');
      }
    };

    loadAlumni();
  }, [isOpen, opportunity]);

  if (!opportunity) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];

      if (selectedFile.type !== 'application/pdf') {
        toast.error('Only PDF documents (.pdf) are allowed.');
        return;
      }

      if (selectedFile.size > 2 * 1024 * 1024) {
        toast.error('Resume file must be under 2 MB.');
        return;
      }

      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const targetAlumniId = selectedAlumniId || opportunity.creator_id;
    if (!targetAlumniId) {
      toast.error('Please select an alumnus referrer.');
      return;
    }

    if (!file) {
      toast.error('Please upload your resume in PDF format.');
      return;
    }

    if (!statement.trim() || statement.trim().length < 10) {
      toast.error('Please write a detailed statement of purpose (minimum 10 characters).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(opportunity.id, targetAlumniId, file, statement.trim());
      toast.success('Your referral request was submitted to the selected alumnus!');
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Referral request failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={open => !open && onClose()}>
      <SheetContent side="right" className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0">
        {/* Sheet Header */}
        <div className="p-6 border-b border-zinc-200/80 bg-zinc-50/50 space-y-2 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Badge variant="mono" size="sm" className="bg-emerald-50 text-emerald-800 border-emerald-200">
              <UserCheck className="w-3 h-3 mr-1 text-emerald-600" strokeWidth={1.75} />
              Alumni Referral Workflow
            </Badge>
          </div>

          <div>
            <SheetTitle className="text-xl font-heading font-semibold text-zinc-900 tracking-tight">
              Request Alumni Referral
            </SheetTitle>
            <SheetDescription className="text-xs text-zinc-500 font-sans mt-0.5">
              Position: <strong className="text-zinc-800">{opportunity.title}</strong> at {opportunity.organization}
            </SheetDescription>
          </div>

          <div className="text-[11px] text-zinc-500 font-sans pt-1">
            Reviewing Alumnus: <strong className="text-zinc-700 font-medium">{opportunity.creator?.full_name || 'Posting Alumnus'}</strong>
          </div>
        </div>

        {/* Sheet Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs sm:text-sm font-sans">
          {/* Policy Callout */}
          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5 text-xs text-emerald-900 flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" strokeWidth={1.75} />
            <div className="space-y-1">
              <p className="font-semibold text-emerald-950">Referral Lifecycle & Locking Rules</p>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                You may maintain at most <strong>1 active referral</strong> for this position. If the employer accepts your referral or marks you as hired, the state machine transitions to permanent lock (<code className="font-mono text-[10px] bg-emerald-100/70 px-1 py-0.5 rounded">EMPLOYER_ACCEPTED</code> / <code className="font-mono text-[10px] bg-emerald-100/70 px-1 py-0.5 rounded">HIRED</code>).
              </p>
            </div>
          </div>

          {/* Select Alumni Referrer */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">
              Select Alumni Referrer *
            </label>
            <select
              value={selectedAlumniId}
              onChange={(e) => setSelectedAlumniId(e.target.value)}
              required
              className="w-full px-3 py-2 text-xs bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D94E28] focus:border-[#D94E28]"
            >
              {alumniOptions.length === 0 ? (
                <option value={opportunity.creator_id || ''}>
                  {opportunity.creator?.full_name || 'Posting Alumnus'}
                </option>
              ) : (
                alumniOptions.map((alumnus) => (
                  <option key={alumnus.id} value={alumnus.id}>
                    {alumnus.full_name}
                    {alumnus.id === opportunity.creator_id ? ' (Opportunity Poster)' : ''}
                    {alumnus.headline ? ` — ${alumnus.headline}` : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          {/* Resume Upload */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">
              Resume Document (PDF only, max 2 MB) *
            </label>
            <div className="border-2 border-dashed border-zinc-300 rounded-xl p-6 text-center hover:border-[#D94E28] transition-colors bg-zinc-50/50">
              <input
                type="file"
                accept="application/pdf"
                id="referral-resume-file"
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="referral-resume-file" className="cursor-pointer block space-y-2">
                <UploadCloud className="w-8 h-8 text-zinc-400 mx-auto" strokeWidth={1.5} />
                {file ? (
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <FileText className="w-4 h-4" strokeWidth={1.75} />
                    <span>{file.name}</span>
                    <span className="text-zinc-400 font-mono font-normal">
                      ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-medium text-zinc-700">
                      Click to upload your resume
                    </p>
                    <p className="text-[11px] text-zinc-400 font-mono">PDF format up to 2 MB</p>
                  </>
                )}
              </label>
            </div>
          </div>

          {/* Statement of Purpose */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-zinc-700">
              Statement of Purpose & Endorsement Request *
            </label>
            <Textarea
              rows={4}
              placeholder="Explain to the alumnus why you are interested in this position, your specific qualifications, and how they can best present your candidacy to their recruiting team..."
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              required
            />
            <p className="text-[11px] text-zinc-400 font-mono">
              Minimum 10 characters ({statement.trim().length} chars entered)
            </p>
          </div>

          {/* Sheet Footer Actions */}
          <div className="pt-4 border-t border-zinc-100 flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" type="button" onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={submitting}
              className="text-xs shadow-tactile-primary"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  Submitting Request...
                </>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                  Submit Referral Request
                </>
              )}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};

export default ReferralRequestModal;
