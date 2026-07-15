'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  Users, 
  Truck, 
  UserSquare2, 
  DollarSign, 
  MessageSquareCode, 
  TrendingUp, 
  History, 
  Settings as SettingsIcon,
  ShieldCheck
} from 'lucide-react';

interface SidebarProps {
  user: {
    name: string;
    role: string;
  } | null;
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const role = user?.role || 'SUPER_ADMIN';

  // Navigation config with RBAC rules
  const allNavItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'WAREHOUSE_EMPLOYEE', 'ACCOUNTANT'] },
    { name: 'Products & Inventory', path: '/products', icon: Package, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'WAREHOUSE_EMPLOYEE', 'ACCOUNTANT'] },
    { name: 'Sales & Invoices', path: '/sales', icon: ShoppingCart, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT'] },
    { name: 'Customers CRM', path: '/customers', icon: Users, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE'] },
    { name: 'Suppliers & Purchasing', path: '/suppliers', icon: Truck, roles: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'WAREHOUSE_EMPLOYEE'] },
    { name: 'Employees & Payroll', path: '/employees', icon: UserSquare2, roles: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT'] },
    { name: 'Finance & Expenses', path: '/finance', icon: DollarSign, roles: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT'] },
    { name: 'AI Chat Assistant', path: '/ai-assistant', icon: MessageSquareCode, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'WAREHOUSE_EMPLOYEE', 'ACCOUNTANT'] },
    { name: 'AI Forecasting', path: '/forecasting', icon: TrendingUp, roles: ['SUPER_ADMIN', 'MANAGER', 'ACCOUNTANT', 'WAREHOUSE_EMPLOYEE'] },
    { name: 'Audit Logs', path: '/audit-logs', icon: History, roles: ['SUPER_ADMIN'] },
    { name: 'Settings', path: '/settings', icon: SettingsIcon, roles: ['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE', 'WAREHOUSE_EMPLOYEE', 'ACCOUNTANT'] },
  ];

  // Filter items based on active role
  const allowedNavItems = allNavItems.filter(item => {
    if (role === 'SUPER_ADMIN') return true;
    return item.roles.includes(role);
  });

  const getRoleColor = (r: string) => {
    switch (r) {
      case 'SUPER_ADMIN': return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
      case 'MANAGER': return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
      case 'ACCOUNTANT': return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
      case 'SALES_EMPLOYEE': return 'bg-sky-500/20 text-sky-400 border border-sky-500/30';
      case 'WAREHOUSE_EMPLOYEE': return 'bg-purple-500/20 text-purple-400 border border-purple-500/30';
      default: return 'bg-slate-500/20 text-slate-400 border border-slate-500/30';
    }
  };

  return (
    <div className="flex flex-col w-64 bg-slate-900 border-r border-slate-800 text-slate-100 min-h-screen">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="bg-gradient-to-tr from-sky-500 to-indigo-600 p-2.5 rounded-xl shadow-lg shadow-indigo-500/20 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <div>
          <span className="font-bold text-lg tracking-wide bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">NexusERP AI</span>
          <span className="block text-[10px] text-slate-500 font-semibold tracking-wider uppercase">Business OS</span>
        </div>
      </div>

      {/* Current User Role Details */}
      <div className="p-4 mx-4 mt-4 bg-slate-950/60 rounded-xl border border-slate-800/80">
        <span className="text-xs text-slate-500 font-medium block">Active User</span>
        <span className="font-semibold text-slate-200 text-sm block truncate">{user?.name || 'Loading user...'}</span>
        <span className={`inline-block text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full mt-2 uppercase ${getRoleColor(role)}`}>
          {role.replace('_', ' ')}
        </span>
      </div>

      {/* Nav List */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {allowedNavItems.map((item) => {
          const isActive = pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${
                isActive 
                  ? 'bg-gradient-to-r from-sky-600/90 to-indigo-600/90 text-white shadow-lg shadow-indigo-500/10'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`}
            >
              <Icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-105 ${
                isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'
              }`} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer System Version */}
      <div className="p-4 border-t border-slate-800 text-center text-xs text-slate-600">
        <span>v1.0.0 (Local Engine)</span>
      </div>
    </div>
  );
}
