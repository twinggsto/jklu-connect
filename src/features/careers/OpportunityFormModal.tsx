// ============================================================================
// JKLU CONNECT — OpportunityFormModal Component (Right-Side Sheet)
// File: src/features/careers/OpportunityFormModal.tsx
// ============================================================================

import React, { useState, useEffect } from 'react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Checkbox } from '../../components/ui/Checkbox';
import type { Opportunity, OpportunityType } from '../../types/careers';
import { toast } from 'sonner';

interface OpportunityFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (formData: {
    title: string;
    organization: string;
    location: string;
    opportunity_type: OpportunityType;
    description: string;
    requirements: string;
    application_deadline: string;
    external_apply_url?: string;
    referral_available: boolean;
    max_referral_slots: number;
  }) => Promise<void>;
  initialData?: Opportunity | null;
  isResubmission?: boolean;
}

export const OpportunityFormModal: React.FC<OpportunityFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isResubmission = false,
}) => {
  const [title, setTitle] = useState('');
  const [organization, setOrganization] = useState('');
  const [location, setLocation] = useState('');
  const [type, setType] = useState<OpportunityType>('FULL_TIME');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [deadline, setDeadline] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [referralAvailable, setReferralAvailable] = useState(false);
  const [maxSlots, setMaxSlots] = useState(5);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setOrganization(initialData.organization || '');
      setLocation(initialData.location || '');
      setType(initialData.opportunity_type || 'FULL_TIME');
      setDescription(initialData.description || '');
      setRequirements(initialData.requirements || '');
      setDeadline(initialData.application_deadline || '');
      setExternalUrl(initialData.external_apply_url || '');
      setReferralAvailable(initialData.referral_available ?? false);
      setMaxSlots(initialData.max_referral_slots ?? 5);
    } else {
      const future = new Date();
      future.setDate(future.getDate() + 30);
      setDeadline(future.toISOString().split('T')[0]);
      setTitle('');
      setOrganization('');
      setLocation('');
      setType('FULL_TIME');
      setDescription('');
      setRequirements('');
      setExternalUrl('');
      setReferralAvailable(false);
      setMaxSlots(5);
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !organization.trim() || !location.trim() || !description.trim() || !requirements.trim() || !deadline) {
      toast.error('Please fill in all mandatory fields.');
      return;
    }

    if (new Date(deadline) < new Date()) {
      toast.error('Application deadline must be a future date.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        organization: organization.trim(),
        location: location.trim(),
        opportunity_type: type,
        description: description.trim(),
        requirements: requirements.trim(),
        application_deadline: deadline,
        external_apply_url: externalUrl.trim() || undefined,
        referral_available: referralAvailable,
        max_referral_slots: maxSlots,
      });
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
        className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0"
      >
        {/* Header Profile Identity */}
        <div className="bg-zinc-900 p-6 text-white relative flex-shrink-0">
          <SheetTitle className="text-xl font-heading font-bold text-white tracking-tight">
            {isResubmission
              ? 'Revise & Resubmit Opportunity'
              : initialData
              ? 'Edit Opportunity'
              : 'Post Career Opportunity'}
          </SheetTitle>
          <SheetDescription className="text-xs text-zinc-300 font-sans mt-1">
            {isResubmission
              ? 'Update opportunity details based on Admin feedback and submit for review'
              : 'Share full-time, internship, or co-op positions with JKLU students and graduates'}
          </SheetDescription>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1 text-xs font-sans">
          {initialData?.rejection_reason && (
            <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-4 text-xs text-amber-900 space-y-1">
              <span className="font-bold uppercase tracking-wider text-[10px] text-amber-950 font-mono">
                Admin Feedback:
              </span>
              <p className="font-medium">{initialData.rejection_reason}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Opportunity Title *
              </label>
              <Input
                placeholder="e.g. Associate Software Engineer"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Company / Organization *
              </label>
              <Input
                placeholder="e.g. Persistent Systems"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Opportunity Type *
              </label>
              <select
                className="w-full h-10 px-3 rounded-lg border border-zinc-300 bg-white text-xs text-zinc-900 focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28]"
                value={type}
                onChange={(e) => setType(e.target.value as OpportunityType)}
              >
                <option value="FULL_TIME">Full-time</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="CO_OP">Co-Op</option>
                <option value="PART_TIME">Part-time</option>
                <option value="RESEARCH_PROJECT">Research Project</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Location *
              </label>
              <Input
                placeholder="e.g. Jaipur / Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                Deadline *
              </label>
              <Input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
              External Application URL (Optional)
            </label>
            <Input
              type="url"
              placeholder="https://company.com/careers/apply"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Role Description *
            </label>
            <Textarea
              className="w-full text-xs min-h-[90px]"
              placeholder="Outline role responsibilities, team structure, and project scope..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700">
              Requirements & Eligibility *
            </label>
            <Textarea
              className="w-full text-xs min-h-[90px]"
              placeholder="Specify academic programmes, skills, minimum graduation year, or coursework..."
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              required
            />
          </div>

          {/* Referral Settings */}
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-zinc-900">Enable Internal Alumni Referral</h4>
                <p className="text-[11px] text-zinc-500 font-sans">
                  Allow students to request your endorsement and referral for this role.
                </p>
              </div>
              <Checkbox
                checked={referralAvailable}
                onCheckedChange={(checked) => setReferralAvailable(checked === true)}
              />
            </div>

            {referralAvailable && (
              <div className="pt-2 border-t border-zinc-200">
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Maximum Referral Capacity (0–50 slots)
                </label>
                <Input
                  type="number"
                  min="1"
                  max="50"
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(parseInt(e.target.value, 10) || 1)}
                  className="w-32 font-mono"
                />
              </div>
            )}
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
              {isResubmission ? 'Resubmit for Review' : initialData ? 'Save Changes' : 'Submit for Admin Approval'}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
};
