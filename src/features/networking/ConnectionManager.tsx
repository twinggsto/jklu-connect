import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Inbox,
  Send,
  Users,
  ShieldAlert,
  CheckCircle2,
  Mail,
  Phone,
  MessageSquare,
  Loader2,
} from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useDirectory } from '../../hooks/useDirectory';

export const ConnectionManager: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const validTab = (t: string | null): t is 'received' | 'sent' | 'connections' | 'blocked' =>
    t === 'received' || t === 'sent' || t === 'connections' || t === 'blocked';

  const [activeTab, setActiveTabState] = useState<'received' | 'sent' | 'connections' | 'blocked'>(
    validTab(initialTab) ? initialTab : 'received'
  );

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (validTab(paramTab)) {
      setActiveTabState(paramTab);
    }
  }, [searchParams]);

  const setActiveTab = (tab: 'received' | 'sent' | 'connections' | 'blocked') => {
    setActiveTabState(tab);
    setSearchParams({ tab }, { replace: true });
  };
  const [contactViewUser, setContactViewUser] = useState<string | null>(null);
  const [contactInfo, setContactInfo] = useState<{ email: string | null; phone: string | null } | null>(null);
  const [contactLoading, setContactLoading] = useState(false);

  const {
    sentRequests,
    receivedRequests,
    connections,
    blockedUsers,
    networkingLoading,
    acceptConnectionRequest,
    declineConnectionRequest,
    cancelConnectionRequest,
    removeConnection,
    unblockUser,
    getContactDetails,
  } = useDirectory();

  const handleInspectContact = async (partnerId: string) => {
    setContactViewUser(partnerId);
    setContactLoading(true);
    try {
      const details = await getContactDetails(partnerId);
      setContactInfo({ email: details.email, phone: details.phone_number });
    } catch {
      setContactInfo({ email: null, phone: null });
    } finally {
      setContactLoading(false);
    }
  };

  const pendingReceived = receivedRequests.filter(r => r.status === 'PENDING');
  const pendingSent = sentRequests.filter(r => r.status === 'PENDING');

  return (
    <div className="space-y-6">
      {networkingLoading && (
        <div className="flex items-center gap-2 text-xs text-slate-500 py-1">
          <Loader2 className="w-4 h-4 animate-spin text-[#FF6600]" />
          <span>Synchronizing connections and requests...</span>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 gap-2 sm:gap-6 overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab('received')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'received'
              ? 'border-[#FF6600] text-[#FF6600]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>Received</span>
          {pendingReceived.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#FF6600] text-white">
              {pendingReceived.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sent')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'sent'
              ? 'border-[#0099FF] text-[#0099FF]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Sent Requests</span>
          {pendingSent.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-[#0099FF] text-white">
              {pendingSent.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('connections')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'connections'
              ? 'border-emerald-600 text-emerald-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Connections ({connections.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('blocked')}
          className={`pb-3 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 border-b-2 ${
            activeTab === 'blocked'
              ? 'border-rose-600 text-rose-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Blocked ({blockedUsers.length})</span>
        </button>
      </div>

      {/* Tab 1: Received Requests */}
      {activeTab === 'received' && (
        <div className="space-y-4">
          {pendingReceived.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <Inbox className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Pending Invitations</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  You have answered all incoming connection requests. New requests will appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {pendingReceived.map(req => (
                <Card key={req.id} variant="default" className="border-slate-200">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-slate-900">
                          {req.sender?.full_name || 'JKLU Member'}
                        </span>
                        <Badge variant="blue" size="sm">
                          {req.sender?.role || 'STUDENT'}
                        </Badge>
                      </div>
                      <p className="text-slate-600 text-xs">
                        {req.sender?.headline || 'JKLU CONNECT Platform Member'}
                      </p>
                      {req.personal_note && (
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 italic text-[11px] flex items-start gap-1.5 mt-1">
                          <MessageSquare className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
                          <span>&ldquo;{req.personal_note}&rdquo;</span>
                        </div>
                      )}
                      <p className="text-[10px] text-slate-400 font-mono pt-0.5">
                        Received: {new Date(req.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => declineConnectionRequest(req.id)}
                        className="text-xs"
                      >
                        Decline
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => acceptConnectionRequest(req.id)}
                        className="bg-[#0099FF] hover:bg-[#007acc] text-white text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                        Accept
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Sent Requests */}
      {activeTab === 'sent' && (
        <div className="space-y-4">
          {sentRequests.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <Send className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Sent Requests</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  Search the alumni directory to discover mentors and send connection requests.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {sentRequests.map(req => (
                <Card key={req.id} variant="default" className="border-slate-200">
                  <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-slate-900">
                          {req.recipient?.full_name || 'Member'}
                        </span>
                        <Badge
                          variant={
                            req.status === 'ACCEPTED'
                              ? 'success'
                              : req.status === 'DECLINED'
                              ? 'neutral'
                              : 'warning'
                          }
                          size="sm"
                        >
                          {req.status}
                        </Badge>
                      </div>
                      <p className="text-slate-600 text-xs">
                        {req.recipient?.headline || 'JKLU CONNECT Platform Member'}
                      </p>
                      {req.personal_note && (
                        <p className="text-slate-500 text-[11px] italic">
                          Note: &ldquo;{req.personal_note}&rdquo;
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400 font-mono">
                        Sent: {new Date(req.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {req.status === 'PENDING' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => cancelConnectionRequest(req.id)}
                          className="text-xs text-rose-600 hover:text-rose-700"
                        >
                          Cancel Request
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: My Connections */}
      {activeTab === 'connections' && (
        <div className="space-y-4">
          {connections.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <Users className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Active Connections Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  Accepted connection requests establish bilateral networking links here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {connections.map(conn => (
                <Card key={conn.id} variant="default" className="border-slate-200">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-heading font-bold text-sm text-slate-900">
                            {conn.partner.full_name}
                          </h4>
                          <Badge variant="blue" size="sm">
                            {conn.partner.role}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-1">
                          {conn.partner.headline || 'JKLU CONNECT Member'}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono">
                          Connected: {new Date(conn.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Contact inspection reveal */}
                    {contactViewUser === conn.partner.id && (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1 animate-in fade-in duration-100">
                        {contactLoading ? (
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Loading verified contact details...
                          </div>
                        ) : contactInfo?.email || contactInfo?.phone ? (
                          <>
                            {contactInfo.email && (
                              <div className="flex items-center gap-1.5 text-slate-800">
                                <Mail className="w-3.5 h-3.5 text-blue-600" />
                                <span className="font-mono font-medium">{contactInfo.email}</span>
                              </div>
                            )}
                            {contactInfo.phone && (
                              <div className="flex items-center gap-1.5 text-slate-800">
                                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                                <span className="font-mono font-medium">{contactInfo.phone}</span>
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="text-slate-500 italic text-[11px]">
                            Private contact details require bilateral sharing consent from both users.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleInspectContact(conn.partner.id)}
                        className="text-xs"
                      >
                        <Mail className="w-3.5 h-3.5 mr-1" />
                        Contact
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => removeConnection(conn.id)}
                        className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                      >
                        Disconnect
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Blocked Users */}
      {activeTab === 'blocked' && (
        <div className="space-y-4">
          {blockedUsers.length === 0 ? (
            <Card variant="flat" className="py-12 text-center border border-slate-200">
              <CardContent className="flex flex-col items-center justify-center space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <h4 className="font-semibold text-slate-800 text-sm">No Blocked Members</h4>
                <p className="text-xs text-slate-500 max-w-sm">
                  You have not blocked any users. If needed, you can unilaterally block members from their profile view.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {blockedUsers.map(b => (
                <Card key={b.id} variant="default" className="border-slate-200">
                  <CardContent className="p-4 flex items-center justify-between gap-4">
                    <div className="text-xs space-y-0.5">
                      <div className="font-heading font-bold text-sm text-slate-900">
                        {b.user?.full_name || 'Blocked User'}
                      </div>
                      <p className="text-slate-500 text-xs">
                        {b.user?.headline || 'Profiles bidirectionally hidden'}
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => unblockUser(b.blocked_id)}
                      className="text-xs"
                    >
                      Unblock
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
