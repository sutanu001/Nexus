'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { History, ShieldAlert, User, ShieldCheck } from 'lucide-react';

interface ActivityLog {
  id: string;
  action: string;
  timestamp: string;
  user: { name: string; email: string } | null;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      setLoading(true);
      try {
        const token = localStorage.getItem('nexus_token');
        const res = await fetch('http://localhost:4000/api/activity-logs', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setLogs(data);
        }
      } catch (err) {
        console.error('Failed to load audit logs:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Security & Activity Audit Logs"
        description="Comprehensive chronological audit trail of all transactions, inventory adjustments, and billing authorizations."
      />

      <Card className="flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-slate-850 pb-4">
          <div className="flex items-center gap-2 text-indigo-400">
            <ShieldCheck className="w-5 h-5" />
            <h2 className="text-sm font-bold text-slate-200">System Logs Timeline</h2>
          </div>
          <Badge variant="success">Immutable Ledger</Badge>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-550 gap-2.5">
            <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
            <span className="text-xs">Loading ledger history...</span>
          </div>
        ) : (
          <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
            {logs.map((log) => (
              <div 
                key={log.id} 
                className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-850 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <div className="bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 p-2.5 rounded-lg flex-shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-semibold text-xs text-slate-200 block md:inline mr-2">
                      {log.user?.name || 'System Auto'}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono">
                      ({log.user?.email || 'automated_agent'})
                    </span>
                    <p className="text-xs text-slate-350 mt-1 font-medium leading-relaxed">{log.action}</p>
                  </div>
                </div>
                
                <span className="text-[10px] text-slate-500 font-semibold md:text-right whitespace-nowrap bg-slate-900 border border-slate-850 px-3 py-1 rounded-lg">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
            {logs.length === 0 && (
              <div className="text-center py-12 text-xs text-slate-655 italic">
                No activity logs found.
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
