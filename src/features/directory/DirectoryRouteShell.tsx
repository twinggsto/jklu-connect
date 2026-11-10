import React, { useState } from 'react';
import { Users, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { useDirectory } from '../../hooks/useDirectory';
import { DirectoryFilterBar } from './DirectoryFilterBar';
import { MentorCard } from './MentorCard';
import { ProfileDetailModal } from './ProfileDetailModal';
import { SendConnectionModal } from '../networking/SendConnectionModal';
import type { DirectoryProfile } from '../../types/networking';

export const DirectoryRouteShell: React.FC = () => {
  const {
    profiles,
    loading,
    error,
    loadProfiles,
    sendConnectionRequest,
    blockUser,
    getContactDetails,
    updateContactSharingConsent,
    resolveAvatarUrl,
  } = useDirectory();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'STUDENT' | 'ALUMNI'>('ALL');
  const [skillFilter, setSkillFilter] = useState('');

  // Modals state
  const [selectedProfile, setSelectedProfile] = useState<DirectoryProfile | null>(null);
  const [connectModalProfile, setConnectModalProfile] = useState<DirectoryProfile | null>(null);
  const [modalAvatarUrl, setModalAvatarUrl] = useState<string | null>(null);

  const handleFilterUpdate = (newSearch: string, newRole: string, newSkill: string) => {
    loadProfiles({
      searchQuery: newSearch,
      roleFilter: newRole,
      skillFilter: newSkill,
    });
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    handleFilterUpdate(q, roleFilter, skillFilter);
  };

  const handleRoleChange = (r: 'ALL' | 'STUDENT' | 'ALUMNI') => {
    setRoleFilter(r);
    handleFilterUpdate(searchQuery, r, skillFilter);
  };

  const handleSkillChange = (s: string) => {
    setSkillFilter(s);
    handleFilterUpdate(searchQuery, roleFilter, s);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('ALL');
    setSkillFilter('');
    loadProfiles({});
  };

  const handleOpenDetailModal = async (p: DirectoryProfile) => {
    setSelectedProfile(p);
    if (p.avatar_storage_path) {
      const url = await resolveAvatarUrl(p.avatar_storage_path);
      setModalAvatarUrl(url);
    } else {
      setModalAvatarUrl(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-zinc-200/80 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="terracotta" size="sm">Directory Discovery</Badge>
            <Badge variant="default" size="sm">Consent-Enforced</Badge>
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-bold text-zinc-900 tracking-tight">
            JKLU Alumni & Student Directory
          </h1>
          <p className="text-sm text-zinc-500 mt-1 font-sans">
            Discover verified students and alumni of JK Lakshmipat University across global industries.
          </p>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <DirectoryFilterBar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        roleFilter={roleFilter}
        onRoleChange={handleRoleChange}
        skillFilter={skillFilter}
        onSkillChange={handleSkillChange}
        onReset={handleResetFilters}
        totalResults={profiles.length}
      />

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      {/* Profile Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <Skeleton className="w-12 h-12 rounded-full" />
                <Skeleton className="w-16 h-5 rounded-md" />
              </div>
              <div className="space-y-2">
                <Skeleton className="w-3/4 h-5 rounded" />
                <Skeleton className="w-full h-4 rounded" />
              </div>
              <Skeleton className="w-full h-10 rounded-lg" />
              <div className="flex gap-2">
                <Skeleton className="w-1/2 h-8 rounded-md" />
                <Skeleton className="w-1/2 h-8 rounded-md" />
              </div>
            </Card>
          ))}
        </div>
      ) : profiles.length === 0 ? (
        <Card variant="flat" className="py-16 text-center border border-zinc-200/80 bg-white">
          <CardContent className="flex flex-col items-center justify-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-zinc-100 flex items-center justify-center text-zinc-400">
              <Users className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <h3 className="text-base font-semibold text-zinc-800 font-heading">No Matching Profiles Found</h3>
            <p className="text-xs text-zinc-500 max-w-sm font-sans">
              No active profiles matched your current search parameters, or members have not opted in to directory visibility.
            </p>
            <Button
              type="button"
              variant="link"
              onClick={handleResetFilters}
              className="text-xs text-[#D94E28] font-medium pt-2"
            >
              Reset all filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {profiles.map((p, idx) => (
            <div
              key={p.id}
              className="motion-safe:animate-fade-up"
              style={{ animationDelay: `${Math.min(idx * 40, 240)}ms` }}
            >
              <MentorCard
                profile={p}
                onViewProfile={handleOpenDetailModal}
                onConnectClick={target => setConnectModalProfile(target)}
                resolveAvatarUrl={resolveAvatarUrl}
              />
            </div>
          ))}
        </div>
      )}

      {/* Profile Detail Right-Side Sheet */}
      <ProfileDetailModal
        profile={selectedProfile}
        isOpen={!!selectedProfile}
        onClose={() => setSelectedProfile(null)}
        onConnectClick={target => setConnectModalProfile(target)}
        onBlockUser={blockUser}
        getContactDetails={getContactDetails}
        updateContactSharingConsent={updateContactSharingConsent}
        avatarUrl={modalAvatarUrl}
      />

      {/* Send Connection Request Modal */}
      <SendConnectionModal
        isOpen={!!connectModalProfile}
        recipientName={connectModalProfile?.full_name || ''}
        recipientRole={connectModalProfile?.role || ''}
        onSend={async note => {
          if (connectModalProfile) {
            await sendConnectionRequest(connectModalProfile.id, note);
          }
        }}
        onCancel={() => setConnectModalProfile(null)}
      />
    </div>
  );
};

export default DirectoryRouteShell;
