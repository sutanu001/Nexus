'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { Users, UserPlus, PhoneCall, AlertOctagon, HeartHandshake, History, Send } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  loyaltyPoints: number;
  balance: number;
  churnRisk: string;
  segment: string;
  timelines: Array<{
    id: string;
    activity: string;
    timestamp: string;
  }>;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [timelineActivity, setTimelineActivity] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [customerForm, setCustomerForm] = useState({
    name: '',
    email: '',
    phone: '',
    loyaltyPoints: '0',
    balance: '0'
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Trigger segmentation evaluation which calculates RFM metrics on Backend/Python Service
      const res = await fetch('http://localhost:4000/api/customers/segmentation', { headers });
      const segmentedData = await res.json();

      // Fetch customer timelines details
      const cRes = await fetch('http://localhost:4000/api/customers', { headers });
      const rawCustomers: Customer[] = await cRes.json();

      // Merge segmented details back
      const merged = rawCustomers.map(rc => {
        const seg = segmentedData.find((s: any) => s.id === rc.id);
        if (seg) {
          return {
            ...rc,
            churnRisk: seg.churnRisk,
            segment: seg.segment
          };
        }
        return rc;
      });

      setCustomers(merged);
      if (merged.length > 0) {
        setSelectedCustomerId(merged[0].id);
      }
    } catch (err) {
      console.error('Failed to load customers data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const startEditCustomer = (c: Customer) => {
    setEditingCustomer(c);
    setCustomerForm({
      name: c.name,
      email: c.email,
      phone: c.phone || '',
      loyaltyPoints: String(c.loyaltyPoints || 0),
      balance: String(c.balance || 0)
    });
    setShowAddModal(true);
  };

  const closeCustomerModal = () => {
    setShowAddModal(false);
    setEditingCustomer(null);
    setCustomerForm({ name: '', email: '', phone: '', loyaltyPoints: '0', balance: '0' });
  };

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const url = editingCustomer 
        ? `http://localhost:4000/api/customers/${editingCustomer.id}`
        : 'http://localhost:4000/api/customers';
      const method = editingCustomer ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(customerForm)
      });

      if (res.ok) {
        closeCustomerModal();
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to save customer profile');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this customer? This will cascade-delete their entire history of orders, invoices, and activity logs!")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/customers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete customer');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!timelineActivity) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/customers/activity/${selectedCustomerId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ activity: timelineActivity })
      });

      if (res.ok) {
        setTimelineActivity('');
        loadData();
      } else {
        alert('Failed to log timeline event');
      }
    } catch (err) {
      console.error('Timeline logging error:', err);
    }
  };

  const getSegmentBadge = (segment: string) => {
    switch (segment) {
      case 'VIP': return <Badge variant="success">VIP Client</Badge>;
      case 'NEW': return <Badge variant="info">New Account</Badge>;
      case 'CHURNED': return <Badge variant="error">Churned</Badge>;
      case 'CHURN RISK': return <Badge variant="warning">Churn Risk</Badge>;
      default: return <Badge variant="neutral">{segment}</Badge>;
    }
  };

  const getChurnRiskBadge = (risk: string) => {
    switch (risk) {
      case 'LOW': return <span className="text-emerald-400 text-xs font-semibold">Low Risk</span>;
      case 'MEDIUM': return <span className="text-amber-400 text-xs font-semibold">Medium Risk</span>;
      case 'HIGH': return <span className="text-rose-400 text-xs font-semibold">High Warning</span>;
      default: return <span className="text-slate-400 text-xs font-semibold">{risk}</span>;
    }
  };

  const activeCustomer = customers.find(c => c.id === selectedCustomerId);

  return (
    <div className="space-y-8">
      <PageHeader
        title="CRM Customer Relationships"
        description="Review customer lifetime values, analyze churn risk indexes, map loyalties, and manage log timelines."
        actions={
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 font-semibold"
          >
            <UserPlus className="w-4 h-4" /> Add CRM Profile
          </button>
        }
      />

      {/* Grid metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <Card className="flex items-center gap-4">
          <div className="bg-sky-500/10 p-3 rounded-xl border border-sky-500/20 text-sky-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">CRM Profiles</span>
            <span className="text-xl font-extrabold text-slate-200">{customers.length} Accounts</span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-emerald-400">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">VIP Segment</span>
            <span className="text-xl font-extrabold text-emerald-400">
              {customers.filter(c => c.segment === 'VIP').length} Clients
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 text-rose-400">
            <AlertOctagon className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">High Churn Alert</span>
            <span className="text-xl font-extrabold text-rose-400">
              {customers.filter(c => c.churnRisk === 'HIGH').length} Warnings
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-400">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total Outstanding</span>
            <span className="text-xl font-extrabold text-amber-450">
              ${customers.reduce((acc, c) => acc + c.balance, 0).toLocaleString()}
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Customer Directory */}
        <Card className="xl:col-span-2">
          <h2 className="text-base font-bold text-slate-200 mb-6">CRM Directory</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3">Client Name</th>
                  <th className="py-3">Loyalty Points</th>
                  <th className="py-3">Outstanding Debt</th>
                  <th className="py-3">AI Segment</th>
                  <th className="py-3">AI Churn Risk</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350">
                {customers.map((c) => (
                  <tr 
                    key={c.id} 
                    onClick={() => setSelectedCustomerId(c.id)}
                    className={`hover:bg-slate-900/10 transition-colors cursor-pointer ${
                      selectedCustomerId === c.id ? 'bg-indigo-500/5' : ''
                    }`}
                  >
                    <td className="py-3.5 font-bold text-slate-200">
                      {c.name}
                      <span className="block text-[10px] text-slate-500 font-normal">{c.email}</span>
                    </td>
                    <td className="py-3.5 font-mono text-slate-400">{c.loyaltyPoints} Pts</td>
                    <td className={`py-3.5 font-bold ${c.balance > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                      ${c.balance.toLocaleString()}
                    </td>
                    <td className="py-3.5">{getSegmentBadge(c.segment)}</td>
                    <td className="py-3.5">{getChurnRiskBadge(c.churnRisk)}</td>
                    <td className="py-3.5 text-right flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={(e) => { e.stopPropagation(); setSelectedCustomerId(c.id); }}
                        className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                      >
                        Timeline
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEditCustomer(c); }}
                        className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteCustomer(c.id); }}
                        className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Timeline CRM */}
        <Card>
          <div className="flex items-center gap-2 mb-6">
            <History className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-slate-200">Client Touchpoint Timeline</h2>
          </div>

          {activeCustomer ? (
            <div className="space-y-6">
              {/* Profile card summary */}
              <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl">
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block">Inspecting Profile</span>
                <span className="font-bold text-slate-200 text-sm block mt-1">{activeCustomer.name}</span>
                <span className="text-xs text-slate-450 block truncate">{activeCustomer.email}</span>
              </div>

              {/* Record custom timeline activity form */}
              <form onSubmit={handleLogActivity} className="flex gap-2">
                <input
                  type="text" required placeholder="Log client interaction (e.g. support call)..."
                  value={timelineActivity}
                  onChange={(e) => setTimelineActivity(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-slate-200"
                />
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white p-2 rounded-xl transition flex items-center justify-center"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              {/* History events */}
              <div className="space-y-4 max-h-[220px] overflow-y-auto pr-1">
                {activeCustomer.timelines.map((t) => (
                  <div key={t.id} className="pl-4 border-l-2 border-slate-800 relative">
                    <span className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-indigo-500 border-2 border-slate-950"></span>
                    <p className="text-xs font-medium text-slate-300 leading-normal">{t.activity}</p>
                    <span className="text-[9px] text-slate-500 font-semibold block mt-1">
                      {new Date(t.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
                {activeCustomer.timelines.length === 0 && (
                  <span className="text-slate-650 italic text-xs block text-center">No interactions logged.</span>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-xs text-slate-650">Select a customer profile to inspect timeline events.</div>
          )}
        </Card>
      </div>

      {/* ADD CUSTOMER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">
              {editingCustomer ? 'Edit CRM Customer Profile' : 'Add CRM Customer'}
            </h3>
            <form onSubmit={handleAddCustomer} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5">Full Name / Corporate Entity</label>
                <input
                  type="text" required placeholder="e.g. Sora Retail Inc"
                  value={customerForm.name}
                  onChange={(e) => setCustomerForm({ ...customerForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Email Address</label>
                <input
                  type="email" required placeholder="e.g. sales@sora.com"
                  value={customerForm.email}
                  onChange={(e) => setCustomerForm({ ...customerForm, email: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Phone Number (Optional)</label>
                <input
                  type="text" placeholder="e.g. +1 555-0909"
                  value={customerForm.phone}
                  onChange={(e) => setCustomerForm({ ...customerForm, phone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              {editingCustomer && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-slate-400 mb-1.5">Loyalty Points</label>
                    <input
                      type="number"
                      value={customerForm.loyaltyPoints}
                      onChange={(e) => setCustomerForm({ ...customerForm, loyaltyPoints: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1.5">Outstanding Debt ($)</label>
                    <input
                      type="number" step="0.01"
                      value={customerForm.balance}
                      onChange={(e) => setCustomerForm({ ...customerForm, balance: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={closeCustomerModal}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  {editingCustomer ? 'Save Changes' : 'Save Profile'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
