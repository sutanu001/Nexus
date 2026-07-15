'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { ShoppingCart, DollarSign, Sparkles, Plus, CheckCircle, Clock, AlertTriangle, ArrowRight } from 'lucide-react';

interface SalesOrder {
  id: string;
  orderNumber: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  customer: { name: string; email: string };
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
  sku: string;
  sellingPrice: number;
}

interface Customer {
  id: string;
  name: string;
}

export default function SalesPage() {
  const [sales, setSales] = useState<SalesOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  // Cross Sell state
  const [selectedProductId, setSelectedProductId] = useState('');
  const [crossSells, setCrossSells] = useState<any[]>([]);

  // Modal form
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [editingOrder, setEditingOrder] = useState<SalesOrder | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ status: 'PENDING', paymentStatus: 'UNPAID' });
  const [orderItems, setOrderItems] = useState<Array<{ productId: string; quantity: number; unitPrice: number }>>([
    { productId: '', quantity: 1, unitPrice: 0 }
  ]);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const salesRes = await fetch('http://localhost:4000/api/sales', { headers });
      setSales(await salesRes.json());

      const prodRes = await fetch('http://localhost:4000/api/products', { headers });
      const prods = await prodRes.json();
      setProducts(prods);
      if (prods.length > 0) {
        setSelectedProductId(prods[0].id);
      }

      const custRes = await fetch('http://localhost:4000/api/customers', { headers });
      setCustomers(await custRes.json());
    } catch (err) {
      console.error('Failed to load sales page data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCrossSells = async (prodId: string) => {
    if (!prodId) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/sales/cross-sell/${prodId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCrossSells(data);
      }
    } catch (err) {
      console.error('Failed to load cross sells:', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    fetchCrossSells(selectedProductId);
  }, [selectedProductId]);

  const handleProductSelectForCrossSell = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedProductId(e.target.value);
  };

  const handleItemProductChange = (index: number, pId: string) => {
    const updated = [...orderItems];
    updated[index].productId = pId;
    
    // Auto populate selling price
    const prod = products.find(p => p.id === pId);
    if (prod) {
      updated[index].unitPrice = prod.sellingPrice;
    }
    setOrderItems(updated);
  };

  const handleItemQtyChange = (index: number, qty: number) => {
    const updated = [...orderItems];
    updated[index].quantity = qty;
    setOrderItems(updated);
  };

  const handleAddItemRow = () => {
    setOrderItems([...orderItems, { productId: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveItemRow = (index: number) => {
    setOrderItems(orderItems.filter((_, idx) => idx !== index));
  };

  const startEditOrder = (order: SalesOrder) => {
    setEditingOrder(order);
    setEditForm({ status: order.status, paymentStatus: order.paymentStatus });
    setShowEditModal(true);
  };

  const handleEditOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/sales/${editingOrder.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        setShowEditModal(false);
        setEditingOrder(null);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update order status');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this sales order? All items on this order will also be deleted.")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/sales/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete sales order');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch('http://localhost:4000/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          customerId: selectedCustomerId || customers[0]?.id,
          items: orderItems.filter(item => item.productId !== '')
        })
      });

      if (res.ok) {
        setShowCreateModal(false);
        setOrderItems([{ productId: '', quantity: 1, unitPrice: 0 }]);
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to create invoice order');
      }
    } catch (err) {
      console.error('Order creation error:', err);
    }
  };

  const getPaymentStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID': return <Badge variant="success">Paid</Badge>;
      case 'PARTIAL': return <Badge variant="warning">Partial</Badge>;
      case 'UNPAID': return <Badge variant="error">Unpaid</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'DELIVERED': return <Badge variant="success">Delivered</Badge>;
      case 'SHIPPED': return <Badge variant="info">Shipped</Badge>;
      case 'PENDING': return <Badge variant="warning">Pending</Badge>;
      case 'CANCELLED': return <Badge variant="error">Cancelled</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Sales Invoicing & Orders"
        description="Monitor point of sales, print client invoices, track pending logistics, and view AI recommendations."
        actions={
          <button 
            onClick={() => {
              if (customers.length > 0 && products.length > 0) {
                setSelectedCustomerId(customers[0].id);
                setOrderItems([{ productId: products[0].id, quantity: 1, unitPrice: products[0].sellingPrice }]);
                setShowCreateModal(true);
              }
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 font-semibold"
          >
            <Plus className="w-4 h-4" /> Create Invoice
          </button>
        }
      />

      {/* Stats bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <Card className="flex items-center gap-4">
          <div className="bg-sky-500/10 p-3 rounded-xl border border-sky-500/20 text-sky-400">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total Invoices</span>
            <span className="text-xl font-extrabold text-slate-200">{sales.length} Orders</span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-emerald-400">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Gross Sales Revenue</span>
            <span className="text-xl font-extrabold text-slate-200">
              ${sales.reduce((acc, s) => acc + s.totalAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-400">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Unpaid Balance</span>
            <span className="text-xl font-extrabold text-amber-400">
              ${sales.filter(s => s.paymentStatus !== 'PAID').reduce((acc, s) => acc + s.totalAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-purple-500/10 p-3 rounded-xl border border-purple-500/20 text-purple-400">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Fully Settled</span>
            <span className="text-xl font-extrabold text-emerald-400">
              {sales.filter(s => s.paymentStatus === 'PAID').length} Invoices
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Sales order list */}
        <Card className="xl:col-span-2">
          <h2 className="text-base font-bold text-slate-200 mb-6">Historical Customer Orders</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3 pr-2">Order No.</th>
                  <th className="py-3">Customer</th>
                  <th className="py-3">Fulfillment</th>
                  <th className="py-3">Payment</th>
                  <th className="py-3">Order Date</th>
                  <th className="py-3 text-right">Amount</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350">
                {sales.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-900/10 transition-colors">
                    <td className="py-3.5 font-bold text-indigo-400">{order.orderNumber}</td>
                    <td className="py-3.5 font-semibold text-slate-200">
                      {order.customer?.name}
                      <span className="block text-[10px] text-slate-500 font-normal">{order.customer?.email}</span>
                    </td>
                    <td className="py-3.5">{getOrderStatusBadge(order.status)}</td>
                    <td className="py-3.5">{getPaymentStatusBadge(order.paymentStatus)}</td>
                    <td className="py-3.5 text-slate-400">{new Date(order.createdAt).toLocaleDateString()}</td>
                    <td className="py-3.5 text-right font-bold text-slate-200">
                      ${order.totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 text-right flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                      <button 
                        onClick={(e) => { e.stopPropagation(); startEditOrder(order); }}
                        className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDeleteOrder(order.id); }}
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

        {/* AI Cross Sell Suggestions */}
        <Card className="bg-gradient-to-tr from-indigo-950/20 to-slate-900 border-indigo-500/20 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-slate-200">AI Cross-Sell Engine</h2>
          </div>

          <div className="space-y-5 text-xs">
            <div>
              <label className="block text-slate-400 mb-1.5">If customer purchases product:</label>
              <select 
                value={selectedProductId}
                onChange={handleProductSelectForCrossSell}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (SKU: {p.sku})</option>
                ))}
              </select>
            </div>

            <div className="border-t border-slate-800/80 pt-4">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block mb-3">AI Recommends suggesting:</span>
              
              <div className="space-y-3">
                {crossSells.map((p) => (
                  <div key={p.id} className="p-3 bg-slate-950/80 rounded-xl border border-slate-850 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-slate-200 block">{p.name}</span>
                      <span className="text-[10px] text-slate-500">Price: ${p.sellingPrice}</span>
                    </div>
                    <Badge variant="info">Add to Cart</Badge>
                  </div>
                ))}
                {crossSells.length === 0 && (
                  <span className="text-slate-650 italic">No recommendations calculated.</span>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* CREATE SALES INVOICE ORDER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Create Sales Invoice</h3>
            
            <form onSubmit={handleCreateOrderSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5">Select Client Customer</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Order Items Rows */}
              <div>
                <label className="block text-slate-400 mb-2 font-semibold">Purchase Items</label>
                <div className="space-y-3 max-h-40 overflow-y-auto pr-1">
                  {orderItems.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-center">
                      <div className="flex-1">
                        <select
                          value={item.productId}
                          onChange={(e) => handleItemProductChange(idx, e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                        >
                          <option value="">Select Item</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name} (${p.sellingPrice})</option>
                          ))}
                        </select>
                      </div>
                      <div className="w-20">
                        <input
                          type="number" min="1" placeholder="Qty"
                          value={isNaN(item.quantity) ? '' : item.quantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value);
                            handleItemQtyChange(idx, isNaN(val) ? NaN : val);
                          }}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 text-center focus:outline-none"
                        />
                      </div>
                      <div className="w-24 text-right font-bold text-slate-350 px-2">
                        ${((isNaN(item.quantity) ? 0 : item.quantity) * item.unitPrice).toFixed(2)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItemRow(idx)}
                        className="text-rose-400 hover:text-rose-350 font-bold px-2"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
                
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="mt-3 text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
                >
                  + Add Item Line
                </button>
              </div>

              {/* Order summary footer */}
              <div className="border-t border-slate-850 pt-4 flex justify-between items-center text-sm font-bold text-slate-200">
                <span>Total Amount:</span>
                <span className="text-xl text-indigo-400">
                  ${orderItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
                  Confirm Invoice & Deduct Stock
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* EDIT SALES ORDER MODAL */}
      {showEditModal && editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Edit Order Status ({editingOrder.orderNumber})</h3>
            <form onSubmit={handleEditOrderSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">Fulfillment Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="SHIPPED">SHIPPED</option>
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                  <option value="REFUNDED">REFUNDED</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5 font-semibold">Payment Status</label>
                <select
                  value={editForm.paymentStatus}
                  onChange={(e) => setEditForm({ ...editForm, paymentStatus: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  <option value="PAID">PAID</option>
                  <option value="UNPAID">UNPAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => { setShowEditModal(false); setEditingOrder(null); }}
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
