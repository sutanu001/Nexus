'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { Settings as SettingsIcon, Building2, Shield, Warehouse, Mail, FileCheck } from 'lucide-react';

interface CompanyInfo {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  currency: string;
  taxRate: number;
}

export default function SettingsPage() {
  const [company, setCompany] = useState<CompanyInfo>({
    name: 'Nexus Tech & Goods LLC',
    address: '100 Silicon Valley Way, San Jose, CA',
    phone: '+1 (555) 019-2834',
    email: 'contact@nexustech.com',
    currency: 'USD',
    taxRate: 0.15
  });

  const [loading, setLoading] = useState(false);

  // Hardcoded role configuration table (for RBAC inspection)
  const rolePermissions = [
    { role: 'SUPER_ADMIN', desc: 'System owner. Access to all modules, config settings, and ledgers.', products: 'Write/Read', sales: 'Write/Read', payroll: 'Write/Read', finance: 'Write/Read', audit: 'Read' },
    { role: 'MANAGER', desc: 'Operations lead. Approves purchase requests, updates inventory levels.', products: 'Write/Read', sales: 'Read Only', payroll: 'Hidden', finance: 'Read Only', audit: 'Hidden' },
    { role: 'SALES_EMPLOYEE', desc: 'POS salesperson. Creates sales invoices, logs CRM activity.', products: 'Read Only', sales: 'Write/Read', payroll: 'Hidden', finance: 'Hidden', audit: 'Hidden' },
    { role: 'WAREHOUSE_EMPLOYEE', desc: 'Logistics controller. Updates stock counts, registers POs.', products: 'Write/Read', sales: 'Hidden', payroll: 'Hidden', finance: 'Hidden', audit: 'Hidden' },
    { role: 'ACCOUNTANT', desc: 'Financial auditor. Manages payroll distributions and records expenses.', products: 'Read Only', sales: 'Read Only', payroll: 'Write/Read', fill: 'Write/Read', finance: 'Write/Read', audit: 'Hidden' },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="ERP System Settings"
        description="Configure corporate profiles, active currency symbols, default sales tax percentages, and inspect RBAC rules."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Company Settings */}
        <Card className="xl:col-span-1 space-y-4">
          <div className="flex items-center gap-2 mb-4 text-indigo-400">
            <Building2 className="w-5 h-5" />
            <h2 className="text-sm font-bold text-slate-200">Company Profile</h2>
          </div>

          <div className="space-y-4 text-xs text-slate-350">
            <div>
              <label className="block text-slate-500 mb-1.5 font-semibold">Legal Entity Name</label>
              <input
                type="text"
                value={company.name}
                onChange={(e) => setCompany({ ...company, name: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1.5 font-semibold">Street Address</label>
              <input
                type="text"
                value={company.address || ''}
                onChange={(e) => setCompany({ ...company, address: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-500 mb-1.5 font-semibold">Currency Code</label>
                <select
                  value={company.currency}
                  onChange={(e) => setCompany({ ...company, currency: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1.5 font-semibold">Sales Tax Rate (%)</label>
                <input
                  type="number" step="0.01"
                  value={company.taxRate * 100}
                  onChange={(e) => setCompany({ ...company, taxRate: parseFloat(e.target.value) / 100 })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-3">
              <button 
                type="button" 
                onClick={() => alert('Demo settings saved locally.')}
                className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2.5 rounded-xl transition text-center"
              >
                Save Settings
              </button>
            </div>
          </div>
        </Card>

        {/* RBAC Rules Matrix */}
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-indigo-400">
              <Shield className="w-5 h-5" />
              <h2 className="text-sm font-bold text-slate-200">Role-Based Access Control (RBAC) Matrix</h2>
            </div>
            <Badge variant="info">Sandbox Enforced</Badge>
          </div>

          <div className="overflow-x-auto text-xs">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3">Role</th>
                  <th className="py-3">Products</th>
                  <th className="py-3">Sales / CRM</th>
                  <th className="py-3">Staff / Payroll</th>
                  <th className="py-3">Finance / Ledgers</th>
                  <th className="py-3 text-right">Audit Trails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350 leading-relaxed">
                {rolePermissions.map((row) => (
                  <tr key={row.role} className="hover:bg-slate-900/10 transition-colors">
                    <td className="py-3.5 font-bold text-indigo-400">
                      {row.role.replace('_', ' ')}
                      <span className="block text-[9px] text-slate-550 font-normal max-w-xs">{row.desc}</span>
                    </td>
                    <td className="py-3.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        row.products.includes('Write') ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-900 text-slate-500'
                      }`}>{row.products}</span>
                    </td>
                    <td className="py-3.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        row.sales.includes('Write') ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-900 text-slate-500'
                      }`}>{row.sales}</span>
                    </td>
                    <td className="py-3.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        row.payroll.includes('Write') ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-900 text-slate-500'
                      }`}>{row.payroll}</span>
                    </td>
                    <td className="py-3.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        row.finance.includes('Write') ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-900 text-slate-500'
                      }`}>{row.finance}</span>
                    </td>
                    <td className="py-3.5 text-right">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                        row.audit.includes('Read') ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-900 text-slate-550'
                      }`}>{row.audit}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
