'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { Users, CreditCard, Clock, Calendar, CheckSquare, Plus, DollarSign } from 'lucide-react';

interface Employee {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  salary: number;
  status: string;
  department: { name: string };
  emergencyContact: string | null;
}

interface Payroll {
  id: string;
  month: string;
  baseSalary: number;
  bonus: number;
  deduction: number;
  netSalary: number;
  status: string;
  paidAt: string | null;
  employee: { name: string; email: string };
}

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrolls, setPayrolls] = useState<Payroll[]>([]);
  const [loading, setLoading] = useState(true);

  // Clock Attendance modal/form state
  const [showClockModal, setShowClockModal] = useState(false);
  const [clockEmployeeId, setClockEmployeeId] = useState('');
  const [clockStatus, setClockStatus] = useState('PRESENT');

  // Issue payroll modal
  const [showPayrollModal, setShowPayrollModal] = useState(false);
  const [payrollForm, setPayrollForm] = useState({
    employeeId: '',
    month: '2026-06',
    baseSalary: '',
    bonus: '0',
    deduction: '0'
  });

  // Employee Edit
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [employeeForm, setEmployeeForm] = useState({
    name: '',
    email: '',
    phone: '',
    salary: '3000',
    departmentId: '',
    status: 'ACTIVE',
    emergencyContact: ''
  });

  const startEditEmployee = (emp: Employee) => {
    setEditingEmployee(emp);
    setEmployeeForm({
      name: emp.name,
      email: emp.email,
      phone: emp.phone || '',
      salary: String(emp.salary),
      departmentId: '',
      status: emp.status,
      emergencyContact: emp.emergencyContact || ''
    });
    setShowEmployeeModal(true);
  };

  const handleEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/employees/${editingEmployee.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: employeeForm.name,
          email: employeeForm.email,
          phone: employeeForm.phone,
          salary: parseFloat(employeeForm.salary),
          status: employeeForm.status,
          emergencyContact: employeeForm.emergencyContact
        })
      });
      if (res.ok) {
        setShowEmployeeModal(false);
        setEditingEmployee(null);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update employee details');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this employee record? All their shift attendance records and pay slips will be permanently removed!")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/employees/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete employee record');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePayroll = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this payroll invoice log?")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/payroll/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete payroll record');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const empRes = await fetch('http://localhost:4000/api/employees', { headers });
      setEmployees(await empRes.json());

      const payRes = await fetch('http://localhost:4000/api/payroll', { headers });
      setPayrolls(await payRes.json());
    } catch (err) {
      console.error('Failed to load employee logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClockAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch('http://localhost:4000/api/employees/attendance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          employeeId: clockEmployeeId,
          status: clockStatus
        })
      });

      if (res.ok) {
        setShowClockModal(false);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to record shift attendance');
      }
    } catch (err) {
      console.error('Attendance submit error:', err);
    }
  };

  const handleIssuePayrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch('http://localhost:4000/api/payroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payrollForm)
      });

      if (res.ok) {
        setShowPayrollModal(false);
        setPayrollForm({ employeeId: '', month: '2026-06', baseSalary: '', bonus: '0', deduction: '0' });
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to issue payslip');
      }
    } catch (err) {
      console.error('Payroll issue error:', err);
    }
  };

  const handleReleasePayroll = async (id: string) => {
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/payroll/status/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'PAID' })
      });
      if (res.ok) {
        loadData();
      } else {
        alert('Failed to release salary');
      }
    } catch (err) {
      console.error('Release payroll error:', err);
    }
  };

  const handleSelectEmployeeForPayroll = (pId: string) => {
    const emp = employees.find(e => e.id === pId);
    setPayrollForm({
      ...payrollForm,
      employeeId: pId,
      baseSalary: emp ? String(emp.salary) : ''
    });
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Employees & Payroll"
        description="Oversee employee directories, clock shift attendances, generate payslips, and manage payouts."
        actions={
          <div className="flex gap-3">
            <button
              onClick={() => {
                if (employees.length > 0) {
                  setClockEmployeeId(employees[0].id);
                  setShowClockModal(true);
                }
              }}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs px-4 py-2.5 rounded-xl transition font-semibold"
            >
              Clock Shift Attendance
            </button>
            <button
              onClick={() => {
                if (employees.length > 0) {
                  setPayrollForm({
                    employeeId: employees[0].id,
                    month: '2026-06',
                    baseSalary: String(employees[0].salary),
                    bonus: '0',
                    deduction: '0'
                  });
                  setShowPayrollModal(true);
                }
              }}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 font-semibold"
            >
              <Plus className="w-4 h-4" /> Issue Payslip
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Card className="flex items-center gap-4">
          <div className="bg-sky-500/10 p-3 rounded-xl border border-sky-500/20 text-sky-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Active Staff</span>
            <span className="text-xl font-extrabold text-slate-200">{employees.length} Employees</span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-purple-500/10 p-3 rounded-xl border border-purple-500/20 text-purple-400">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Monthly Payroll commitment</span>
            <span className="text-xl font-extrabold text-slate-200">
              ${employees.reduce((acc, e) => acc + e.salary, 0).toLocaleString()}
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-400">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Pending Approvals</span>
            <span className="text-xl font-extrabold text-amber-400">
              {payrolls.filter(p => p.status === 'PENDING').length} Payslips
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        
        {/* Employees list */}
        <Card>
          <h2 className="text-base font-bold text-slate-200 mb-6">Staff Directory</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3">Name</th>
                  <th className="py-3">Department</th>
                  <th className="py-3">Monthly Wage</th>
                  <th className="py-3">Status</th>
                  <th className="py-3 text-right">Emergency Phone</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350">
                {employees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-slate-900/10 transition-colors">
                    <td className="py-3.5 font-bold text-slate-200">
                      {emp.name}
                      <span className="block text-[10px] text-slate-500 font-normal">{emp.email}</span>
                    </td>
                    <td className="py-3.5 text-slate-400">{emp.department?.name}</td>
                    <td className="py-3.5 font-bold text-slate-300">${emp.salary.toLocaleString()}</td>
                    <td className="py-3.5">
                      <Badge variant={emp.status === 'ACTIVE' ? 'success' : 'neutral'}>
                        {emp.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right text-slate-400 font-mono">{emp.phone || '+1 (555) 2341'}</td>
                    <td className="py-3.5 text-right flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEditEmployee(emp); }}
                        className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteEmployee(emp.id); }}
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

        {/* Payroll History */}
        <Card>
          <h2 className="text-base font-bold text-slate-200 mb-6">Payslip Payout History</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3">Employee</th>
                  <th className="py-3">Month</th>
                  <th className="py-3">Net Salary</th>
                  <th className="py-3">Status</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350">
                {payrolls.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/10 transition-colors">
                    <td className="py-3.5 font-bold text-slate-205">{p.employee?.name}</td>
                    <td className="py-3.5 text-slate-400 font-mono">{p.month}</td>
                    <td className="py-3.5 font-bold text-slate-200">${p.netSalary.toLocaleString()}</td>
                    <td className="py-3.5">
                      <Badge variant={p.status === 'PAID' ? 'success' : 'warning'}>
                        {p.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 text-right flex justify-end gap-1.5 items-center" onClick={(e) => e.stopPropagation()}>
                      {p.status === 'PENDING' ? (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReleasePayroll(p.id); }}
                          className="bg-emerald-600/15 text-emerald-400 border border-emerald-500/20 px-2.5 py-1 rounded text-[10px] uppercase font-bold hover:bg-emerald-600 hover:text-white transition"
                        >
                          Release Salary
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">Disbursed</span>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeletePayroll(p.id); }}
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
      </div>

      {/* CLOCK SHIFT ATTENDANCE MODAL */}
      {showClockModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Clock Shift Attendance</h3>
            
            <form onSubmit={handleClockAttendanceSubmit} className="space-y-4 text-xs text-slate-355">
              <div>
                <label className="block text-slate-400 mb-1.5">Select Employee Staff</label>
                <select
                  value={clockEmployeeId}
                  onChange={(e) => setClockEmployeeId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Shift Status</label>
                <select
                  value={clockStatus}
                  onChange={(e) => setClockStatus(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="PRESENT">Present (On Time)</option>
                  <option value="LATE">Late Clock-in</option>
                  <option value="ABSENT">Absent Shift</option>
                  <option value="LEAVE">Approved Leave</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowClockModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  Confirm Clock-in
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* ISSUE PAYSLIP MODAL */}
      {showPayrollModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Issue Monthly Payslip</h3>
            
            <form onSubmit={handleIssuePayrollSubmit} className="space-y-4 text-xs text-slate-355">
              <div>
                <label className="block text-slate-400 mb-1.5">Select Employee</label>
                <select
                  value={payrollForm.employeeId}
                  onChange={(e) => handleSelectEmployeeForPayroll(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="">Choose Staff...</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>{emp.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Target Month</label>
                  <input
                    type="text" required placeholder="e.g. 2026-06"
                    value={payrollForm.month}
                    onChange={(e) => setPayrollForm({ ...payrollForm, month: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Base Monthly Salary ($)</label>
                  <input
                    type="number" required placeholder="e.g. 4500"
                    value={payrollForm.baseSalary}
                    onChange={(e) => setPayrollForm({ ...payrollForm, baseSalary: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Overtime Bonus ($)</label>
                  <input
                    type="number" placeholder="0"
                    value={payrollForm.bonus}
                    onChange={(e) => setPayrollForm({ ...payrollForm, bonus: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Taxes / Deductions ($)</label>
                  <input
                    type="number" placeholder="0"
                    value={payrollForm.deduction}
                    onChange={(e) => setPayrollForm({ ...payrollForm, deduction: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowPayrollModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* EDIT EMPLOYEE MODAL */}
      {showEmployeeModal && editingEmployee && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Edit Staff File Details ({editingEmployee.name})</h3>
            <form onSubmit={handleEmployeeSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">Staff Full Name</label>
                <input
                  type="text" required
                  value={employeeForm.name}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5 font-semibold">Email Address</label>
                  <input
                    type="email" required
                    value={employeeForm.email}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5 font-semibold">Phone Number</label>
                  <input
                    type="text"
                    value={employeeForm.phone}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, phone: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5 font-semibold">Monthly Salary ($)</label>
                  <input
                    type="number" required
                    value={employeeForm.salary}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, salary: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5 font-semibold">Employment Status</label>
                  <select
                    value={employeeForm.status}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, status: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="LEAVE">LEAVE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">Emergency Contact Info</label>
                <input
                  type="text" placeholder="e.g. Spouse: +1 (555) 9091"
                  value={employeeForm.emergencyContact}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, emergencyContact: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => { setShowEmployeeModal(false); setEditingEmployee(null); }}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
