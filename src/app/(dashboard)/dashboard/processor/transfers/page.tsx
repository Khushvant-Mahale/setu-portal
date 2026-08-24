'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRightLeft,
  Inbox,
  Send,
  User,
  MapPin,
  Calendar,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Phone,
  FileText,
  Clock,
  Sparkles,
} from 'lucide-react';

type TransferItem = {
  id: string;
  token: string;
  applicationId: string;
  createdById: string;
  claimedById: string | null;
  claimedAt: string | null;
  expiresAt: string;
  createdAt: string;
  createdBy?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    district: string | null;
    taluka: string | null;
    mahaOnlineId: string | null;
    role: string;
  };
  claimedBy?: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    district: string | null;
    taluka: string | null;
    role: string;
  };
  application: {
    id: string;
    applicationNo: string;
    service: {
      name: string;
    };
    applicant: {
      name: string;
      phone: string | null;
    };
    submittedBy?: {
      name: string;
    };
  };
};

export default function DirectTransfersPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'INCOMING' | 'OUTGOING'>('INCOMING');
  const [incomingTransfers, setIncomingTransfers] = useState<TransferItem[]>([]);
  const [outgoingTransfers, setOutgoingTransfers] = useState<TransferItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchTransfers = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/processor/transfers');
      if (res.ok) {
        const data = await res.json();
        setIncomingTransfers(data.incomingTransfers || []);
        setOutgoingTransfers(data.outgoingTransfers || []);
      }
    } catch (err) {
      console.error('Failed to fetch direct transfers:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTransfers();
  }, [fetchTransfers]);

  const handleAcceptTransfer = async (inviteId: string) => {
    setProcessingId(inviteId);
    try {
      const res = await fetch('/api/processor/transfers/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to accept transfer');
      }

      if (data.redirectUrl) {
        router.push(data.redirectUrl);
      } else {
        fetchTransfers();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to accept transfer request');
    } finally {
      setProcessingId(null);
    }
  };

  const currentList = activeTab === 'INCOMING' ? incomingTransfers : outgoingTransfers;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <header className="rounded-2xl border border-blue-200/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/50 to-white p-6 shadow-sm border-t-4 border-t-blue-600">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Receiver Desk — Inter-Operator Direct Transfers</span>
            </p>
            <h3 className="mt-1 text-2xl font-extrabold text-slate-950">
              Direct Transfer Requests / थेट हस्तांतरण विनंत्या 📥
            </h3>
            <p className="mt-1.5 text-sm text-slate-700 font-medium max-w-3xl leading-relaxed">
              Applications directly transferred to you by peer operators for regional verification, urgent processing, or delegation.
            </p>
          </div>

          <button
            onClick={fetchTransfers}
            disabled={isLoading}
            className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 shadow-xs transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Queue</span>
          </button>
        </div>

        {/* Metrics Banner */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white/80 p-3.5 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold">
              <Inbox className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block">Incoming Transfers For You</span>
              <span className="text-lg font-black text-slate-900">{incomingTransfers.length}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-indigo-100 bg-white/80 p-3.5 shadow-2xs">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold">
              <Send className="h-5 w-5" />
            </div>
            <div>
              <span className="text-xs font-semibold text-slate-500 block">Outbound Transfers Sent By You</span>
              <span className="text-lg font-black text-slate-900">{outgoingTransfers.length}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex items-center border-b border-slate-200 space-x-4">
        <button
          onClick={() => setActiveTab('INCOMING')}
          className={`pb-3 text-sm font-bold transition relative flex items-center gap-2 ${
            activeTab === 'INCOMING'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Inbox className="h-4 w-4" />
          <span>Incoming Requests ({incomingTransfers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('OUTGOING')}
          className={`pb-3 text-sm font-bold transition relative flex items-center gap-2 ${
            activeTab === 'OUTGOING'
              ? 'text-blue-600 border-b-2 border-blue-600'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Send className="h-4 w-4" />
          <span>Sent Outbound Requests ({outgoingTransfers.length})</span>
        </button>
      </div>

      {/* List Container */}
      <section>
        {isLoading ? (
          <div className="py-16 text-center text-slate-400 text-sm animate-pulse">
            Loading direct transfer requests...
          </div>
        ) : currentList.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-500 shadow-sm">
            <ArrowRightLeft className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h4 className="text-base font-bold text-slate-800">
              {activeTab === 'INCOMING' ? 'No incoming direct transfer requests' : 'No outbound direct transfers sent'}
            </h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              {activeTab === 'INCOMING'
                ? 'When peer operators transfer applications directly to you from the Network directory, they will appear here.'
                : 'Applications you transfer to peer operators will be listed here.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {currentList.map((item) => {
              const sender = item.createdBy;
              const receiver = item.claimedBy;
              const app = item.application;
              const isClaimed = Boolean(item.claimedAt);

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition space-y-4"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-3">
                    {/* Peer Operator Info */}
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white font-bold text-base">
                        {activeTab === 'INCOMING'
                          ? sender?.name.charAt(0).toUpperCase()
                          : receiver?.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h5 className="font-bold text-slate-900 text-sm">
                            {activeTab === 'INCOMING' ? `From: ${sender?.name}` : `To: ${receiver?.name}`}
                          </h5>
                          <span className="rounded-full bg-blue-100 px-2 py-0.2 text-[10px] font-bold text-blue-800">
                            {activeTab === 'INCOMING' ? sender?.role.replace(/_/g, ' ') : receiver?.role.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium flex items-center gap-2">
                          <span>{activeTab === 'INCOMING' ? sender?.email : receiver?.email}</span>
                          {(sender?.district || receiver?.district) && (
                            <span className="flex items-center gap-0.5 text-slate-600 font-bold">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {activeTab === 'INCOMING' ? sender?.district : receiver?.district}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      {isClaimed ? (
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          Accepted / Claimed
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200 flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-amber-600" />
                          Pending Acceptance
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Application Summary Box */}
                  <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Application No</span>
                      <span className="font-mono font-bold text-slate-900">{app.applicationNo}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Service Name</span>
                      <span className="font-bold text-slate-900">{app.service.name}</span>
                    </div>

                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Applicant</span>
                      <span className="font-bold text-slate-900">{app.applicant.name}</span>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-slate-400 font-medium">
                      Received: {new Date(item.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/processor/assigned/${app.applicationNo}`}
                        className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                      >
                        <FileText className="h-3.5 w-3.5 text-slate-500" />
                        <span>View Application</span>
                      </Link>

                      {activeTab === 'INCOMING' && !isClaimed && (
                        <button
                          onClick={() => handleAcceptTransfer(item.id)}
                          disabled={processingId === item.id}
                          className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 shadow-xs transition"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{processingId === item.id ? 'Accepting...' : 'Accept & Start Processing'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
