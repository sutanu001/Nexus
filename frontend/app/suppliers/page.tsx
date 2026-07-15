'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { Truck, ShoppingBag, Plus, Star, Calendar, FileText, CheckCircle, Package } from 'lucide-react';

interface Supplier {
  id: string;
  name: string;
  contactName: string | null;
  email: string;
  phone: string | null;
  leadTime: number;
  performanceScore: number;
}

interface PurchaseOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  supplier: { name: string };
  items: Array<{
    id: string;
    product: { name: string; sku: string };
    quantity: number;
    unitPrice: number;
  }>;
}

interface Product {
  id: string;
  name: string;
  purchasePrice: number;
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal forms
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [poItems, setPoItems] = useState<Array<{ productId: string; quantity: number; unitPrice: number }>>([
    { productId: '', quantity: 10, unitPrice: 0 }
  ]);

  // Suppliers Edit/Create
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [supplierForm, setSupplierForm] = useState({
    name: '',
    contactName: '',
    email: '',
    phone: '',
    address: '',
    leadTime: '5',
    performanceScore: '5.0'
  });

  // PO Edit/Delete
  const [editingPO, setEditingPO] = useState<PurchaseOrder | null>(null);
  const [showEditPOModal, setShowEditPOModal] = useState(false);
  const [editPOForm, setEditPOForm] = useState({ status: 'PENDING' });

  const startEditSupplier = (s: Supplier) => {
    setEditingSupplier(s);
    setSupplierForm({
      name: s.name,
      contactName: s.contactName || '',
      email: s.email,
      phone: s.phone || '',
      address: '',
      leadTime: String(s.leadTime),
      performanceScore: String(s.performanceScore)
    });
    setShowSupplierModal(true);
  };

  const handleSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSupplier) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/suppliers/${editingSupplier.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(supplierForm)
      });
      if (res.ok) {
        setShowSupplierModal(false);
        setEditingSupplier(null);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update supplier');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSupplier = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this supplier? This will also delete all products, stock movements, and purchase orders from this supplier to prevent foreign key errors.")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/suppliers/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete supplier');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startEditPO = (po: PurchaseOrder) => {
    setEditingPO(po);
    setEditPOForm({ status: po.status });
    setShowEditPOModal(true);
  };

  const handleEditPOSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPO) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/purchase-orders/${editingPO.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editPOForm)
      });
      if (res.ok) {
        setShowEditPOModal(false);
        setEditingPO(null);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update purchase order');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePO = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this purchase order? All items on this PO will also be removed.")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/purchase-orders/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete purchase order');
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

      const supRes = await fetch('http://localhost:4000/api/suppliers', { headers });
      setSuppliers(await supRes.json());

      const poRes = await fetch('http://localhost:4000/api/purchase-orders', { headers });
      setPurchaseOrders(await poRes.json());

      const prodRes = await fetch('http://localhost:4000/api/products', { headers });
      setProducts(await prodRes.json());
    } catch (err) {
      console.error('Failed to load supplier logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleProductSelect = (index: number, pId: string) => {
    const updated = [...poItems];
    updated[index].productId = pId;
    
    // Auto cost
    const prod = products.find(p => p.id === pId);
    if (prod) {
      updated[index].unitPrice = prod.purchasePrice;
    }
    setPoItems(updated);
  };

  const handleQtyChange = (index: number, qty: number) => {
    const updated = [...poItems];
    updated[index].quantity = qty;
    setPoItems(updated);
  };

  const handleAddRow = () => {
    setPoItems([...poItems, { productId: '', quantity: 10, unitPrice: 0 }]);
  };

  const handleRemoveRow = (index: number) => {
    setPoItems(poItems.filter((_, idx) => idx !== index));
  };

  const handleCreatePOSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch('http://localhost:4000/api/purchase-orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          supplierId: selectedSupplierId || suppliers[0]?.id,
          items: poItems.filter(item => item.productId !== '')
        })
      });

      if (res.ok) {
        setShowCreateModal(false);
        setPoItems([{ productId: '', quantity: 10, unitPrice: 0 }]);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to request purchase order');
      }
    } catch (err) {
      console.error('PO create error:', err);
    }
  };

  const handleReceivePO = async (id: string) => {
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/purchase-orders/receive/${id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update stock from shipment');
      }
    } catch (err) {
      console.error('PO receive error:', err);
    }
  };

  const getPOStatusBadge = (status: string) => {
    switch (status) {
      case 'RECEIVED': return <Badge variant="success">Received & Logged</Badge>;
      case 'PENDING': return <Badge variant="warning">Awaiting Shipment</Badge>;
      case 'APPROVED': return <Badge variant="info">Approved</Badge>;
      case 'CANCELLED': return <Badge variant="error">Cancelled</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Suppliers & Purchasing"
        description="Negotiate supplier pricing, track lead times, issue Purchase Orders, and receive stock shipments."
        actions={
          <button
            onClick={() => {
              if (suppliers.length > 0 && products.length > 0) {
                setSelectedSupplierId(suppliers[0].id);
                setPoItems([{ productId: products[0].id, quantity: 10, unitPrice: products[0].purchasePrice }]);
                setShowCreateModal(true);
              }
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 font-semibold"
          >
            <Plus className="w-4 h-4" /> Request Purchase Order
          </button>
        }
      />

      {/* Grid view */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Suppliers List */}
        <Card className="xl:col-span-1">
          <h2 className="text-base font-bold text-slate-200 mb-6">Partner Suppliers</h2>
          <div className="space-y-4">
            {suppliers.map((s) => (
              <div key={s.id} className="p-4 bg-slate-950/60 rounded-xl border border-slate-850 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="font-bold text-slate-200 text-sm">{s.name}</span>
                    <span className="block text-[10px] text-slate-500 mt-0.5">{s.email}</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400 font-bold text-xs bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {s.performanceScore.toFixed(1)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 border-t border-slate-900 pt-3 text-[10px] text-slate-400">
                  <div>
                    <span className="text-slate-500 block uppercase tracking-wider font-semibold">Lead Time</span>
                    <span className="text-slate-300 font-medium block mt-0.5">{s.leadTime} Days</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase tracking-wider font-semibold">Representative</span>
                    <span className="text-slate-300 font-medium block mt-0.5 truncate">{s.contactName || 'No Rep'}</span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-900 mt-2" onClick={(e) => e.stopPropagation()}>
                  <button 
                    onClick={(e) => { e.stopPropagation(); startEditSupplier(s); }}
                    className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2.5 py-0.5 rounded-lg transition font-semibold"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); handleDeleteSupplier(s.id); }}
                    className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[10px] px-2.5 py-0.5 rounded-lg transition font-semibold"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Purchase Orders List */}
        <Card className="xl:col-span-2">
          <h2 className="text-base font-bold text-slate-200 mb-6">Purchasing History</h2>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3 pr-2">PO Number</th>
                  <th className="py-3">Supplier</th>
                  <th className="py-3">Cost Amount</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Issued Date</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350">
                {purchaseOrders.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-900/10 transition-colors">
                    <td className="py-3.5 font-bold text-indigo-400">{po.orderNumber}</td>
                    <td className="py-3.5 font-semibold text-slate-200">{po.supplier?.name}</td>
                    <td className="py-3.5 font-bold text-slate-200">${po.totalAmount.toLocaleString()}</td>
                    <td className="py-3.5">{getPOStatusBadge(po.status)}</td>
                    <td className="py-3.5 text-slate-400">{new Date(po.createdAt).toLocaleDateString()}</td>
                    <td className="py-3.5 text-right flex justify-end gap-1.5 items-center" onClick={(e) => e.stopPropagation()}>
                      {po.status === 'PENDING' && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReceivePO(po.id); }}
                          className="bg-indigo-600/15 text-indigo-400 border border-indigo-500/25 px-2 py-0.5 rounded text-[9px] uppercase font-bold hover:bg-indigo-600 hover:text-white transition"
                        >
                          Receive
                        </button>
                      )}
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEditPO(po); }}
                        className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2 py-0.5 rounded-lg transition font-semibold"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeletePO(po.id); }}
                        className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[10px] px-2 py-0.5 rounded-lg transition font-semibold"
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

      {/* CREATE PURCHASE REQUEST MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Request Supplier Purchasing PO</h3>
            
            <form onSubmit={handleCreatePOSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5">Target Supplier</label>
                <select
                  value={selectedSupplierId}
                  onChange={(e) => setSelectedSupplierId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Purchase order items items row */}
              <div>
                <label className="block text-slate-400 mb-2 font-semibold">Order Items</label>
                <div className="space-y-3 max-h-40 overflow-y-auto pr-1">
                  {poItems.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-center">
                      <div className="flex-1">
                        <select
                          value={item.productId}
                          onChange={(e) => handleProductSelect(idx, e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                        >
                          <option value="">Select SKU Product</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (Cost: ${p.purchasePrice})</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-20">
                        <input
                          type="number" min="1" placeholder="Qty"
                          value={isNaN(item.quantity) ? '' : item.quantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            handleQtyChange(idx, isNaN(val) ? NaN : val);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 text-center focus:outline-none"
                        />
                      </div>
                      <div className="w-24 text-right font-bold text-slate-350 px-2">
                        ${((isNaN(item.quantity) ? 0 : item.quantity) * item.unitPrice).toFixed(2)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(idx)}
                        className="text-rose-400 hover:text-rose-350 font-bold px-2"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="mt-3 text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
                >
                  + Add Item Line
                </button>
              </div>

              {/* Total Summary */}
              <div className="border-t border-slate-850 pt-4 flex justify-between items-center text-sm font-bold text-slate-200">
                <span>Estimated Cost Amount:</span>
                <span className="text-xl text-indigo-400">
                  ${poItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowCreateModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  Confirm Purchase Request
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* EDIT SUPPLIER MODAL */}
      {showSupplierModal && editingSupplier && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4 font-semibold">Edit Supplier Details ({editingSupplier.name})</h3>
            <form onSubmit={handleSupplierSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5">Supplier Name</label>
                <input
                  type="text" required
                  value={supplierForm.name}
                  onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Representative Name</label>
                  <input
                    type="text"
                    value={supplierForm.contactName}
                    onChange={(e) => setSupplierForm({ ...supplierForm, contactName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Representative Email</label>
                  <input
                    type="email" required
                    value={supplierForm.email}
                    onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Lead Time (Days)</label>
                  <input
                    type="number" required
                    value={supplierForm.leadTime}
                    onChange={(e) => setSupplierForm({ ...supplierForm, leadTime: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Performance Score (1-5)</label>
                  <input
                    type="number" step="0.1" min="1" max="5" required
                    value={supplierForm.performanceScore}
                    onChange={(e) => setSupplierForm({ ...supplierForm, performanceScore: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => { setShowSupplierModal(false); setEditingSupplier(null); }}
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

      {/* EDIT PURCHASE ORDER STATUS MODAL */}
      {showEditPOModal && editingPO && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4 font-semibold font-mono">Edit PO Status ({editingPO.orderNumber})</h3>
            <form onSubmit={handleEditPOSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">Fulfillment Status</label>
                <select
                  value={editPOForm.status}
                  onChange={(e) => setEditPOForm({ status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="PENDING">PENDING (Awaiting Shipment)</option>
                  <option value="APPROVED">APPROVED (Purchase Requested)</option>
                  <option value="RECEIVED">RECEIVED (Hydrate Inventory)</option>
                  <option value="CANCELLED">CANCELLED (Void Order)</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => { setShowEditPOModal(false); setEditingPO(null); }}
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
