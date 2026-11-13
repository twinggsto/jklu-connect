import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import {
  Compass,
  Calendar,
  Inbox,
  Clock,
} from 'lucide-react';
import { MentorDiscovery } from '../mentorship/MentorDiscovery';
import { SessionsManager } from '../mentorship/SessionsManager';
import { MentorshipRequestsManager } from '../mentorship/MentorshipRequestsManager';
import { AvailabilityEditor } from '../mentorship/AvailabilityEditor';
import { AdminMentorshipOversight } from '../admin/AdminMentorshipOversight';
import { useAuth } from '../../hooks/useAuth';

export const SessionsRouteShell: React.FC = () => {
  const { profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAdmin = profile?.role === 'ADMIN';
  const isAlumni = profile?.role === 'ALUMNI';

  const validSection = (t: string | null): t is 'discovery' | 'sessions' | 'requests' | 'availability' =>
    t === 'discovery' || t === 'sessions' || t === 'requests' || t === 'availability';

  const initialTab = searchParams.get('tab');
  const [activeSection, setActiveSectionState] = useState<'discovery' | 'sessions' | 'requests' | 'availability'>(
    validSection(initialTab) ? initialTab : 'sessions'
  );

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (validSection(paramTab)) {
      if (paramTab === 'discovery' && isAlumni) return;
      if (paramTab === 'availability' && !isAlumni) return;
      setActiveSectionState(paramTab);
    }
  }, [searchParams, isAlumni]);

  const setActiveSection = (section: 'discovery' | 'sessions' | 'requests' | 'availability') => {
    setActiveSectionState(section);
    setSearchParams({ tab: section }, { replace: true });
  };

  // If Admin views mentorship, render read-only governance oversight
  if (isAdmin) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AdminMentorshipOversight />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" size="sm">Mentorship</Badge>
            <Badge variant="terracotta" size="sm">15-Min Buffer Guard</Badge>
          </div>
          <h1 className="text-3xl font-heading font-bold text-zinc-900 tracking-tight">
            Mentorship & Scheduling Hub
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 font-sans mt-1">
            Discover mentors, request 1-on-1 guidance, schedule buffered 45-minute video sessions, and manage calendar availability.
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex border-b border-zinc-200 gap-2 sm:gap-6 overflow-x-auto pb-px scrollbar-none font-sans">
        <button
          type="button"
          onClick={() => setActiveSection('sessions')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeSection === 'sessions'
              ? 'border-[#D94E28] text-[#D94E28]'
              : 'border-transparent text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Calendar className="w-4 h-4" strokeWidth={1.75} />
          <span>My Sessions</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('requests')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeSection === 'requests'
              ? 'border-[#D94E28] text-[#D94E28]'
              : 'border-transparent text-zinc-500 hover:text-zinc-800'
          }`}
        >
          <Inbox className="w-4 h-4" strokeWidth={1.75} />
          <span>{isAlumni ? 'Incoming Mentorship Requests' : 'My Requests'}</span>
        </button>

        {!isAlumni && (
          <button
            type="button"
            onClick={() => setActiveSection('discovery')}
            className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
              activeSection === 'discovery'
                ? 'border-[#D94E28] text-[#D94E28]'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Compass className="w-4 h-4" strokeWidth={1.75} />
            <span>Discover Mentors</span>
          </button>
        )}

        {isAlumni && (
          <button
            type="button"
            onClick={() => setActiveSection('availability')}
            className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
              activeSection === 'availability'
                ? 'border-[#D94E28] text-[#D94E28]'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Clock className="w-4 h-4" strokeWidth={1.75} />
            <span>Manage Availability & Topics</span>
          </button>
        )}
      </div>

      {/* Render Active Section */}
      <div>
        {activeSection === 'sessions' && <SessionsManager />}
        {activeSection === 'requests' && <MentorshipRequestsManager />}
        {activeSection === 'discovery' && !isAlumni && <MentorDiscovery />}
        {activeSection === 'availability' && isAlumni && <AvailabilityEditor />}
      </div>
    </div>
  );
};

export default SessionsRouteShell;
