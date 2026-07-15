'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useRouter, usePathname } from 'next/navigation';

export default function MainLayoutWrapper({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<{ id: string; name: string; role: string; email: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // Function to bootstrap standard admin user
  const bootstrapSession = async () => {
    try {
      const res = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@nexuserp.com', password: 'password123' })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('nexus_token', data.token);
        localStorage.setItem('nexus_user', JSON.stringify(data.user));
        setUser(data.user);
      }
    } catch (err) {
      console.error('Session bootstrap failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const localUser = localStorage.getItem('nexus_user');
    const localToken = localStorage.getItem('nexus_token');

    if (localUser && localToken) {
      setUser(JSON.parse(localUser));
      setLoading(false);
    } else {
      bootstrapSession();
    }
  }, []);

  if (loading) {
    return (
      <div className="flex-1 min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
        <span className="text-xs font-semibold uppercase tracking-wider text-indigo-400 animate-pulse">Initializing NexusERP Sandbox...</span>
      </div>
    );
  }

  // Handle simple client-side RBAC path protection
  const isAuthorized = () => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;

    // Check paths matching constraints
    if (pathname.startsWith('/audit-logs') && user.role !== 'SUPER_ADMIN') {
      return false;
    }
    if (pathname.startsWith('/employees') && !['MANAGER', 'ACCOUNTANT'].includes(user.role)) {
      return false;
    }
    if (pathname.startsWith('/finance') && !['MANAGER', 'ACCOUNTANT'].includes(user.role)) {
      return false;
    }
    if (pathname.startsWith('/forecasting') && !['MANAGER', 'ACCOUNTANT', 'WAREHOUSE_EMPLOYEE'].includes(user.role)) {
      return false;
    }
    if (pathname.startsWith('/customers') && !['MANAGER', 'SALES_EMPLOYEE'].includes(user.role)) {
      return false;
    }
    if (pathname.startsWith('/sales') && !['MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT'].includes(user.role)) {
      return false;
    }

    return true;
  };

  if (!isAuthorized()) {
    return (
      <div className="flex h-screen bg-slate-950">
        <Sidebar user={user} />
        <div className="flex-1 flex flex-col">
          <Topbar user={user} />
          <main className="flex-1 p-8 flex flex-col items-center justify-center text-center">
            <div className="p-4 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-2xl max-w-md">
              <h2 className="text-lg font-bold">Access Denied</h2>
              <p className="text-xs mt-2 text-rose-400/80 leading-relaxed">
                Your sandbox role **{user?.role.replace('_', ' ')}** does not have permission to access the route **{pathname}**. Use the profile switcher in the topbar to simulate another user role!
              </p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden">
      <Sidebar user={user} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar user={user} />
        <main className="flex-1 overflow-y-auto p-8 bg-slate-950/40 text-slate-100">
          {children}
        </main>
      </div>
    </div>
  );
}
