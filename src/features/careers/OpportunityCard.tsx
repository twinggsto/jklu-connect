// ============================================================================
// JKLU CONNECT — OpportunityCard Component (High-Craft Dual-Workflow Design)
// File: src/features/careers/OpportunityCard.tsx
// ============================================================================

import React from 'react';
import { Building, MapPin, Calendar, UserCheck, Send, ExternalLink, Info, Lock } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Opportunity, OpportunityType } from '../../types/careers';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onViewDetails: (opp: Opportunity) => void;
  onApplyDirectly?: (opp: Opportunity) => void;
  onRequestReferral?: (opp: Opportunity) => void;
  isStudent?: boolean;
  referralLockStatus?: string | null;
}

const getTypeBadgeVariant = (type: OpportunityType): 'secondary' | 'mono' | 'success' | 'terracotta' | 'default' => {
  switch (type) {
    case 'INTERNSHIP':
      return 'secondary';
    case 'FULL_TIME':
      return 'terracotta';
    case 'CO_OP':
      return 'default';
    case 'RESEARCH_PROJECT':
      return 'success';
    default:
      return 'default';
  }
};

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  onViewDetails,
  onApplyDirectly,
  onRequestReferral,
  isStudent = false,
  referralLockStatus,
}) => {
  const isDeadlinePassed = new Date(opportunity.application_deadline) < new Date();
  
  // Check if referral lock applies (e.g. EMPLOYER_ACCEPTED or HIRED)
  const isReferralLocked = referralLockStatus === 'EMPLOYER_ACCEPTED' || referralLockStatus === 'HIRED';

  return (
    <Card hover variant="default" className="flex flex-col justify-between h-full bg-white border border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5 w-full">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant={getTypeBadgeVariant(opportunity.opportunity_type)} size="sm">
                {opportunity.opportunity_type.replace('_', ' ')}
              </Badge>
              {opportunity.referral_available && (
                <Badge variant="success" size="sm" className="flex items-center gap-1">
                  <UserCheck className="w-3 h-3 text-emerald-600" strokeWidth={1.75} />
                  Referral Eligible
                </Badge>
              )}
              {isDeadlinePassed && (
                <Badge variant="destructive" size="sm">
                  Deadline Passed
                </Badge>
              )}
              {isReferralLocked && (
                <Badge variant="mono" size="sm" className="bg-zinc-100 text-zinc-900 border-zinc-300 font-mono">
                  <Lock className="w-2.5 h-2.5 mr-1 text-zinc-500" strokeWidth={1.75} />
                  Referral Locked: {referralLockStatus}
                </Badge>
              )}
            </div>

            <CardTitle className="text-base sm:text-lg font-heading font-semibold text-zinc-900 group-hover:text-[#D94E28] transition-colors line-clamp-1">
              {opportunity.title}
            </CardTitle>

            <CardDescription className="flex flex-wrap items-center gap-x-2 gap-y-1 text-zinc-500 text-xs font-sans">
              <span className="flex items-center gap-1 font-medium text-zinc-800">
                <Building className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                {opportunity.organization}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                {opportunity.location}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 font-mono text-[11px]">
                <Calendar className="w-3 h-3 text-zinc-400" strokeWidth={1.75} />
                {opportunity.application_deadline}
              </span>
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 pt-0">
        <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed font-sans">
          {opportunity.description}
        </p>

        {opportunity.creator && (
          <div className="text-[11px] text-zinc-500 pt-2 border-t border-zinc-100 flex items-center justify-between font-sans">
            <span>Posted by: <strong className="text-zinc-700 font-medium">{opportunity.creator.full_name}</strong></span>
            {opportunity.external_apply_url && (
              <span className="flex items-center gap-1 text-zinc-400 font-mono text-[10px]">
                External Link <ExternalLink className="w-2.5 h-2.5" strokeWidth={1.75} />
              </span>
            )}
          </div>
        )}

        {/* Dual-Workflow Action Footers (Direct Application vs Alumni Referral) */}
        <div className="pt-3 border-t border-zinc-100 space-y-2">
          {isStudent && !isDeadlinePassed ? (
            <div className="grid grid-cols-2 gap-2">
              {/* Direct Application CTA */}
              <div className="space-y-1">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onApplyDirectly?.(opportunity)}
                  className="w-full text-xs shadow-tactile-primary"
                >
                  <Send className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                  Apply with Resume
                </Button>
                <span className="text-[10px] text-zinc-400 text-center block font-sans">
                  Direct Submission
                </span>
              </div>

              {/* Alumni Referral CTA */}
              <div className="space-y-1">
                {isReferralLocked ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled
                    className="w-full text-[11px] font-mono border-zinc-200 bg-zinc-50 text-zinc-400"
                  >
                    <Lock className="w-3 h-3 mr-1" strokeWidth={1.75} />
                    Referral Locked
                  </Button>
                ) : opportunity.referral_available && onRequestReferral ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onRequestReferral(opportunity)}
                    className="w-full text-xs border-emerald-300 text-emerald-800 bg-emerald-50/60 hover:bg-emerald-100"
                  >
                    <UserCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" strokeWidth={1.75} />
                    Request Referral
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled
                    className="w-full text-[11px] border-zinc-200 text-zinc-400"
                  >
                    No Referral
                  </Button>
                )}
                <span className="text-[10px] text-zinc-400 text-center block font-sans">
                  Alumni Endorsement
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewDetails(opportunity)}
                className="w-full text-xs border-zinc-200 text-zinc-700"
              >
                <Info className="w-3.5 h-3.5 mr-1 text-zinc-400" strokeWidth={1.75} />
                View Opportunity Details
              </Button>
            </div>
          )}

          {isStudent && (
            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={() => onViewDetails(opportunity)}
                className="text-[11px] text-zinc-500 hover:text-zinc-800 hover:underline font-medium"
              >
                View full job details & requirements
              </button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default OpportunityCard;
