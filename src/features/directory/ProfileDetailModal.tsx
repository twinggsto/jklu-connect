import React, { useState, useEffect } from 'react';
import {
  Globe,
  Linkedin,
  Github,
  Mail,
  Phone,
  Shield,
  ShieldAlert,
  CheckCircle2,
  Lock,
  Sparkles,
  Clock,
  Eye,
  KeyRound,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
} from '../../components/ui/Sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import type { DirectoryProfile, UserContactDetails } from '../../types/networking';
import { useAuth } from '../../hooks/useAuth';

interface ProfileDetailModalProps {
  profile: DirectoryProfile | null;
  isOpen: boolean;
  onClose: () => void;
  onConnectClick: (profile: DirectoryProfile) => void;
  onBlockUser: (userId: string) => Promise<void>;
  getContactDetails: (userId: string, auditReason?: string) => Promise<UserContactDetails>;
  updateContactSharingConsent: (granteeId: string, shareEmail: boolean, sharePhone: boolean) => Promise<void>;
  avatarUrl?: string | null;
}

export const ProfileDetailModal: React.FC<ProfileDetailModalProps> = ({
  profile,
  isOpen,
  onClose,
  onConnectClick,
  onBlockUser,
  getContactDetails,
  updateContactSharingConsent,
  avatarUrl,
}) => {
  const { user, profile: currentUserProfile, aalLevel } = useAuth();
  const [contactDetails, setContactDetails] = useState<UserContactDetails | null>(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [hasRevealed, setHasRevealed] = useState(false);

  // Sharing state
  const [sharingEmail, setSharingEmail] = useState(false);
  const [sharingPhone, setSharingPhone] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [showAdminAuditConfirm, setShowAdminAuditConfirm] = useState(false);
  const [auditReason, setAuditReason] = useState('Official university administrative verification');

  const isAdmin = currentUserProfile?.role === 'ADMIN';
  const hasAal2 = aalLevel === 'aal2';

  useEffect(() => {
    // Reset contact reveal state on profile change or sheet open
    setContactDetails(null);
    setContactError(null);
    setHasRevealed(false);
  }, [profile?.id, isOpen]);

  if (!profile) return null;

  const handleRevealContact = async (customReason?: string) => {
    setContactLoading(true);
    setContactError(null);
    try {
      const reasonToPass = isAdmin ? (customReason?.trim() || auditReason.trim()) : undefined;
      const details = await getContactDetails(profile.id, reasonToPass);
      setContactDetails(details);
      setHasRevealed(true);
    } catch (err: unknown) {
      setContactDetails(null);
      setContactError(
        err instanceof Error
          ? err.message
          : 'Private contact details protected by mutual connection consent.'
      );
    } finally {
      setContactLoading(false);
    }
  };

  const handleToggleShare = async () => {
    const nextShareEmail = !sharingEmail;
    const nextSharePhone = !sharingPhone;
    setSharingEmail(nextShareEmail);
    setSharingPhone(nextSharePhone);
    try {
      await updateContactSharingConsent(profile.id, nextShareEmail, nextSharePhone);
    } catch (err) {
      console.warn('Failed to update consent:', err);
    }
  };

  const handleConfirmBlock = async () => {
    setBlocking(true);
    try {
      await onBlockUser(profile.id);
      setShowBlockConfirm(false);
      onClose();
    } finally {
      setBlocking(false);
    }
  };

  const isConnected = profile.connectionStatus === 'ACCEPTED';
  const isPendingSent = profile.connectionStatus === 'PENDING_SENT';
  const isSelf = profile.id === user?.id;
  const isStudentViewingAdmin = currentUserProfile?.role === 'STUDENT' && profile?.role === 'ADMIN';

  return (
    <>
      <Sheet open={isOpen} onOpenChange={open => !open && onClose()}>
        <SheetContent side="right" className="flex flex-col h-full bg-white sm:max-w-md md:max-w-lg lg:max-w-xl p-0">
          {/* Header Profile Identity */}
          <div className="bg-zinc-900 p-6 text-white relative flex-shrink-0">
            <div className="flex items-start gap-4 pr-8">
              <div className="w-16 h-16 rounded-full border-2 border-white/20 bg-white/10 overflow-hidden flex items-center justify-center flex-shrink-0">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={profile.full_name} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-xl font-bold font-heading text-white">
                    {profile.full_name.charAt(0)}
                  </div>
                )}
              </div>

              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-heading font-semibold text-white truncate">
                    {profile.full_name}
                  </h2>
                  <Badge
                    variant={
                      profile.role === 'ADMIN'
                        ? 'mono'
                        : profile.role === 'ALUMNI'
                        ? 'terracotta'
                        : 'secondary'
                    }
                    size="sm"
                  >
                    {profile.role}
                  </Badge>
                  {isAdmin && hasAal2 && (
                    <Badge variant="mono" size="sm" className="bg-emerald-950 text-emerald-300 border-emerald-800">
                      <KeyRound className="w-2.5 h-2.5 mr-1" />
                      Admin AAL2
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-zinc-300 font-sans line-clamp-2">
                  {profile.headline || 'JKLU CONNECT Platform Member'}
                </p>
                <p className="text-[11px] text-zinc-400 flex items-center gap-1 font-mono">
                  <Clock className="w-3 h-3 text-zinc-400" strokeWidth={1.75} />
                  {profile.timezone}
                </p>
              </div>
            </div>
          </div>

          {/* Sheet Scrollable Body */}
          <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm font-sans">
            {/* Bio / About */}
            {profile.bio && (
              <div className="p-4 rounded-xl bg-zinc-50 border border-zinc-200/80 space-y-1">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  About & Background
                </h4>
                <p className="text-zinc-700 leading-relaxed whitespace-pre-line text-xs">
                  {profile.bio}
                </p>
              </div>
            )}

            {/* Technical Skills */}
            {profile.skills && profile.skills.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
                  Technical Skills & Domains
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {profile.skills.map(s => (
                    <span
                      key={s.id}
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-zinc-100 text-zinc-800 border border-zinc-200/80"
                    >
                      {s.name} {s.domain ? `(${s.domain})` : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Contact Privacy Vault (Contract 12 & ADR-003) */}
            <div className="rounded-xl border border-zinc-200/90 p-4 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-md bg-orange-50 border border-orange-100 flex items-center justify-center text-[#D94E28]">
                    <Shield className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-zinc-900 tracking-tight">
                      Contact Privacy Vault
                    </h4>
                    <p className="text-[11px] text-zinc-500">
                      Protected by row-level privacy & consent policies
                    </p>
                  </div>
                </div>

                {hasRevealed && contactDetails ? (
                  <Badge variant="success" size="sm">
                    {contactDetails.access_granted_reason}
                  </Badge>
                ) : (
                  <Badge variant="default" size="sm" className="font-mono text-[10px]">
                    <Lock className="w-2.5 h-2.5 mr-1" />
                    Masked
                  </Badge>
                )}
              </div>

              {/* Default Masked State or Revealed State */}
              {!hasRevealed ? (
                <div className="space-y-3 pt-2">
                  <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-100 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-zinc-600">
                        <Mail className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                        Email:
                      </span>
                      <span className="font-mono text-zinc-400">••••••@jklu.edu.in</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-zinc-600">
                        <Phone className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                        Phone:
                      </span>
                      <span className="font-mono text-zinc-400">+91 ••••• •••••</span>
                    </div>
                  </div>

                  {contactError && (
                    <div className="p-2.5 rounded-md bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                      <Lock className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                      <span>{contactError}</span>
                    </div>
                  )}

                  {!isSelf && (
                    <div className="pt-1 space-y-2">
                      {isAdmin && !hasAal2 && (
                        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2 font-sans">
                          <KeyRound className="w-4 h-4 text-amber-700 shrink-0" strokeWidth={1.75} />
                          <span>AAL2 MFA Elevation Required: Administrator privilege requires active AAL2 multi-factor session.</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <p className="text-[11px] text-zinc-500 max-w-[240px]">
                          {isAdmin
                            ? 'Admin inspection is recorded to immutable audit log.'
                            : 'Requires bilateral peer connection & explicit consent.'}
                        </p>
                        {isAdmin && !hasAal2 ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled
                            className="text-xs border-amber-300 text-amber-800 opacity-60"
                          >
                            <Lock className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                            MFA Required
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            isLoading={contactLoading}
                            onClick={() => {
                              if (isAdmin) {
                                setShowAdminAuditConfirm(true);
                              } else {
                                handleRevealContact();
                              }
                            }}
                            className="text-xs border-zinc-200 hover:bg-zinc-100"
                          >
                            <Eye className="w-3.5 h-3.5 mr-1.5 text-zinc-500" strokeWidth={1.75} />
                            Reveal Contact (Audited)
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : contactDetails ? (
                <div className="space-y-3 pt-2">
                  <div className="p-3 rounded-lg bg-emerald-50/50 border border-emerald-200/80 space-y-2 text-xs">
                    {contactDetails.email ? (
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-zinc-700 font-medium">
                          <Mail className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                          Email:
                        </span>
                        <strong className="font-mono text-zinc-900">{contactDetails.email}</strong>
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500 italic">Email not shared by member</p>
                    )}
                    {contactDetails.phone_number ? (
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-zinc-700 font-medium">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" strokeWidth={1.75} />
                          Phone:
                        </span>
                        <strong className="font-mono text-zinc-900">{contactDetails.phone_number}</strong>
                      </div>
                    ) : (
                      <p className="text-[11px] text-zinc-500 italic">Phone not shared by member</p>
                    )}
                  </div>

                  {isConnected && (
                    <div className="pt-2 flex items-center justify-between border-t border-zinc-100">
                      <span className="text-[11px] text-zinc-600">
                        Your contact sharing with {profile.full_name}:
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleToggleShare}
                        className="text-xs"
                      >
                        {sharingEmail ? 'Revoke Sharing' : 'Grant Sharing'}
                      </Button>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Social Links */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 border border-zinc-200 transition-colors"
                >
                  <Linkedin className="w-3.5 h-3.5 text-sky-700" strokeWidth={1.75} />
                  LinkedIn
                </a>
              )}
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 border border-zinc-200 transition-colors"
                >
                  <Github className="w-3.5 h-3.5" strokeWidth={1.75} />
                  GitHub
                </a>
              )}
              {profile.portfolio_url && (
                <a
                  href={profile.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70 border border-zinc-200 transition-colors"
                >
                  <Globe className="w-3.5 h-3.5 text-emerald-700" strokeWidth={1.75} />
                  Portfolio
                </a>
              )}
            </div>
          </div>

          {/* Sheet Footer Actions */}
          <div className="p-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-3 flex-shrink-0">
            <div>
              {!isSelf && (
                <button
                  type="button"
                  onClick={() => setShowBlockConfirm(true)}
                  className="text-xs text-red-600 hover:text-red-800 font-medium inline-flex items-center gap-1 transition-colors"
                >
                  <ShieldAlert className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Block Member
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={onClose}>
                Close
              </Button>
              {!isSelf && (
                <>
                  {isConnected ? (
                    <Button variant="outline" size="sm" disabled className="text-emerald-700 border-emerald-300 bg-emerald-50">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                      Connected
                    </Button>
                  ) : isPendingSent ? (
                    <Button variant="outline" size="sm" disabled>
                      Request Pending
                    </Button>
                  ) : isStudentViewingAdmin ? (
                    <span className="text-xs text-zinc-500 font-sans italic bg-zinc-100 px-3 py-1.5 rounded-md border border-zinc-200">
                      Students cannot connect with Administrators
                    </span>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        onClose();
                        onConnectClick(profile);
                      }}
                    >
                      Connect
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Block Confirmation Dialog */}
      <Dialog open={showBlockConfirm} onOpenChange={setShowBlockConfirm}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-2">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center">Block {profile.full_name}?</DialogTitle>
            <DialogDescription className="text-center text-xs">
              Blocking bidirectionally hides profiles from directory discovery and prevents mentorship or messaging interactions.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={blocking}
              onClick={() => setShowBlockConfirm(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={blocking}
              isLoading={blocking}
              onClick={handleConfirmBlock}
            >
              Confirm Block
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Privileged Audit Confirmation Dialog */}
      <Dialog open={showAdminAuditConfirm} onOpenChange={setShowAdminAuditConfirm}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="w-10 h-10 rounded-full bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto mb-2">
              <Shield className="w-5 h-5 text-amber-700" strokeWidth={1.75} />
            </div>
            <DialogTitle className="text-center font-heading">Privileged Contact Inspection (AAL2)</DialogTitle>
            <DialogDescription className="text-center text-xs font-sans text-zinc-500">
              Inspecting private contact details for <strong className="text-zinc-900">{profile.full_name}</strong> requires an explicit administrative justification.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs font-sans">
            <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200/80 space-y-1">
              <div className="text-[11px] font-semibold text-zinc-700 uppercase font-mono">
                Audit Governance Policy
              </div>
              <p className="text-[11px] text-zinc-600 leading-relaxed">
                This inspection is audited under PRD Contract #12. Access will be permanently recorded in <code className="font-mono bg-white px-1 py-0.5 rounded border border-zinc-200">public.administrative_audit_logs</code> for actor <strong className="font-mono">{user?.email}</strong>.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-zinc-700 uppercase font-mono">
                Audit Justification Reason *
              </label>
              <input
                type="text"
                value={auditReason}
                onChange={e => setAuditReason(e.target.value)}
                placeholder="e.g. Official university verification / Academic safety inquiry"
                className="w-full px-3 py-2 text-xs border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28]"
                required
              />
            </div>
          </div>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAdminAuditConfirm(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              isLoading={contactLoading}
              disabled={!auditReason.trim() || contactLoading}
              onClick={async () => {
                const currentReason = auditReason.trim();
                setShowAdminAuditConfirm(false);
                await handleRevealContact(currentReason);
              }}
              className="text-xs"
            >
              Confirm & Reveal Contact
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default ProfileDetailModal;
