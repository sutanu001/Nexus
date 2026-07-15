'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { Package, ArrowUpRight, ArrowDownRight, Layers, AlertCircle, Plus, ClipboardList } from 'lucide-react';

interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string | null;
  purchasePrice: number;
  sellingPrice: number;
  currentStock: number;
  minStock: number;
  reorderLevel: number;
  storageLocation: string | null;
  category: { name: string };
  supplier: { name: string };
}

interface InventoryTransaction {
  id: string;
  product: { name: string; sku: string };
  warehouse: { name: string };
  type: string;
  quantity: number;
  description: string | null;
  timestamp: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal forms
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  
  const [adjustForm, setAdjustForm] = useState({
    productId: '',
    warehouseId: '',
    type: 'RECEIVED',
    quantity: '1',
    description: ''
  });

  const [productForm, setProductForm] = useState({
    sku: '',
    name: '',
    brand: '',
    categoryId: '',
    supplierId: '',
    purchasePrice: '',
    sellingPrice: '',
    currentStock: '0',
    minStock: '5',
    reorderLevel: '10',
    storageLocation: ''
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const prodRes = await fetch('http://localhost:4000/api/products', { headers });
      setProducts(await prodRes.json());

      const txRes = await fetch('http://localhost:4000/api/inventory/transactions', { headers });
      setTransactions(await txRes.json());

      const whRes = await fetch('http://localhost:4000/api/inventory/warehouses', { headers });
      setWarehouses(await whRes.json());

      const catRes = await fetch('http://localhost:4000/api/categories', { headers });
      if (catRes.ok) {
        setCategories(await catRes.json());
      } else {
        setCategories([
          { id: 'cat-1', name: 'Laptops' },
          { id: 'cat-2', name: 'Peripherals' },
          { id: 'cat-3', name: 'Storage Devices' },
          { id: 'cat-4', name: 'Accessories' }
        ]);
      }

      const supRes = await fetch('http://localhost:4000/api/suppliers', { headers });
      setSuppliers(await supRes.json());
    } catch (err) {
      console.error('Failed to load products page data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch('http://localhost:4000/api/inventory/adjust', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: adjustForm.productId,
          warehouseId: adjustForm.warehouseId || warehouses[0]?.id,
          type: adjustForm.type,
          quantity: adjustForm.type === 'SOLD' || adjustForm.type === 'DAMAGED' 
            ? -Math.abs(parseInt(adjustForm.quantity)) 
            : Math.abs(parseInt(adjustForm.quantity)),
          description: adjustForm.description
        })
      });

      if (res.ok) {
        setShowAdjustModal(false);
        setAdjustForm({ productId: '', warehouseId: '', type: 'RECEIVED', quantity: '1', description: '' });
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to adjust stock');
      }
    } catch (err) {
      console.error('Stock adjustment error:', err);
    }
  };

  const startEditProduct = (p: Product) => {
    setEditingProduct(p);
    const cat = categories.find(c => c.name === p.category?.name);
    const sup = suppliers.find(s => s.name === p.supplier?.name);
    setProductForm({
      sku: p.sku,
      name: p.name,
      brand: p.brand || '',
      categoryId: cat ? cat.id : '',
      supplierId: sup ? sup.id : '',
      purchasePrice: String(p.purchasePrice),
      sellingPrice: String(p.sellingPrice),
      currentStock: String(p.currentStock),
      minStock: String(p.minStock),
      reorderLevel: String(p.reorderLevel),
      storageLocation: p.storageLocation || ''
    });
    setShowAddProductModal(true);
  };

  const closeProductModal = () => {
    setShowAddProductModal(false);
    setEditingProduct(null);
    setProductForm({
      sku: '', name: '', brand: '', categoryId: '', supplierId: '',
      purchasePrice: '', sellingPrice: '', currentStock: '0', minStock: '5',
      reorderLevel: '10', storageLocation: ''
    });
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('nexus_token');
      
      const catId = productForm.categoryId || categories[0]?.id;
      const supId = productForm.supplierId || suppliers[0]?.id;

      const url = editingProduct 
        ? `http://localhost:4000/api/products/${editingProduct.id}`
        : 'http://localhost:4000/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...productForm,
          categoryId: catId,
          supplierId: supId
        })
      });

      if (res.ok) {
        closeProductModal();
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Action failed');
      }
    } catch (err) {
      console.error('Product action error:', err);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this product? All stock movements and items on invoices referencing this SKU will also be deleted.")) return;
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        loadData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete product');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getTxTypeBadge = (type: string) => {
    switch (type) {
      case 'RECEIVED': return <Badge variant="success">Received</Badge>;
      case 'SOLD': return <Badge variant="info">Sold</Badge>;
      case 'RETURNED': return <Badge variant="warning">Returned</Badge>;
      case 'DAMAGED': return <Badge variant="error">Damaged</Badge>;
      default: return <Badge>{type}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader 
        title="Products & Inventory" 
        description="Manage SKU lists, physical storage locations, shelf capacities, and complete stock movement timelines."
        actions={
          <div className="flex gap-3">
            <button 
              onClick={() => {
                if (warehouses.length > 0 && products.length > 0) {
                  setAdjustForm(prev => ({ ...prev, productId: products[0].id, warehouseId: warehouses[0].id }));
                  setShowAdjustModal(true);
                }
              }}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs px-4 py-2.5 rounded-xl transition font-semibold"
            >
              Adjust Inventory
            </button>
            <button 
              onClick={() => setShowAddProductModal(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>
        }
      />

      {/* Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <Card className="flex items-center gap-4">
          <div className="bg-sky-500/10 p-3 rounded-xl border border-sky-500/20 text-sky-400">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total SKUs</span>
            <span className="text-xl font-extrabold text-slate-200">{products.length} Products</span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-amber-500/10 p-3 rounded-xl border border-amber-500/20 text-amber-400">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Low Stock Alert</span>
            <span className="text-xl font-extrabold text-amber-400">
              {products.filter(p => p.currentStock <= p.reorderLevel).length} Items
            </span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-purple-500/10 p-3 rounded-xl border border-purple-500/20 text-purple-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Active Locations</span>
            <span className="text-xl font-extrabold text-slate-200">{warehouses.length || 1} Warehouse</span>
          </div>
        </Card>
        <Card className="flex items-center gap-4">
          <div className="bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-emerald-400">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-semibold">Total Stock Units</span>
            <span className="text-xl font-extrabold text-slate-200">
              {products.reduce((acc, p) => acc + p.currentStock, 0)} Units
            </span>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Products List */}
        <Card className="xl:col-span-2">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-base font-bold text-slate-200">Master Product Catalog</h2>
            <Badge variant="neutral">{products.length} Listed</Badge>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-550 font-medium">
                  <th className="py-3 pr-2">SKU</th>
                  <th className="py-3">Name</th>
                  <th className="py-3">Category</th>
                  <th className="py-3">Stock Level</th>
                  <th className="py-3">Location</th>
                  <th className="py-3 text-right">Unit Price (S/P)</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850 text-slate-350">
                {products.map((p) => {
                  const isLow = p.currentStock <= p.reorderLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-900/10 transition-colors">
                      <td className="py-3.5 font-mono text-slate-400">{p.sku}</td>
                      <td className="py-3.5 font-semibold text-slate-200">
                        {p.name}
                        {isLow && (
                          <span className="ml-2 inline-block bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[8px] uppercase tracking-wider font-extrabold px-1 rounded">
                            LOW
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-slate-400">{p.category?.name || 'Laptops'}</td>
                      <td className={`py-3.5 font-bold ${isLow ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {p.currentStock} / {p.reorderLevel} <span className="text-[10px] text-slate-500 font-medium">min</span>
                      </td>
                      <td className="py-3.5 font-medium text-slate-400">{p.storageLocation || 'Aisle 1'}</td>
                      <td className="py-3.5 text-right font-bold text-slate-200">
                        ${p.purchasePrice} / ${p.sellingPrice}
                      </td>
                      <td className="py-3.5 text-right flex justify-end gap-2">
                        <button 
                          onClick={() => startEditProduct(p)}
                          className="bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={() => handleDeleteProduct(p.id)}
                          className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 text-[10px] px-2 py-1 rounded-lg transition font-semibold"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Audit Timeline */}
        <Card>
          <div className="flex items-center gap-2 mb-6">
            <ClipboardList className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-slate-200">Inventory Transaction Audit</h2>
          </div>
          
          <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
            {transactions.map((tx) => (
              <div key={tx.id} className="p-3.5 bg-slate-950/40 rounded-xl border border-slate-850 flex flex-col gap-2 relative">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-200 truncate max-w-[120px]">{tx.product?.name}</span>
                  {getTxTypeBadge(tx.type)}
                </div>
                <div className="text-[11px] text-slate-400 leading-normal">
                  {tx.description || `${tx.type} ${Math.abs(tx.quantity)} units.`}
                </div>
                <div className="flex justify-between items-center text-[9px] text-slate-500 font-semibold border-t border-slate-900 pt-2 mt-1">
                  <span>Warehouse: {tx.warehouse?.name || 'Main HQ'}</span>
                  <span>{new Date(tx.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
            {transactions.length === 0 && (
              <div className="text-center py-12 text-xs text-slate-650">No inventory movements recorded yet.</div>
            )}
          </div>
        </Card>
      </div>

      {/* STOCK ADJUSTMENT MODAL */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">Record Stock Movement</h3>
            <form onSubmit={handleAdjustSubmit} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="block text-slate-400 mb-1.5">Select Product</label>
                <select 
                  value={adjustForm.productId}
                  onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (SKU: {p.sku})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Adjustment Type</label>
                  <select 
                    value={adjustForm.type}
                    onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  >
                    <option value="RECEIVED">Received Shipment (Add)</option>
                    <option value="SOLD">Inventory Sale (Deduct)</option>
                    <option value="DAMAGED">Damaged / Write-off (Deduct)</option>
                    <option value="RETURNED">Customer Return (Add)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={adjustForm.quantity}
                    onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1.5">Description / Audit Notes</label>
                <textarea
                  placeholder="e.g. Received shipment container #102, damage to carton"
                  value={adjustForm.description}
                  onChange={(e) => setAdjustForm({ ...adjustForm, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none h-20"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={() => setShowAdjustModal(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  Submit Adjustment
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* CREATE PRODUCT MODAL */}
      {showAddProductModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="w-full max-w-lg bg-slate-900 border border-slate-800">
            <h3 className="text-lg font-bold text-slate-250 mb-4">
              {editingProduct ? 'Edit Product Details' : 'Register New Product SKU'}
            </h3>
            <form onSubmit={handleCreateProduct} className="space-y-4 text-xs text-slate-350">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Product SKU (Unique)</label>
                  <input
                    type="text" required placeholder="e.g. LAP-NX15"
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Product Name</label>
                  <input
                    type="text" required placeholder="e.g. Nexus Book Pro"
                    value={productForm.name}
                    onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Brand</label>
                  <input
                    type="text" placeholder="e.g. NexusTech"
                    value={productForm.brand}
                    onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Storage Aisle Location</label>
                  <input
                    type="text" placeholder="e.g. Aisle 4, Shelf 2"
                    value={productForm.storageLocation}
                    onChange={(e) => setProductForm({ ...productForm, storageLocation: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Purchase Cost Price ($)</label>
                  <input
                    type="number" required step="0.01" min="0" placeholder="e.g. 500"
                    value={productForm.purchasePrice}
                    onChange={(e) => setProductForm({ ...productForm, purchasePrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Selling Market Price ($)</label>
                  <input
                    type="number" required step="0.01" min="0" placeholder="e.g. 899"
                    value={productForm.sellingPrice}
                    onChange={(e) => setProductForm({ ...productForm, sellingPrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1.5">Initial Stock</label>
                  <input
                    type="number" min="0"
                    value={productForm.currentStock}
                    onChange={(e) => setProductForm({ ...productForm, currentStock: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Min Stock Limit</label>
                  <input
                    type="number" min="0"
                    value={productForm.minStock}
                    onChange={(e) => setProductForm({ ...productForm, minStock: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1.5">Reorder Level</label>
                  <input
                    type="number" min="0"
                    value={productForm.reorderLevel}
                    onChange={(e) => setProductForm({ ...productForm, reorderLevel: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-slate-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button 
                  type="button" 
                  onClick={closeProductModal}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-semibold"
                >
                  {editingProduct ? 'Save Changes' : 'Save Product'}
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
