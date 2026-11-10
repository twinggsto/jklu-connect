import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { JkluPreloader } from '../ui/JkluPreloader';
import { AccountStatusBanner } from '../../features/auth/AccountStatusBanner';
import { useAuth } from '../../hooks/useAuth';

export const Layout: React.FC = () => {
  const { profile } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F8F8] text-slate-800 font-sans selection:bg-[#FF6600]/20 selection:text-[#FF6600]">
      {/* Dual-dot preloader */}
      <JkluPreloader />

      {/* Top sticky navigation */}
      <Navbar />

      {/* Global Account Status Banner (for unconfirmed/pending/suspended accounts) */}
      <AccountStatusBanner
        status={profile?.account_status}
        email={profile?.email}
        role={profile?.role}
      />

      {/* Main route outlet */}
      <main className="flex-grow flex flex-col">
        <Outlet />
      </main>

      {/* Standard multi-column footer */}
      <Footer />
    </div>
  );
};

export default Layout;
