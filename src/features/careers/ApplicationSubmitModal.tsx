// ============================================================================
// JKLU CONNECT — ApplicationSubmitModal Component (Right-Side Sheet)
// File: src/features/careers/ApplicationSubmitModal.tsx
// ============================================================================

import React, { useState } from 'react';
import { UploadCloud, FileText, Send, AlertCircle } from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { Textarea } from '../../components/ui/Textarea';
import type { Opportunity } from '../../types/careers';
import { toast } from 'sonner';

interface ApplicationSubmitModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunity: Opportunity | null;
  onSubmit: (opportunityId: string, resumeFile: File, coverNote?: string) => Promise<void>;
}

export const ApplicationSubmitModal: React.FC<ApplicationSubmitModalProps> = ({
  isOpen,
  onClose,
  opportunity,
  onSubmit,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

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

    if (!file) {
      toast.error('Please upload your resume in PDF format.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(opportunity.id, file, coverNote.trim() || undefined);
      toast.success('Your job application was submitted successfully!');
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Submission failed';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && !submitting && onClose()}>
      <SheetContent
        side="right"
        className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg p-0"
      >
        {/* Header Profile Identity */}
        <div className="bg-zinc-900 p-6 text-white relative flex-shrink-0">
          <SheetTitle className="text-xl font-heading font-bold text-white tracking-tight">
            Apply for Position
          </SheetTitle>
          <SheetDescription className="text-xs text-zinc-300 font-sans mt-1">
            {opportunity.title} • {opportunity.organization}
          </SheetDescription>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 flex-1 text-xs font-sans">
          <div className="bg-sky-50/70 border border-sky-200/80 rounded-xl p-3.5 text-xs text-sky-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" strokeWidth={1.75} />
            <p className="leading-relaxed">
              Your application and private resume will be reviewed directly by the opportunity owner and campus placement coordinators.
            </p>
          </div>

          {/* Resume Upload */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Resume Document (PDF only, max 2 MB) *
            </label>
            <div className="border-2 border-dashed border-zinc-300 rounded-xl p-6 text-center hover:border-[#D94E28] transition-colors bg-zinc-50/50">
              <input
                type="file"
                accept="application/pdf"
                id="resume-file-input"
                className="hidden"
                onChange={handleFileChange}
              />
              <label htmlFor="resume-file-input" className="cursor-pointer block space-y-2">
                <UploadCloud className="w-8 h-8 text-zinc-400 mx-auto" strokeWidth={1.75} />
                {file ? (
                  <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#D94E28]">
                    <FileText className="w-4 h-4" strokeWidth={1.75} />
                    <span>{file.name}</span>
                    <span className="text-zinc-400 font-normal font-mono">
                      ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                    </span>
                  </div>
                ) : (
                  <>
                    <p className="text-xs font-medium text-zinc-700">
                      Click to upload your resume
                    </p>
                    <p className="text-[11px] text-zinc-400 font-mono">PDF up to 2 MB</p>
                  </>
                )}
              </label>
            </div>
          </div>

          {/* Cover Note */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Cover Note & Statement of Interest (Optional)
            </label>
            <Textarea
              className="w-full text-xs min-h-[110px]"
              placeholder="Highlight your relevant coursework, projects, or why you are a great fit..."
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
            />
          </div>

          {/* Sheet Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-100">
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              isLoading={submitting}
              className="text-xs"
            >
              <Send className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
              Submit Application
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};
