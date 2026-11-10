import React, { useState, useEffect } from 'react';
import { Search, Users, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface DirectoryFilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  roleFilter: 'ALL' | 'STUDENT' | 'ALUMNI';
  onRoleChange: (r: 'ALL' | 'STUDENT' | 'ALUMNI') => void;
  skillFilter: string;
  onSkillChange: (s: string) => void;
  onReset: () => void;
  totalResults: number;
}

interface DomainOption {
  id: string;
  name: string;
  institute_code: string | null;
}

// Canonical 21 Domains Grouped by Academic Institute (IET: 8, IM: 7, IOD: 6)
const CANONICAL_DOMAINS: { name: string; institute: 'IET' | 'IM' | 'IOD' }[] = [
  // IET — Institute of Engineering & Technology (8 domains)
  { name: 'Backend Development', institute: 'IET' },
  { name: 'Frontend Development', institute: 'IET' },
  { name: 'AI and Machine Learning', institute: 'IET' },
  { name: 'Cloud and DevOps', institute: 'IET' },
  { name: 'Cybersecurity and Systems', institute: 'IET' },
  { name: 'Mobile App Engineering', institute: 'IET' },
  { name: 'Blockchain and Web3', institute: 'IET' },
  { name: 'Data Engineering and Analytics', institute: 'IET' },
  // IM — Institute of Management (7 domains)
  { name: 'Product Strategy and Management', institute: 'IM' },
  { name: 'Financial Modeling and Fintech', institute: 'IM' },
  { name: 'Digital Marketing and Growth', institute: 'IM' },
  { name: 'Supply Chain and Operations', institute: 'IM' },
  { name: 'Business Analytics and BI', institute: 'IM' },
  { name: 'Human Capital and Talent', institute: 'IM' },
  { name: 'Venture Capital and Entrepreneurship', institute: 'IM' },
  // IOD — Institute of Design (6 domains)
  { name: 'UI/UX and Interaction Design', institute: 'IOD' },
  { name: 'Design Systems and Architecture', institute: 'IOD' },
  { name: 'Industrial and Product Design', institute: 'IOD' },
  { name: 'Visual Communication and Branding', institute: 'IOD' },
  { name: 'Spatial and Exhibition Design', institute: 'IOD' },
  { name: 'Motion Graphics and Animation', institute: 'IOD' },
];

export const DirectoryFilterBar: React.FC<DirectoryFilterBarProps> = ({
  searchQuery,
  onSearchChange,
  roleFilter,
  onRoleChange,
  skillFilter,
  onSkillChange,
  onReset,
  totalResults,
}) => {
  const [domains, setDomains] = useState<DomainOption[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadDomains() {
      try {
        const { data } = await (supabase.from('domains') as any)
          .select('id, name, institute_code')
          .in('institute_code', ['IET', 'IM', 'IOD'])
          .order('name');

        if (isMounted && data && data.length > 0) {
          setDomains(data as DomainOption[]);
        } else if (isMounted) {
          setDomains(
            CANONICAL_DOMAINS.map((d, i) => ({
              id: `fallback-${i}`,
              name: d.name,
              institute_code: d.institute,
            }))
          );
        }
      } catch {
        if (isMounted) {
          setDomains(
            CANONICAL_DOMAINS.map((d, i) => ({
              id: `fallback-${i}`,
              name: d.name,
              institute_code: d.institute,
            }))
          );
        }
      }
    }

    loadDomains();
    return () => {
      isMounted = false;
    };
  }, []);

  const hasActiveFilters = searchQuery !== '' || roleFilter !== 'ALL' || skillFilter !== '';

  const effectiveDomains = domains.length > 0
    ? domains.filter(d => ['IET', 'IM', 'IOD'].includes(d.institute_code || ''))
    : CANONICAL_DOMAINS.map((d, i) => ({
        id: `def-${i}`,
        name: d.name,
        institute_code: d.institute,
      }));

  const ietDomains = effectiveDomains.filter(d => d.institute_code === 'IET');
  const imDomains = effectiveDomains.filter(d => d.institute_code === 'IM');
  const iodDomains = effectiveDomains.filter(d => d.institute_code === 'IOD');

  return (
    <div className="bg-white p-4 rounded-xl border border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3">
      {/* Command Search Row */}
      <div className="flex flex-col md:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-zinc-400" strokeWidth={1.75} />
          <input
            type="text"
            value={searchQuery}
            onChange={e => onSearchChange(e.target.value)}
            placeholder="Search directory by name, headline, bio, or domain expertise..."
            className="w-full pl-10 pr-9 py-2 text-sm text-zinc-900 border border-zinc-300 rounded-lg placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-2.5 text-zinc-400 hover:text-zinc-600 p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Role Segmented Filter */}
        <div className="flex items-center bg-zinc-100 p-1 rounded-lg w-full md:w-auto">
          <button
            type="button"
            onClick={() => onRoleChange('ALL')}
            className={`flex-1 md:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              roleFilter === 'ALL'
                ? 'bg-white text-zinc-900 shadow-sm font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            All Members
          </button>
          <button
            type="button"
            onClick={() => onRoleChange('ALUMNI')}
            className={`flex-1 md:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              roleFilter === 'ALUMNI'
                ? 'bg-white text-[#D94E28] shadow-sm font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Alumni
          </button>
          <button
            type="button"
            onClick={() => onRoleChange('STUDENT')}
            className={`flex-1 md:flex-initial px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              roleFilter === 'STUDENT'
                ? 'bg-white text-sky-700 shadow-sm font-semibold'
                : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Students
          </button>
        </div>

        {/* Domain Taxonomy Dropdown */}
        <div className="w-full md:w-64">
          <select
            value={skillFilter}
            onChange={e => onSkillChange(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] bg-white text-zinc-800 transition-colors"
          >
            <option value="">All Technical Domains</option>
            {ietDomains.length > 0 && (
              <optgroup label="IET — Engineering & Technology">
                {ietDomains.map(d => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            )}
            {imDomains.length > 0 && (
              <optgroup label="IM — Institute of Management">
                {imDomains.map(d => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            )}
            {iodDomains.length > 0 && (
              <optgroup label="IOD — Institute of Design">
                {iodDomains.map(d => (
                  <option key={d.id} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      </div>

      {/* Meta Filter State Row */}
      <div className="flex items-center justify-between text-xs text-zinc-500 pt-1 border-t border-zinc-100">
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
          <span>
            Showing <strong className="text-zinc-900 font-semibold">{totalResults}</strong> verified member{totalResults === 1 ? '' : 's'}
          </span>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="text-[#D94E28] hover:underline font-medium flex items-center gap-1 transition-colors"
          >
            <X className="w-3 h-3" strokeWidth={2} />
            Reset filters
          </button>
        )}
      </div>
    </div>
  );
};

export default DirectoryFilterBar;
