'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Headphones,
  RefreshCw,
  Search,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Send,
  User,
  ShieldCheck,
  ChevronLeft,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { api, getErrorMessage } from '@/lib/api';
import { SupportTicket } from '@/types/admin';
import { ApiResponse, PaginationMeta } from '@/types/api';
import { formatDateTime } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function SupportPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Selected Ticket Drawer / Modal
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [newStatus, setNewStatus] = useState<string>('');
  const [newPriority, setNewPriority] = useState<string>('');

  const { success: toastSuccess, error: toastError } = useToast();

  const fetchTickets = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 15 };
      if (statusFilter !== 'ALL') params.status = statusFilter;
      if (categoryFilter !== 'ALL') params.category = categoryFilter;

      const res = await api.get<ApiResponse<SupportTicket[]>>('/support/tickets', params);
      setTickets(res.data || []);
      setMeta(res.meta || null);
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to fetch support tickets'));
    } finally {
      setIsLoading(false);
    }
  }, [page, statusFilter, categoryFilter, toastError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchTickets();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchTickets]);

  const handleOpenTicket = async (ticket: SupportTicket) => {
    try {
      const res = await api.get<ApiResponse<SupportTicket>>(`/support/tickets/${ticket.id}`);
      setSelectedTicket(res.data || ticket);
      setNewStatus(res.data?.status || ticket.status);
      setNewPriority(res.data?.priority || ticket.priority);
    } catch {
      setSelectedTicket(ticket);
      setNewStatus(ticket.status);
      setNewPriority(ticket.priority);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    setIsReplying(true);
    try {
      await api.post(`/support/tickets/${selectedTicket.id}/messages`, {
        message: replyText.trim(),
      });
      toastSuccess('Reply sent to customer successfully');
      setReplyText('');
      const res = await api.get<ApiResponse<SupportTicket>>(`/support/tickets/${selectedTicket.id}`);
      setSelectedTicket(res.data);
      fetchTickets();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to send message'));
    } finally {
      setIsReplying(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedTicket) return;
    setStatusUpdating(true);
    try {
      await api.patch(`/support/tickets/${selectedTicket.id}/status`, {
        status: newStatus,
        priority: newPriority,
      });
      toastSuccess('Ticket status updated');
      const res = await api.get<ApiResponse<SupportTicket>>(`/support/tickets/${selectedTicket.id}`);
      setSelectedTicket(res.data);
      fetchTickets();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to update ticket status'));
    } finally {
      setStatusUpdating(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'OPEN':
        return <Badge variant="warning">Open</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="info">In Progress</Badge>;
      case 'RESOLVED':
        return <Badge variant="success">Resolved</Badge>;
      case 'CLOSED':
        return <Badge variant="default">Closed</Badge>;
      default:
        return <Badge variant="default">{status}</Badge>;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return <span className="text-xs px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-semibold">URGENT</span>;
      case 'HIGH':
        return <span className="text-xs px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium">High</span>;
      case 'MEDIUM':
        return <span className="text-xs px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 font-medium">Medium</span>;
      case 'LOW':
      default:
        return <span className="text-xs px-2 py-0.5 rounded bg-slate-700/40 text-slate-400">Low</span>;
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      t.ticketNumber?.toLowerCase().includes(term) ||
      t.subject?.toLowerCase().includes(term) ||
      t.user?.email?.toLowerCase().includes(term) ||
      t.user?.phone?.toLowerCase().includes(term)
    );
  });

  const totalCount = meta?.totalCount ?? tickets.length;
  const openCount = tickets.filter((t) => t.status === 'OPEN').length;
  const inProgressCount = tickets.filter((t) => t.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter((t) => t.status === 'RESOLVED').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 flex items-center gap-2.5">
            <Headphones className="w-6 h-6 text-emerald-400" />
            Customer Support Workbench
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Manage inquiries, resolve billing and VTU disputes, and reply directly to customer message threads
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchTickets} isLoading={isLoading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Tickets</p>
              <p className="text-xl font-bold text-slate-100">{totalCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Open Tickets</p>
              <p className="text-xl font-bold text-amber-400">{openCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">In Progress</p>
              <p className="text-xl font-bold text-sky-400">{inProgressCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-teal-500/10 border border-teal-500/20 text-teal-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Resolved</p>
              <p className="text-xl font-bold text-teal-400">{resolvedCount}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4 border-slate-800/80 bg-slate-900/40 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by ticket #, user, subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-slate-950/60 border-slate-800"
            />
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Categories</option>
              <option value="AIRTIME">Airtime</option>
              <option value="DATA">Data</option>
              <option value="ELECTRICITY">Electricity</option>
              <option value="CABLE_TV">Cable TV</option>
              <option value="WALLET">Wallet</option>
              <option value="GENERAL">General</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Tickets Table */}
      <Card className="border-slate-800/80 bg-slate-900/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Subject</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    Loading tickets...
                  </td>
                </tr>
              ) : filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500 font-sans">
                    No support tickets found matching current criteria.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr
                    key={t.id}
                    onClick={() => handleOpenTicket(t)}
                    className="hover:bg-slate-800/40 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4 font-semibold text-emerald-400">
                      {t.ticketNumber || t.id.slice(0, 8)}
                    </td>
                    <td className="py-3 px-4 font-sans font-medium text-slate-200 max-w-[220px] truncate">
                      {t.subject}
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <div className="text-slate-200 text-xs">
                        {t.user?.profile?.fullName || t.user?.email?.split('@')[0] || 'Customer'}
                      </div>
                      <div className="text-[11px] text-slate-500">{t.user?.phone || t.user?.email || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {t.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-sans">{getPriorityBadge(t.priority)}</td>
                    <td className="py-3 px-4 font-sans">{getStatusBadge(t.status)}</td>
                    <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                      {formatDateTime(t.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right font-sans">
                      <Button variant="ghost" size="sm" className="opacity-70 group-hover:opacity-100">
                        Open
                        <ChevronRight className="w-3.5 h-3.5 ml-1" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <div>
              Showing page {meta.page} of {meta.totalPages} ({meta.totalCount} total)
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!meta.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Ticket Details & Reply Modal */}
      {selectedTicket && (
        <Modal
          isOpen={Boolean(selectedTicket)}
          onClose={() => setSelectedTicket(null)}
          title={`Ticket: ${selectedTicket.ticketNumber || selectedTicket.id.slice(0, 8)}`}
          description={selectedTicket.subject}
        >
          <div className="space-y-5 text-sm">
            {/* Ticket Metadata Bar */}
            <div className="flex flex-wrap gap-2 items-center justify-between p-3 rounded-lg bg-slate-950/80 border border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Category:</span>
                <span className="font-semibold text-slate-200">{selectedTicket.category}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Priority:</span>
                {getPriorityBadge(selectedTicket.priority)}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-400">Status:</span>
                {getStatusBadge(selectedTicket.status)}
              </div>
              {selectedTicket.transactionId && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Txn:</span>
                  <span className="font-mono text-emerald-400 text-[11px]">{selectedTicket.transactionId.slice(0, 8)}...</span>
                </div>
              )}
            </div>

            {/* Customer Info */}
            <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold">
                  <User className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-slate-200">
                    {selectedTicket.user?.profile?.fullName || selectedTicket.user?.email || 'Customer'}
                  </p>
                  <p className="text-slate-400 text-[11px]">
                    {selectedTicket.user?.email} • {selectedTicket.user?.phone || 'No phone'}
                  </p>
                </div>
              </div>
              <div className="text-right text-slate-500 text-[11px]">
                Opened {formatDateTime(selectedTicket.createdAt)}
              </div>
            </div>

            {/* Status Workflow Controller */}
            <div className="flex items-center gap-2 p-3 rounded-lg bg-slate-950/60 border border-slate-800 text-xs">
              <span className="text-slate-400 font-medium">Update Workflow:</span>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-1 outline-none text-xs"
              >
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="CLOSED">CLOSED</option>
              </select>

              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value)}
                className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2 py-1 outline-none text-xs"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="URGENT">URGENT</option>
              </select>

              <Button
                size="sm"
                variant="secondary"
                isLoading={statusUpdating}
                onClick={handleUpdateStatus}
                className="ml-auto text-xs py-1"
              >
                Save Changes
              </Button>
            </div>

            {/* Message Thread */}
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Conversation History
              </p>

              {(!selectedTicket.messages || selectedTicket.messages.length === 0) ? (
                <div className="p-4 text-center text-xs text-slate-500 bg-slate-950/40 rounded-lg border border-slate-800/60">
                  No threaded messages yet.
                </div>
              ) : (
                selectedTicket.messages.map((m) => {
                  const isAdmin = m.senderType === 'ADMIN';
                  return (
                    <div
                      key={m.id}
                      className={`p-3 rounded-xl border text-xs ${
                        isAdmin
                          ? 'bg-emerald-950/30 border-emerald-500/30 ml-6 text-slate-200'
                          : 'bg-slate-900/70 border-slate-800 mr-6 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5 text-[11px]">
                        <span className={`font-semibold flex items-center gap-1 ${isAdmin ? 'text-emerald-400' : 'text-slate-400'}`}>
                          {isAdmin ? <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> : <User className="w-3.5 h-3.5 text-slate-400" />}
                          {isAdmin ? 'Support Agent' : 'Customer'}
                        </span>
                        <span className="text-slate-500">{formatDateTime(m.createdAt)}</span>
                      </div>
                      <p className="font-sans whitespace-pre-wrap leading-relaxed">{m.message}</p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Reply Composer Form */}
            <form onSubmit={handleSendReply} className="pt-2 border-t border-slate-800 space-y-2">
              <textarea
                rows={3}
                placeholder="Type your official administrative reply to the customer..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 placeholder-slate-500 outline-none focus:border-emerald-500 resize-none font-sans"
              />
              <div className="flex justify-end gap-2">
                <Button variant="ghost" size="sm" type="button" onClick={() => setSelectedTicket(null)}>
                  Close
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isReplying} disabled={!replyText.trim()}>
                  <Send className="w-3.5 h-3.5 mr-1.5" />
                  Send Reply
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
