import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { PlaceholderLogo } from '@/components/ui/PlaceholderLogo';
import { Button } from '@/components/ui/Button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/DropdownMenu';
import { Menu, X, User, Shield, LogOut, ChevronDown, KeyRound, Sparkles } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { NotificationBell } from '@/features/notifications/NotificationBell';

interface NavLinkItem {
  name: string;
  path: string;
}

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, profile, aalLevel, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/');
  };

  // Determine role-based navigation links for authenticated users
  const getNavLinks = (): NavLinkItem[] => {
    if (!user || !profile) return [];

    switch (profile.role) {
      case 'STUDENT':
        return [
          { name: 'Dashboard', path: '/dashboard' },
          { name: 'Mentorship', path: '/sessions' },
          { name: 'Directory', path: '/directory' },
          { name: 'Careers', path: '/careers' },
        ];
      case 'ALUMNI':
        return [
          { name: 'Dashboard', path: '/dashboard' },
          { name: 'Mentorship', path: '/sessions' },
          { name: 'Requests', path: '/requests' },
          { name: 'Careers', path: '/careers' },
          { name: 'Directory', path: '/directory' },
        ];
      case 'ADMIN':
        return [
          { name: 'Admin', path: '/admin' },
          { name: 'Dashboard', path: '/dashboard' },
          { name: 'Directory', path: '/directory' },
          { name: 'Careers', path: '/careers' },
          { name: 'Mentorship', path: '/sessions' },
        ];
      default:
        return [
          { name: 'Dashboard', path: '/dashboard' },
          { name: 'Directory', path: '/directory' },
        ];
    }
  };

  const navLinks = getNavLinks();
  const isAuthenticated = Boolean(user && profile);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/80 bg-white/95 backdrop-blur-md shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2 focus:outline-none">
          <PlaceholderLogo size="sm" />
        </Link>

        {/* Desktop Navigation Links — Only visible to authenticated users */}
        {isAuthenticated ? (
          <nav className="hidden md:flex items-center space-x-1 lg:space-x-2">
            {navLinks.map(link => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  cn(
                    'px-3 py-1.5 text-xs lg:text-sm font-medium rounded-lg transition-colors',
                    isActive
                      ? 'text-[#D94E28] bg-orange-50/80 font-semibold shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100/70'
                  )
                }
              >
                {link.name}
              </NavLink>
            ))}

            {/* Admin AAL2 badge indicator in top bar */}
            {profile?.role === 'ADMIN' && aalLevel === 'aal2' && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-2 py-0.5 rounded border border-emerald-300 ml-1">
                <Shield className="w-3 h-3 text-emerald-700" strokeWidth={2} />
                AAL2
              </span>
            )}
          </nav>
        ) : (
          /* Unauthenticated center navigation — subtle preview anchor */
          <nav className="hidden md:flex items-center space-x-6 text-xs text-zinc-500 font-medium font-sans">
            <Link
              to="/#community-preview"
              className="text-zinc-600 hover:text-[#D94E28] transition-colors flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D94E28]" strokeWidth={1.75} />
              Community Preview
            </Link>
            <span className="text-zinc-300">•</span>
            <span className="text-zinc-400">JKLU Academic Network</span>
          </nav>
        )}

        {/* Auth CTA or User Menu */}
        <div className="hidden sm:flex items-center space-x-3">
          {isAuthenticated && profile && <NotificationBell />}

          {isAuthenticated && profile ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 p-1.5 rounded-full hover:bg-zinc-100 transition-colors focus:outline-none border border-zinc-200/80"
                >
                  <div className="w-8 h-8 rounded-full bg-orange-50 text-[#D94E28] font-heading font-bold text-xs flex items-center justify-center border border-orange-200">
                    {profile.full_name?.charAt(0) || 'U'}
                  </div>
                  <div className="text-left text-xs pr-1">
                    <div className="font-semibold text-zinc-900 leading-tight truncate max-w-[120px]">
                      {profile.full_name}
                    </div>
                    <div className="text-[10px] text-zinc-500 font-mono capitalize leading-tight">
                      {profile.role.toLowerCase()}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 mr-1" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="end" className="w-56 p-1.5">
                <DropdownMenuLabel className="font-mono text-[11px] text-zinc-400">
                  Account Management
                </DropdownMenuLabel>
                <div className="px-2 py-1 mb-1">
                  <p className="text-xs font-semibold text-zinc-900">{profile.full_name}</p>
                  <p className="text-[11px] text-zinc-500 font-mono truncate">{profile.email}</p>
                </div>
                <DropdownMenuSeparator />

                <DropdownMenuItem asChild>
                  <Link to="/profile" className="flex items-center gap-2 cursor-pointer">
                    <User className="w-3.5 h-3.5 text-zinc-500" strokeWidth={1.75} />
                    <span>View Profile</span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <Link to="/dashboard" className="flex items-center gap-2 cursor-pointer">
                    <Shield className="w-3.5 h-3.5 text-zinc-500" strokeWidth={1.75} />
                    <span>Role Dashboard</span>
                  </Link>
                </DropdownMenuItem>

                {profile.role === 'ADMIN' && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin" className="flex items-center gap-2 cursor-pointer text-emerald-800">
                      <KeyRound className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>Admin Console {aalLevel === 'aal2' ? '(AAL2)' : ''}</span>
                    </Link>
                  </DropdownMenuItem>
                )}

                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="flex items-center gap-2 cursor-pointer text-red-600 focus:text-red-700 focus:bg-red-50"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                to="/login"
                className="text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors px-2 py-1"
              >
                Sign in
              </Link>
              <Link to="/signup">
                <Button
                  variant="primary"
                  size="sm"
                  className="text-xs shadow-tactile-primary"
                >
                  Join Network
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-2">
          {isAuthenticated && profile && <NotificationBell />}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 focus:outline-none"
            aria-label="Toggle mobile navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 pt-3 pb-6 space-y-3 font-sans">
          {isAuthenticated ? (
            <div className="space-y-1">
              {navLinks.map(link => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'block px-3 py-2 text-sm font-medium rounded-lg transition-colors',
                      isActive
                        ? 'text-[#D94E28] bg-orange-50 font-semibold'
                        : 'text-zinc-700 hover:bg-zinc-100'
                    )
                  }
                >
                  {link.name}
                </NavLink>
              ))}

              <div className="pt-3 border-t border-zinc-100 space-y-2">
                {profile && (
                  <div className="flex items-center gap-3 px-3 py-2">
                    <div className="w-9 h-9 rounded-full bg-orange-50 text-[#D94E28] font-bold text-sm flex items-center justify-center border border-orange-200">
                      {profile.full_name?.charAt(0) || 'U'}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-zinc-900">{profile.full_name}</div>
                      <div className="text-xs text-zinc-500 font-mono">{profile.email}</div>
                    </div>
                  </div>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  className="w-full text-xs text-red-600 hover:bg-red-50"
                >
                  <LogOut className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} />
                  Sign Out
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              <Link
                to="/#community-preview"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 rounded-lg"
              >
                Community Preview
              </Link>
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-100">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="w-full text-xs"
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/signup');
                  }}
                  className="w-full text-xs shadow-tactile-primary"
                >
                  Join Network
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
};

export default Navbar;
