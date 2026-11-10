import React from 'react';
import { Badge } from '../../components/ui/Badge';
import { ConnectionManager } from '../networking/ConnectionManager';

export const RequestsRouteShell: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-200 pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" size="sm">Networking</Badge>
            <Badge variant="mono" size="sm">Requests & Connections</Badge>
          </div>
          <h1 className="text-3xl font-heading font-bold text-zinc-900 tracking-tight">
            Network Connections & Requests
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 font-sans mt-1">
            Review incoming connection invitations, track pending requests, inspect mutual contacts, and manage user boundaries.
          </p>
        </div>
      </div>

      {/* Interactive Networking & Request Manager */}
      <ConnectionManager />
    </div>
  );
};

export default RequestsRouteShell;
