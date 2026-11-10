import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { GlobalNetworkGlobe } from '../../components/globe/GlobalNetworkGlobe';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { 
  Users, 
  CalendarCheck, 
  Briefcase, 
  GraduationCap, 
  ShieldCheck, 
  Sparkles,
  ArrowRight,
  Globe,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

export const LandingPage: React.FC = () => {
  const [verifiedAlumniRatio, setVerifiedAlumniRatio] = useState<string>('100%');

  useEffect(() => {
    async function loadStats() {
      try {
        const { data: alumni } = await supabase
          .from('users')
          .select('id, account_status')
          .eq('role', 'ALUMNI');

        if (alumni && alumni.length > 0) {
          const verifiedCount = alumni.filter(a => a.account_status === 'ACTIVE').length;
          const pct = Math.round((verifiedCount / alumni.length) * 100);
          setVerifiedAlumniRatio(`${pct}%`);
        }
      } catch {
        // Graceful default
      }
    }
    loadStats();
  }, []);
  return (
    <div className="flex flex-col gap-16 md:gap-24 pb-16 font-sans">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FAF8F5] via-[#F7F4EE] to-[#FAF8F5] border-b border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: Copy & CTAs */}
            <div className="lg:col-span-6 flex flex-col gap-6 text-left z-10">
              <div className="inline-flex items-center gap-2">
                <Badge variant="terracotta" size="sm">
                  <Sparkles className="w-3.5 h-3.5 mr-1" strokeWidth={1.75} />
                  Alumni & Student Network
                </Badge>
                <Badge variant="secondary" size="sm">
                  JK Lakshmipat University, Jaipur
                </Badge>
              </div>

              <h1 className="font-heading font-bold text-4xl sm:text-5xl lg:text-6xl text-zinc-900 tracking-tight leading-[1.12]">
                Connect. Mentor. <br className="hidden sm:inline" />
                <span className="text-[#D94E28]">
                  Elevate Together.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 max-w-xl leading-relaxed font-sans">
                The institutional collaboration ecosystem linking JKLU students, distinguished alumni mentors, and global industry opportunities across our three institutes.
              </p>

              {/* Clean Two-Action CTAs + Subtle Sign-in */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
                <Link to="/signup">
                  <Button variant="primary" size="lg" className="shadow-tactile-primary group w-full sm:w-auto">
                    Join Network
                    <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" strokeWidth={1.75} />
                  </Button>
                </Link>
                <a href="#community-preview" className="w-full sm:w-auto">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    Explore Community
                  </Button>
                </a>
              </div>

              <div className="text-xs text-zinc-500 font-sans pt-0.5">
                Already a member?{' '}
                <Link to="/login" className="text-[#D94E28] font-semibold hover:underline">
                  Sign in to your account
                </Link>
              </div>

              {/* Trust Indicators — Redesigned Equal-Width Balanced KPI Blocks (Priority 4) */}
              <div className="pt-6 sm:pt-8 border-t border-zinc-200/80">
                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200/80 text-left">
                  <div className="py-2.5 sm:py-0 sm:pr-5 first:pl-0 flex flex-col justify-between">
                    <div className="text-2xl sm:text-3xl font-heading font-extrabold text-[#D94E28] tracking-tight leading-none whitespace-nowrap">
                      {verifiedAlumniRatio}
                    </div>
                    <div className="text-xs text-zinc-600 font-semibold font-sans mt-2 leading-snug">
                      Verified Alumni
                    </div>
                    <div className="text-[11px] text-zinc-400 font-sans mt-0.5">
                      Degree-verified mentors
                    </div>
                  </div>

                  <div className="py-2.5 sm:py-0 sm:px-5 flex flex-col justify-between">
                    <div className="text-2xl sm:text-3xl font-heading font-extrabold text-[#0036A1] tracking-tight leading-none whitespace-nowrap">
                      3 Institutes
                    </div>
                    <div className="text-xs text-zinc-600 font-semibold font-sans mt-2 leading-snug whitespace-nowrap">
                      IET • IM • IOD
                    </div>
                    <div className="text-[11px] text-zinc-400 font-sans mt-0.5">
                      Engineering, Mgmt & Design
                    </div>
                  </div>

                  <div className="py-2.5 sm:py-0 sm:pl-5 last:pr-0 flex flex-col justify-between">
                    <div className="text-2xl sm:text-3xl font-heading font-extrabold text-zinc-900 tracking-tight leading-none whitespace-nowrap">
                      Global
                    </div>
                    <div className="text-xs text-zinc-600 font-semibold font-sans mt-2 leading-snug">
                      Alumni Network
                    </div>
                    <div className="text-[11px] text-zinc-400 font-sans mt-0.5">
                      7 Domestic & Global Hubs
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Three.js Earth Globe (Clean, immersive, uncluttered composition) */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center relative w-full mt-6 lg:mt-0">
              {/* Unenclosed 3D Earth Composition with Bottom Clearance */}
              <div className="w-full relative flex items-center justify-center py-2">
                <GlobalNetworkGlobe className="w-full" />
              </div>
              
              <p className="text-center text-xs text-zinc-400 mt-2 font-sans tracking-wide">
                Interactive 3D Globe • Drag to rotate & inspect
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <Badge variant="mono" size="sm" className="mb-3">
            Core Capabilities
          </Badge>
          <h2 className="text-3xl font-heading font-bold text-zinc-900 tracking-tight">
            Built for Academic & Professional Success
          </h2>
          <p className="text-zinc-600 mt-3 text-base font-sans">
            Every feature is tailored to bridge the transition from classroom learning to industry impact.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card hover variant="default" className="flex flex-col bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-[#D94E28]/10 text-[#D94E28] flex items-center justify-center mb-3">
                <Users className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <CardTitle>Verified Directory</CardTitle>
              <CardDescription>
                Search alumni by graduation year, engineering branch, industry domain, and current employer.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-2">
              <a href="#community-preview" className="text-sm font-semibold text-[#D94E28] hover:underline inline-flex items-center">
                Preview Institutes <ArrowRight className="w-3.5 h-3.5 ml-1" strokeWidth={1.75} />
              </a>
            </CardContent>
          </Card>

          <Card hover variant="default" className="flex flex-col bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-[#0036A1]/10 text-[#0036A1] flex items-center justify-center mb-3">
                <CalendarCheck className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <CardTitle>1-on-1 Mentorship</CardTitle>
              <CardDescription>
                Structured 45-minute video mentorship sessions with automated double-booking prevention.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-2">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider font-mono">
                15-Min Buffer Guard
              </span>
            </CardContent>
          </Card>

          <Card hover variant="default" className="flex flex-col bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-[#994073]/10 text-[#994073] flex items-center justify-center mb-3">
                <Briefcase className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <CardTitle>Career Opportunities</CardTitle>
              <CardDescription>
                Exclusive internships, referrals, and entry-level positions posted directly by university alumni.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-2">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider font-mono">
                Alumni-Referred
              </span>
            </CardContent>
          </Card>

          <Card hover variant="default" className="flex flex-col bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
                <ShieldCheck className="w-6 h-6" strokeWidth={1.75} />
              </div>
              <CardTitle>Security & Privacy</CardTitle>
              <CardDescription>
                Strict consent-first directory visibility, Row-Level Security, and verified institutional identity.
              </CardDescription>
            </CardHeader>
            <CardContent className="mt-auto pt-2">
              <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider font-mono">
                Consent-Enforced
              </span>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Genuine Public Community Preview Section (Accessible without sign-in wall) */}
      <section id="community-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full scroll-mt-20">
        <div className="rounded-2xl bg-white border border-zinc-200/80 p-8 sm:p-10 shadow-sm space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-zinc-100 pb-6">
            <div>
              <Badge variant="terracotta" size="sm" className="mb-2">
                Public Community Overview
              </Badge>
              <h2 className="text-2xl sm:text-3xl font-heading font-bold text-zinc-900 tracking-tight">
                Explore the JKLU Network Ecosystem
              </h2>
              <p className="text-sm text-zinc-600 max-w-2xl mt-1">
                A public window into student and alumni collaboration across the university&apos;s three distinguished institutes.
              </p>
            </div>
            <Link to="/signup">
              <Button variant="primary" size="sm" className="shadow-tactile-primary text-xs">
                Join Network Now
              </Button>
            </Link>
          </div>

          {/* Three Institutes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#0036A1] bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                  IET
                </span>
                <span className="text-[11px] text-zinc-400 font-mono">Engineering & Technology</span>
              </div>
              <h3 className="font-heading font-bold text-base text-zinc-900">
                Institute of Engineering & Technology
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Specialized in Computer Science, Systems Architecture, Artificial Intelligence, Machine Learning, and Cloud Infrastructure.
              </p>
              <div className="pt-2 text-[11px] text-zinc-500 font-mono">
                Focus: EVM, Cloud Native, Scalable Architecture
              </div>
            </div>

            <div className="p-5 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#D94E28] bg-orange-50 px-2 py-0.5 rounded border border-orange-200">
                  IM
                </span>
                <span className="text-[11px] text-zinc-400 font-mono">Management</span>
              </div>
              <h3 className="font-heading font-bold text-base text-zinc-900">
                Institute of Management
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Venture Strategy, Analytics, Product Management, and Global Business Development connecting leaders to industry.
              </p>
              <div className="pt-2 text-[11px] text-zinc-500 font-mono">
                Focus: Strategic Growth, Product Leadership, Finance
              </div>
            </div>

            <div className="p-5 rounded-xl border border-zinc-200 bg-zinc-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#994073] bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                  IOD
                </span>
                <span className="text-[11px] text-zinc-400 font-mono">Design</span>
              </div>
              <h3 className="font-heading font-bold text-base text-zinc-900">
                Institute of Design
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Product Design, Interaction Architecture, User Experience, Spatial Research, and Visual Communication.
              </p>
              <div className="pt-2 text-[11px] text-zinc-500 font-mono">
                Focus: Design Systems, Spatial UX, Heuristics
              </div>
            </div>
          </div>

          {/* Regional Hubs & Professional Network */}
          <div className="p-5 rounded-xl bg-[#FAF8F5] border border-orange-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-zinc-900">
                <Globe className="w-4 h-4 text-[#D94E28]" strokeWidth={1.75} />
                Global Alumni Network
              </div>
              <p className="text-xs text-zinc-600">
                Connecting JKLU graduates and students across industry domains, research labs, and emerging technologies.
              </p>
            </div>
            <Link to="/login" className="flex-shrink-0">
              <Button variant="outline" size="sm" className="text-xs">
                Sign in to view directory
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* University Community Platform Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="rounded-2xl bg-zinc-900 text-white p-8 md:p-10 shadow-lg border border-zinc-800">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-8 space-y-3">
              <div className="inline-flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-[#D94E28]" strokeWidth={1.75} />
                <span className="text-xs font-mono tracking-wider uppercase text-[#D94E28] font-semibold">
                  JKLU Student & Alumni Community
                </span>
              </div>
              <h3 className="text-2xl font-heading font-bold text-white">
                Join the JKLU Global Alumni Network
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed max-w-2xl font-sans">
                Connecting students, faculty, and alumni across technology, management, and design disciplines.
                Get mentored by industry leaders, discover vetted career opportunities, and collaborate with fellow JKLU graduates worldwide.
              </p>
            </div>
            <div className="md:col-span-4 flex flex-col sm:flex-row md:flex-col gap-3 justify-center items-start md:items-end">
              <Link to="/signup" className="w-full sm:w-auto">
                <Button variant="primary" size="md" className="w-full shadow-tactile-primary">
                  <ArrowRight className="w-4 h-4 mr-2" strokeWidth={1.75} />
                  Join Network
                </Button>
              </Link>
              <Link to="/login" className="w-full sm:w-auto">
                <Button variant="outline" size="md" className="w-full text-zinc-200 border-zinc-700 hover:bg-zinc-800">
                  Member Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
