'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import { DollarSign, Wallet, FileText, ArrowDownRight, ArrowUpRight, Plus, Calendar } from 'lucide-react';

const COLORS = ['#fb7185', '#fbbf24', '#f43f5e', '#a78bfa', '#38bdf8', '#34d399', '#f472b6'];

interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string | null;
  date: string;
}

interface FinanceSummary {
  totalRevenue: number;
  totalExpenses: number;
  netProfit: number;
  inventoryVal: number;
  outstandingPayments: number;
}

export default function FinancePage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<FinanceSummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Form Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    category: 'Utilities',
    amount: '',
    description: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const sumRes = await fetch('http://localhost:4000/api/finance/summary', { headers });
      setSummary(await sumRes.json());

      const expRes = await fetch('http://localhost:4000/api/expenses', { headers });
      setExpenses(await expRes.json());
    } catch (err) {
      console.error('Failed to load finance page data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const startEditExpense = (exp: Expense) => {
    setEditingExpense(exp);
    setExpenseForm({
      category: exp.category,
      amount: String(exp.amount),
      description: exp.description || ''
    });
    setShowAddModal(true);
  };

  const closeExpenseModal = () => {
    setShowAddModal(false);
    setEditingExpense(null);
    setExpenseForm({ category: 'Utilities', amount: '', description: '' });
  };

  const handleAddExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const url = editingExpense 
        ? `http://localhost:4000/api/expenses/${editingExpense.id}`
        : 'http://localhost:4000/api/expenses';
      const method = editingExpense ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          category: expenseForm.category,
          amount: parseFloat(expenseForm.amount),
          description: expenseForm.description
        })
      });

      if (res.ok) {
        closeExpenseModal();
        loadData();
      } else {
        alert('Failed to save expense');
      }
    } catch (err) {
      console.error('Expense action error:', err);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this expense entry?")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/expenses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        alert('Failed to delete expense');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Prepare chart data: Category expenses distribution
  const expenseMap: Record<string, number> = {};
  expenses.forEach(e => {
    expenseMap[e.category] = (expenseMap[e.category] || 0) + e.amount;
  });
  const expenseChartData = Object.entries(expenseMap).map(([name, value]) => ({ name, value }));

  // Month-by-month cashflow comparison (Income Statement)
  const incomeStatementData = [
    { name: 'Mar', Revenue: 11200, Expenses: 4100, Profit: 7100 },
    { name: 'Apr', Revenue: 10800, Expenses: 4500, Profit: 6300 },
    { name: 'May', Revenue: 12450, Expenses: 3200, Profit: 9250 },
    { name: 'Jun', Revenue: summary?.totalRevenue || 12450, Expenses: summary?.totalExpenses || 3350, Profit: summary?.netProfit || 9100 }
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Finance & Expenses"
        description="Verify balance sheets, record operational expenditures, and track corporate profit ledgers."
        actions={
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 font-semibold"
          >
            <Plus className="w-4 h-4" /> Record Expense
          </button>
        }
      />

      {/* Financial Summary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <Card className="flex items-center gap-4">
          <div className="bg-sky-500/10 p-3 rounded-xl border border-sky-500/20 text-sky-400">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total Revenue Asset</span>
            <span className="text-xl font-extrabold text-slate-200">
              ${(summary?.totalRevenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-rose-500/10 p-3 rounded-xl border border-rose-500/20 text-rose-400">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Operating Expenses</span>
            <span className="text-xl font-extrabold text-rose-400">
              ${(summary?.totalExpenses || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-emerald-400">
            <ArrowUpRight className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Net Profit Margin</span>
            <span className="text-xl font-extrabold text-emerald-400">
              ${(summary?.netProfit || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-400">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Stock Valuation Assets</span>
            <span className="text-xl font-extrabold text-slate-200">
              ${(summary?.inventoryVal || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Income Statement (Revenue vs Expenses vs Profit) */}
        <Card className="xl:col-span-2">
          <h2 className="text-base font-bold text-slate-200 mb-6">Income Statement Cash Flow</h2>
          <div className="h-80 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeStatementData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="name" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#cbd5e1' }} />
                <Legend wrapperStyle={{ color: '#94a3b8' }} />
                <Bar dataKey="Revenue" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Expenses" fill="#fb7185" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Profit" fill="#34d399" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Expenses Distribution */}
        <Card>
          <h2 className="text-base font-bold text-slate-200 mb-6">Operating Expense Allocation</h2>
          <div className="h-48 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseChartData.length > 0 ? expenseChartData : [{ name: 'Rent', value: 2000 }]}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {expenseChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `$${value}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 space-y-2 text-xs max-h-40 overflow-y-auto pr-1">
            {expenseChartData.map((item, index) => (
              <div key={item.name} className="flex items-center justify-between border-b border-slate-850 pb-2">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                  <span className="text-slate-400">{item.name}</span>
                </div>
                <span className="font-bold text-slate-200">${item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Operating Expense ledger list */}
      <Card>
        <h2 className="text-base font-bold text-slate-200 mb-6">Operating Expense Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-550 font-medium">
                <th className="py-3">Date</th>
                <th className="py-3">Category</th>
                <th className="py-3">Description</th>
                <th className="py-3 text-right">Amount</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 text-slate-350">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-900/10 transition-colors">
                  <td className="py-3.5 text-slate-400 font-mono">{new Date(exp.date).toLocaleDateString()}</td>
                  <td className="py-3.5 font-bold text-indigo-400">{exp.category}</td>
                  <td className="py-3.5 text-slate-455 leading-relaxed">{exp.description || 'Operating Payment'}</td>
                  <td className="py-3.5 text-right font-extrabold text-rose-450">
                    -${exp.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>
                  <td className="py-3.5 text-right flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                    <button 
                      onClick={(e) => { e.stopPropagation(); startEditExpense(exp); }}
                      className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                    >
                      Edit
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDeleteExpense(exp.id); }}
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

      {/* RECORD OPERATING EXPENSE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">
              {editingExpense ? 'Edit Operating Expense' : 'Record Operating Expense'}
            </h3>
            
            <form onSubmit={handleAddExpenseSubmit} className="space-y-4 text-xs text-slate-355">
              <div>
                <label className="block text-slate-400 mb-1.5">Expense Category</label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="Rent">Rent Payment</option>
                  <option value="Utilities">Utilities (Water, Power)</option>
                  <option value="Fuel">Logistics Fuel</option>
                  <option value="Office supplies">Office Supplies</option>
                  <option value="Internet">Internet / Software SaaS</option>
                  <option value="Marketing">Marketing / Advertisement</option>
                  <option value="Travel">Business Travel</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Expense Cost Amount ($)</label>
                <input
                  type="number" required step="0.01" min="0.01" placeholder="e.g. 350.00"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Expenditure Notes</label>
                <textarea
                  placeholder="Describe what this cost was for..."
                  value={expenseForm.description}
                  onChange={(e) => setExpenseForm({ ...expenseForm, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none h-20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={closeExpenseModal}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  {editingExpense ? 'Save Changes' : 'Log Expense'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
