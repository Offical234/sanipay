'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  ShieldAlert,
  RefreshCw,
  Search,
  FileCode2,
  User,
  Cpu,
  ChevronLeft,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { api, getErrorMessage } from '@/lib/api';
import { AuditLogEntry } from '@/types/admin';
import { ApiResponse, PaginationMeta } from '@/types/api';
import { formatDateTime } from '@/lib/utils';
import { useToast } from '@/components/ui/Toast';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [actorTypeFilter, setActorTypeFilter] = useState<string>('ALL');
  const [entityFilter, setEntityFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  // Diff inspection modal
  const [inspectedLog, setInspectedLog] = useState<AuditLogEntry | null>(null);

  const { error: toastError } = useToast();

  const fetchAuditLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string | number> = { page, limit: 20 };
      if (actorTypeFilter !== 'ALL') params.actorType = actorTypeFilter;
      if (entityFilter !== 'ALL') params.targetEntity = entityFilter;
      if (search.trim()) params.action = search.trim();

      const res = await api.get<ApiResponse<AuditLogEntry[]>>('/admin/audit-logs', params);
      setLogs(res.data || []);
      setMeta(res.meta || null);
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to fetch audit trail'));
    } finally {
      setIsLoading(false);
    }
  }, [page, actorTypeFilter, entityFilter, search, toastError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchAuditLogs();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchAuditLogs]);

  const getActorBadge = (type: string) => {
    switch (type) {
      case 'ADMIN':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-semibold">
            <User className="w-3 h-3" />
            ADMIN
          </span>
        );
      case 'SYSTEM':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-semibold">
            <Cpu className="w-3 h-3" />
            SYSTEM
          </span>
        );
      case 'USER':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-medium">
            <User className="w-3 h-3" />
            USER
          </span>
        );
    }
  };

  const totalCount = meta?.totalCount ?? logs.length;
  const adminEventsCount = logs.filter((l) => l.actorType === 'ADMIN').length;
  const systemEventsCount = logs.filter((l) => l.actorType === 'SYSTEM').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-emerald-400" />
            Immutable Audit Trail
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Write-only cryptographically verifiable administrative ledger recording all configuration changes, refunds, and account mutations
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={fetchAuditLogs} isLoading={isLoading}>
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Total Audit Events</p>
              <p className="text-xl font-bold text-slate-100">{totalCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">Admin-Initiated Events</p>
              <p className="text-xl font-bold text-emerald-400">{adminEventsCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 border-slate-800/80 bg-slate-900/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-400">System Automations</p>
              <p className="text-xl font-bold text-sky-400">{systemEventsCount}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="p-4 border-slate-800/80 bg-slate-900/40 space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search by action keyword..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-slate-950/60 border-slate-800"
            />
          </div>

          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <select
              value={actorTypeFilter}
              onChange={(e) => {
                setActorTypeFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Actors</option>
              <option value="ADMIN">ADMIN</option>
              <option value="SYSTEM">SYSTEM</option>
              <option value="USER">USER</option>
            </select>

            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-lg px-3 py-2 outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Target Entities</option>
              <option value="User">User</option>
              <option value="Transaction">Transaction</option>
              <option value="Refund">Refund</option>
              <option value="Network">Network</option>
              <option value="DataPlan">DataPlan</option>
              <option value="SystemSetting">SystemSetting</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Audit Log Table */}
      <Card className="border-slate-800/80 bg-slate-900/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 border-b border-slate-800 text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Target ID</th>
                <th className="py-3 px-4">Client IP</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500">
                    <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-emerald-500" />
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-sans">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4 text-slate-400 text-[11px] whitespace-nowrap">
                      {formatDateTime(log.createdAt)}
                    </td>
                    <td className="py-3 px-4">
                      {getActorBadge(log.actorType)}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-emerald-400">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-sans">
                      <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {log.targetEntity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {log.targetId ? log.targetId.slice(0, 10) + '...' : '—'}
                    </td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">
                      {log.ipAddress || 'Internal'}
                    </td>
                    <td className="py-3 px-4 text-right font-sans">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setInspectedLog(log)}
                        className="text-xs h-7 px-2"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Inspect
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
              Showing page {meta.page} of {meta.totalPages} ({meta.totalCount} total entries)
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

      {/* Inspect Diff Modal */}
      {inspectedLog && (
        <Modal
          isOpen={Boolean(inspectedLog)}
          onClose={() => setInspectedLog(null)}
          title={`Audit Event: ${inspectedLog.action}`}
          description={`Logged at ${formatDateTime(inspectedLog.createdAt)}`}
        >
          <div className="space-y-4 text-xs font-sans">
            {/* Meta Grid */}
            <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-slate-950/80 border border-slate-800">
              <div>
                <span className="text-slate-500">Actor Type:</span>{' '}
                <span className="font-semibold text-slate-300">{inspectedLog.actorType}</span>
              </div>
              <div>
                <span className="text-slate-500">Actor UUID:</span>{' '}
                <span className="font-mono text-slate-300 text-[11px]">{inspectedLog.actorId}</span>
              </div>
              <div>
                <span className="text-slate-500">Target Entity:</span>{' '}
                <span className="font-semibold text-slate-300">{inspectedLog.targetEntity}</span>
              </div>
              <div>
                <span className="text-slate-500">Target ID:</span>{' '}
                <span className="font-mono text-slate-300 text-[11px]">{inspectedLog.targetId || 'N/A'}</span>
              </div>
            </div>

            {/* Before / After Diff */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Old Values */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                  Previous State (Old Values)
                </p>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-rose-950/40 text-slate-300 font-mono text-[11px] overflow-x-auto max-h-48">
                  {inspectedLog.oldValues ? (
                    <pre className="whitespace-pre-wrap">
                      {JSON.stringify(inspectedLog.oldValues, null, 2)}
                    </pre>
                  ) : (
                    <span className="text-slate-600 italic">None / Initial Creation</span>
                  )}
                </div>
              </div>

              {/* New Values */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                  Committed State (New Values)
                </p>
                <div className="p-3 rounded-lg bg-slate-950/80 border border-emerald-950/40 text-slate-300 font-mono text-[11px] overflow-x-auto max-h-48">
                  {inspectedLog.newValues ? (
                    <pre className="whitespace-pre-wrap">
                      {JSON.stringify(inspectedLog.newValues, null, 2)}
                    </pre>
                  ) : (
                    <span className="text-slate-600 italic">None / Purged</span>
                  )}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex justify-end">
              <Button variant="secondary" size="sm" onClick={() => setInspectedLog(null)}>
                Close
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
