// ============================================================================
// JKLU CONNECT — OpportunityDetailModal Component (Right-Side Sheet)
// File: src/features/careers/OpportunityDetailModal.tsx
// ============================================================================

import React from 'react';
import {
  Building,
  MapPin,
  Calendar,
  UserCheck,
  Send,
  ExternalLink,
  Briefcase,
  FileText,
  User,
  Clock,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from '../../components/ui/Sheet';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import type { Opportunity } from '../../types/careers';

interface OpportunityDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  opportunity: Opportunity | null;
  onApplyDirectly?: (opp: Opportunity) => void;
  onRequestReferral?: (opp: Opportunity) => void;
  isStudent?: boolean;
}

export const OpportunityDetailModal: React.FC<OpportunityDetailModalProps> = ({
  isOpen,
  onClose,
  opportunity,
  onApplyDirectly,
  onRequestReferral,
  isStudent = false,
}) => {
  if (!opportunity) return null;

  const isDeadlinePassed = new Date(opportunity.application_deadline) < new Date();

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0"
      >
        {/* Header Profile Identity */}
        <div className="bg-zinc-900 p-6 text-white relative flex-shrink-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="secondary" size="sm">
              {opportunity.opportunity_type.replace('_', ' ')}
            </Badge>
            {opportunity.referral_available && (
              <Badge variant="success" size="sm" className="flex items-center gap-1 font-mono">
                <UserCheck className="w-3 h-3" strokeWidth={1.75} />
                Slots: {opportunity.max_referral_slots}
              </Badge>
            )}
            {isDeadlinePassed ? (
              <Badge variant="destructive" size="sm">
                Deadline Expired
              </Badge>
            ) : (
              <Badge variant="terracotta" size="sm">
                Open for Applications
              </Badge>
            )}
          </div>

          <SheetTitle className="text-xl font-heading font-bold text-white tracking-tight">
            {opportunity.title}
          </SheetTitle>
          <SheetDescription className="text-xs text-zinc-300 font-sans mt-1">
            {opportunity.organization} • {opportunity.location}
          </SheetDescription>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-zinc-300 text-xs mt-3 pt-3 border-t border-zinc-800 font-sans">
            <span className="flex items-center gap-1.5">
              <Building className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              {opportunity.organization}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              {opportunity.location}
            </span>
            <span className="flex items-center gap-1.5 font-mono text-zinc-400">
              <Calendar className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              Deadline: {opportunity.application_deadline}
            </span>
          </div>
        </div>

        {/* Sheet Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs font-sans">
          {/* Creator Profile */}
          {opportunity.creator && (
            <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#D94E28]/10 text-[#D94E28] border border-[#D94E28]/20 flex items-center justify-center font-bold text-sm">
                  {opportunity.creator.full_name?.charAt(0) || <User className="w-4 h-4" strokeWidth={1.75} />}
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-zinc-900 font-heading">
                    {opportunity.creator.full_name}
                  </h4>
                  <p className="text-[11px] text-zinc-500 font-sans">
                    {opportunity.creator.headline || 'JKLU Alumnus'} • {opportunity.creator.role}
                  </p>
                </div>
              </div>
              {opportunity.external_apply_url && (
                <a
                  href={opportunity.external_apply_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#D94E28] hover:underline flex items-center gap-1"
                >
                  External Link <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
                </a>
              )}
            </div>
          )}

          {/* Role Description */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              Role Description
            </h3>
            <div className="text-xs text-zinc-700 whitespace-pre-line leading-relaxed bg-zinc-50/70 border border-zinc-200/80 rounded-xl p-4">
              {opportunity.description}
            </div>
          </div>

          {/* Candidate Requirements */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              Candidate Requirements & Eligibility
            </h3>
            <div className="text-xs text-zinc-700 whitespace-pre-line leading-relaxed bg-zinc-50/70 border border-zinc-200/80 rounded-xl p-4">
              {opportunity.requirements}
            </div>
          </div>

          {/* Application Deadlines & Advisory */}
          <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-xl text-amber-900 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-700" strokeWidth={1.75} />
              Official Academic Application Policy
            </div>
            <p className="text-[11px] text-amber-800/90 leading-relaxed font-sans">
              All applications require a verified student profile and institutional PDF resume (max 2 MB). Direct applications and alumni referral requests are tracked under the JKLU Careers framework.
            </p>
          </div>
        </div>

        {/* Sheet Footer Actions */}
        <div className="bg-zinc-50 border-t border-zinc-200/80 p-4 px-6 flex items-center justify-between flex-shrink-0">
          <Button variant="ghost" size="sm" onClick={onClose} className="text-xs">
            Close
          </Button>

          {isStudent && !isDeadlinePassed && (
            <div className="flex items-center gap-2">
              {opportunity.referral_available && onRequestReferral && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onRequestReferral(opportunity);
                  }}
                  className="text-xs border-emerald-600 text-emerald-700 hover:bg-emerald-50"
                >
                  <UserCheck className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                  Request Referral
                </Button>
              )}
              {onApplyDirectly && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onClose();
                    onApplyDirectly(opportunity);
                  }}
                  className="text-xs"
                >
                  <Send className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                  Apply with Resume
                </Button>
              )}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
