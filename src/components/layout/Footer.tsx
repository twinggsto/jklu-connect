import React from 'react';
import { Link } from 'react-router-dom';
import { PlaceholderLogo } from '@/components/ui/PlaceholderLogo';
import { ExternalLink } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

export const Footer: React.FC = () => {
  const { profile } = useAuth();
  const role = profile?.role;

  return (
    <footer className="border-t border-zinc-200/80 bg-white text-zinc-600 font-sans">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Identity & Overview */}
          <div className="md:col-span-2 space-y-4">
            <PlaceholderLogo size="md" />
            <p className="text-sm leading-relaxed max-w-md text-zinc-600 font-sans">
              JKLU CONNECT is an academic networking, mentorship, and career collaboration
              platform connecting current students, alumni, and university administration into a trusted institutional ecosystem.
            </p>
            <div className="text-xs text-zinc-400 font-sans">
              JK Lakshmipat University, Near Mahindra SEZ, Ajmer Road, Jaipur, Rajasthan 302026
            </div>
          </div>

          {/* Col 2: Role-Aware Platform Navigation Links (Priority 3) */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 font-heading">
              {role === 'ADMIN' ? 'Governance Modules' : 'Platform Modules'}
            </h3>
            <ul className="mt-4 space-y-2 text-sm font-sans">
              {role === 'ADMIN' && (
                <>
                  <li>
                    <Link to="/admin?tab=overview" className="hover:text-[#994073] transition-colors">
                      Platform Overview
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin?tab=users" className="hover:text-[#994073] transition-colors">
                      User Management
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin?tab=verifications" className="hover:text-[#994073] transition-colors">
                      Alumni Verifications
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin?tab=moderation" className="hover:text-[#994073] transition-colors">
                      Opportunity Moderation
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin?tab=roster" className="hover:text-[#994073] transition-colors">
                      Institutional Roster
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin?tab=mentorship" className="hover:text-[#994073] transition-colors">
                      Mentorship Oversight
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin?tab=audit" className="hover:text-[#994073] transition-colors">
                      Audit Trail
                    </Link>
                  </li>
                </>
              )}

              {role === 'ALUMNI' && (
                <>
                  <li>
                    <Link to="/dashboard" className="hover:text-[#D94E28] transition-colors">
                      Alumni Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/requests" className="hover:text-[#D94E28] transition-colors">
                      Incoming Mentorship Requests
                    </Link>
                  </li>
                  <li>
                    <Link to="/sessions?tab=availability" className="hover:text-[#D94E28] transition-colors">
                      Manage Availability
                    </Link>
                  </li>
                  <li>
                    <Link to="/sessions" className="hover:text-[#D94E28] transition-colors">
                      My Sessions
                    </Link>
                  </li>
                  <li>
                    <Link to="/directory" className="hover:text-[#D94E28] transition-colors">
                      Directory
                    </Link>
                  </li>
                  <li>
                    <Link to="/careers" className="hover:text-[#D94E28] transition-colors">
                      Careers & Referrals
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile" className="hover:text-[#D94E28] transition-colors">
                      My Profile
                    </Link>
                  </li>
                </>
              )}

              {role === 'STUDENT' && (
                <>
                  <li>
                    <Link to="/dashboard" className="hover:text-[#D94E28] transition-colors">
                      Student Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/directory" className="hover:text-[#D94E28] transition-colors">
                      Browse Mentors
                    </Link>
                  </li>
                  <li>
                    <Link to="/directory" className="hover:text-[#D94E28] transition-colors">
                      Directory
                    </Link>
                  </li>
                  <li>
                    <Link to="/careers" className="hover:text-[#D94E28] transition-colors">
                      Career Opportunities
                    </Link>
                  </li>
                  <li>
                    <Link to="/requests" className="hover:text-[#D94E28] transition-colors">
                      My Requests
                    </Link>
                  </li>
                  <li>
                    <Link to="/careers?tab=applications" className="hover:text-[#D94E28] transition-colors">
                      My Applications
                    </Link>
                  </li>
                  <li>
                    <Link to="/profile" className="hover:text-[#D94E28] transition-colors">
                      My Profile
                    </Link>
                  </li>
                </>
              )}

              {!role && (
                <>
                  <li>
                    <Link to="/" className="hover:text-[#D94E28] transition-colors">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-[#D94E28] transition-colors">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/signup" className="hover:text-[#D94E28] transition-colors">
                      Student Registration
                    </Link>
                  </li>
                  <li>
                    <Link to="/signup" className="hover:text-[#D94E28] transition-colors">
                      Alumni Registration
                    </Link>
                  </li>
                  <li>
                    <a href="/#community-preview" className="hover:text-[#D94E28] transition-colors">
                      Community Preview
                    </a>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Col 3: Academic Governance & Legal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 font-heading">
              Institutional Governance
            </h3>
            <ul className="mt-4 space-y-2 text-sm font-sans">
              {role === 'ADMIN' && (
                <li>
                  <Link to="/admin" className="hover:text-emerald-800 transition-colors flex items-center gap-1 font-semibold text-emerald-900">
                    <span>Administrative Console</span>
                    <ExternalLink className="w-3 h-3 text-emerald-700" strokeWidth={1.75} />
                  </Link>
                </li>
              )}
              <li>
                <a
                  href="https://jklu.edu.in/privacy-policy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-900 transition-colors flex items-center gap-1"
                >
                  <span>Privacy Policy</span>
                  <ExternalLink className="w-3 h-3 text-zinc-400" strokeWidth={1.75} />
                </a>
              </li>
              <li>
                <a
                  href="https://jklu.edu.in/terms-and-conditions/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-900 transition-colors flex items-center gap-1"
                >
                  <span>Terms of Service</span>
                  <ExternalLink className="w-3 h-3 text-zinc-400" strokeWidth={1.75} />
                </a>
              </li>
              <li className="pt-2 text-xs text-zinc-500 font-mono">
                <a
                  href="https://jklu.edu.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#D94E28] transition-colors"
                >
                  JK Lakshmipat University, Jaipur ↗
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Banner: Copyright & Links */}
        <div className="mt-8 border-t border-zinc-200/80 pt-6">
          <div className="flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2 font-sans">
            <p>© {new Date().getFullYear()} JKLU CONNECT. JK Lakshmipat University. All rights reserved.</p>
            <div className="flex items-center gap-4 text-xs">
              <a
                href="https://jklu.edu.in/privacy-policy/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-800 transition-colors"
              >
                Privacy
              </a>
              <span>•</span>
              <a
                href="https://jklu.edu.in/terms-and-conditions/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-800 transition-colors"
              >
                Terms
              </a>
              <span>•</span>
              <a
                href="https://jklu.edu.in"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-zinc-800 transition-colors"
              >
                JKLU Official Portal
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
