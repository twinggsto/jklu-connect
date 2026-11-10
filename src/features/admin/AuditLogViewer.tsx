import React, { useState, useEffect } from 'react';
import {
  Search,
  Clock,
  ChevronDown,
  ChevronRight,
  Loader2,
  Lock,
  User,
  Database,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAdmin } from '../../hooks/useAdmin';
import type { AdministrativeAuditLogItem } from '../../types/admin';

export const AuditLogViewer: React.FC = () => {
  const { fetchAuditLogs } = useAdmin();

  const [logs, setLogs] = useState<AdministrativeAuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionTypeFilter, setActionTypeFilter] = useState('ALL');
  const [targetEntityFilter, setTargetEntityFilter] = useState('ALL');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const loadLogs = async () => {
    setLoading(true);
    const data = await fetchAuditLogs({
      search,
      actionType: actionTypeFilter,
      targetEntity: targetEntityFilter,
      limit: 100,
    });
    setLogs(data);
    setLoading(false);
  };

  useEffect(() => {
    loadLogs();
  }, [actionTypeFilter, targetEntityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadLogs();
  };

  const getActionBadgeVariant = (action: string) => {
    if (action.includes('APPROVE') || action.includes('REINSTATE')) return 'success';
    if (action.includes('REJECT') || action.includes('SUSPEND')) return 'destructive';
    if (action.includes('MODERAT')) return 'terracotta';
    return 'mono';
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <Card variant="default" className="bg-white border-zinc-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <CardContent className="p-4 space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-zinc-400" strokeWidth={1.75} />
              <input
                type="text"
                placeholder="Search audit trail by operator name, email, target UUID or justification..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-zinc-300 rounded-lg text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-1 focus:ring-[#D94E28] focus:border-[#D94E28] transition-colors"
              />
            </div>
            <Button type="submit" variant="primary" size="sm" className="text-xs">
              Search Logs
            </Button>
          </form>

          <div className="flex flex-col gap-3 pt-1 border-t border-zinc-100 text-xs">
            {/* Action Type Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-zinc-500 font-medium flex-shrink-0">Action:</span>
              {[
                'ALL',
                'APPROVE_ALUMNI_VERIFICATION',
                'REJECT_ALUMNI_VERIFICATION',
                'MODERATE_OPPORTUNITY',
                'SUSPEND_USER',
                'REINSTATE_USER',
                'INSPECT_CONTACT_DETAILS',
              ].map((act) => (
                <button
                  key={act}
                  onClick={() => setActionTypeFilter(act)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors whitespace-nowrap flex-shrink-0 ${
                    actionTypeFilter === act
                      ? 'bg-zinc-900 text-white shadow-sm font-semibold'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {act === 'ALL' ? 'ALL' : act.replace(/_/g, ' ')}
                </button>
              ))}
            </div>

            {/* Target Entity Filter */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-zinc-500 font-medium flex-shrink-0">Entity:</span>
              {['ALL', 'users', 'alumni_verifications', 'opportunities'].map((ent) => (
                <button
                  key={ent}
                  onClick={() => setTargetEntityFilter(ent)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-medium transition-colors whitespace-nowrap flex-shrink-0 ${
                    targetEntityFilter === ent
                      ? 'bg-zinc-900 text-white shadow-sm font-semibold'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  {ent}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Logs Table */}
      <Card variant="default" className="shadow-[0_1px_2px_rgba(15,23,42,0.04)] border-zinc-200/80">
        <CardHeader className="pb-3 border-b border-zinc-100">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-heading font-semibold text-zinc-900 flex items-center gap-2">
                <Lock className="w-4 h-4 text-zinc-700" strokeWidth={1.75} />
                Immutable Administrative Audit Trail
              </CardTitle>
              <CardDescription className="text-xs text-zinc-500 font-sans">
                Protected by PostgreSQL kernel immutability triggers (trg_audit_immutable). Direct updates and deletions are strictly revoked.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={loadLogs} disabled={loading} className="text-xs">
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-zinc-500 text-xs flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D94E28]" />
              Querying append-only audit trail...
            </div>
          ) : logs.length === 0 ? (
            <div className="p-12 text-center text-zinc-500 text-xs font-sans">
              No audit logs matched the specified filters.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {logs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                const reason = (log.metadata as any)?.reason;

                return (
                  <div key={log.id} className="p-4 hover:bg-zinc-50/70 transition-colors space-y-2.5">
                    {/* Row 1: Action Badge, Timestamp, Expand Button */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                          className="text-zinc-400 hover:text-zinc-700 p-1 rounded hover:bg-zinc-100 transition-colors"
                          aria-label={isExpanded ? 'Collapse audit details' : 'Expand audit details'}
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-zinc-600" strokeWidth={1.75} />
                          ) : (
                            <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                          )}
                        </button>
                        <Badge variant={getActionBadgeVariant(log.action_type)} size="sm" className="font-mono text-[10px]">
                          {log.action_type}
                        </Badge>
                      </div>

                      <div className="text-zinc-500 font-mono text-xs flex items-center gap-1.5 ml-auto">
                        <Clock className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                        {new Date(log.created_at).toLocaleString()}
                      </div>
                    </div>

                    {/* Row 2: Actor (Operator) Identity */}
                    <div className="pl-6 flex items-center gap-2 text-xs text-zinc-800 font-sans flex-wrap">
                      <span className="text-[11px] font-mono uppercase font-semibold text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded">
                        Operator
                      </span>
                      <User className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" strokeWidth={1.75} />
                      <span className="font-semibold text-zinc-900">{log.actor?.full_name || 'System Automation'}</span>
                      {log.actor?.email && (
                        <span className="font-mono text-zinc-500 text-xs break-all">({log.actor.email})</span>
                      )}
                    </div>

                    {/* Row 3: Target Entity & Resolved Target Student/User */}
                    <div className="pl-6 flex flex-wrap items-center gap-2.5 text-xs text-zinc-600 font-sans">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] bg-zinc-100 px-2 py-0.5 rounded text-zinc-700">
                        <Database className="w-3 h-3 text-zinc-500" strokeWidth={1.75} />
                        Entity: <strong className="text-zinc-900">{log.target_entity}</strong>
                      </span>

                      {log.target_user ? (
                        <span className="inline-flex items-center gap-1.5 text-xs bg-sky-50 border border-sky-200 text-sky-900 px-2.5 py-0.5 rounded font-sans">
                          <span className="font-semibold text-sky-800 font-mono text-[11px] uppercase">Target:</span>
                          <span className="font-bold text-zinc-900">{log.target_user.full_name}</span>
                          <span className="font-mono text-zinc-500 text-[11px]">({log.target_user.email})</span>
                          {log.target_user.role && (
                            <span className="font-mono text-[10px] bg-white text-zinc-700 px-1 py-0.2 rounded border border-sky-200 uppercase font-semibold">
                              {log.target_user.role}
                            </span>
                          )}
                        </span>
                      ) : log.target_id ? (
                        <span className="font-mono text-[11px] text-zinc-500 break-all bg-zinc-50 px-1.5 py-0.5 rounded border border-zinc-200">
                          Target ID: {log.target_id}
                        </span>
                      ) : null}
                    </div>

                    {/* Row 4: Explicit Justification Reason Callout */}
                    {reason && (
                      <div className="ml-6 p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-amber-950 text-xs font-sans space-y-0.5">
                        <span className="font-semibold text-amber-900 block text-[11px] uppercase tracking-wider font-mono">
                          Documented Justification Reason:
                        </span>
                        <p className="italic text-zinc-800">&quot;{reason}&quot;</p>
                      </div>
                    )}

                    {/* Row 5: Expandable Metadata JSON Inspector */}
                    {isExpanded && (
                      <div className="pl-6 pt-2">
                        <div className="p-3 bg-zinc-950 rounded-lg text-zinc-200 font-mono text-[11px] overflow-x-auto space-y-1 shadow-inner">
                          <div className="text-zinc-400 text-[10px] uppercase font-bold tracking-wider">
                            Audited Payload Metadata:
                          </div>
                          <pre className="whitespace-pre-wrap break-all">{JSON.stringify(log.metadata || {}, null, 2)}</pre>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuditLogViewer;
