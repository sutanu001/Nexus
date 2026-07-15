'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, Badge, PageHeader } from '@/components/UI';
import { Package, Users, ShoppingCart, Search, AlertCircle } from 'lucide-react';
import Link from 'next/link';

interface SearchResult {
  products: Array<{ id: string; name: string; sku: string; currentStock: number; sellingPrice: number }>;
  customers: Array<{ id: string; name: string; email: string; churnRisk: string }>;
  orders: Array<{ id: string; orderNumber: string; totalAmount: number; status: string; customer: { name: string } }>;
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const query = searchParams.get('q') || '';
  const [results, setResults] = useState<SearchResult>({ products: [], customers: [], orders: [] });
  const [loading, setLoading] = useState(false);

  const fetchResults = async () => {
    if (!query) return;
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch(`http://localhost:4000/api/search?query=${encodeURIComponent(query)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data);
      }
    } catch (err) {
      console.error('Failed to load search results:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResults();
  }, [query]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={`Global Search Results`}
        description={`Displaying results for "${query}" across ERP databases.`}
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-500 gap-2.5">
          <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin"></div>
          <span className="text-xs">Searching databases...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Products Column */}
          <Card className="flex flex-col h-fit">
            <div className="flex items-center gap-2 mb-4 text-sky-400 border-b border-slate-850 pb-3">
              <Package className="w-5 h-5" />
              <h2 className="text-sm font-bold text-slate-200">Matching Products ({results.products.length})</h2>
            </div>
            <div className="space-y-3.5 text-xs">
              {results.products.map(p => (
                <div key={p.id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-850">
                  <Link href="/products" className="font-bold text-slate-200 hover:text-indigo-400 block transition-colors">{p.name}</Link>
                  <span className="text-[10px] text-slate-500 block font-mono mt-0.5">SKU: {p.sku}</span>
                  <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-slate-900">
                    <span className="text-slate-400">Stock: {p.currentStock} Units</span>
                    <span className="font-extrabold text-slate-350">${p.sellingPrice}</span>
                  </div>
                </div>
              ))}
              {results.products.length === 0 && (
                <span className="text-slate-650 italic block text-center py-4">No matching products found.</span>
              )}
            </div>
          </Card>

          {/* Customers Column */}
          <Card className="flex flex-col h-fit">
            <div className="flex items-center gap-2 mb-4 text-emerald-400 border-b border-slate-850 pb-3">
              <Users className="w-5 h-5" />
              <h2 className="text-sm font-bold text-slate-200">Matching Customers ({results.customers.length})</h2>
            </div>
            <div className="space-y-3.5 text-xs">
              {results.customers.map(c => (
                <div key={c.id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-850">
                  <Link href="/customers" className="font-bold text-slate-200 hover:text-indigo-400 block transition-colors">{c.name}</Link>
                  <span className="text-[10px] text-slate-450 block truncate mt-0.5">{c.email}</span>
                  <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-slate-900">
                    <span className="text-slate-400">Risk Profile:</span>
                    <span className={`font-semibold ${c.churnRisk === 'HIGH' ? 'text-rose-455' : 'text-slate-400'}`}>
                      {c.churnRisk}
                    </span>
                  </div>
                </div>
              ))}
              {results.customers.length === 0 && (
                <span className="text-slate-650 italic block text-center py-4">No matching customers found.</span>
              )}
            </div>
          </Card>

          {/* Orders Column */}
          <Card className="flex flex-col h-fit">
            <div className="flex items-center gap-2 mb-4 text-purple-400 border-b border-slate-850 pb-3">
              <ShoppingCart className="w-5 h-5" />
              <h2 className="text-sm font-bold text-slate-200">Matching Invoices ({results.orders.length})</h2>
            </div>
            <div className="space-y-3.5 text-xs">
              {results.orders.map(o => (
                <div key={o.id} className="p-3 bg-slate-950/60 rounded-xl border border-slate-850">
                  <Link href="/sales" className="font-bold text-indigo-400 hover:text-indigo-350 block">{o.orderNumber}</Link>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Client: {o.customer?.name}</span>
                  <div className="flex justify-between items-center mt-2.5 pt-2 border-t border-slate-900">
                    <span className="text-slate-400">Status: {o.status}</span>
                    <span className="font-extrabold text-slate-350">${o.totalAmount.toLocaleString()}</span>
                  </div>
                </div>
              ))}
              {results.orders.length === 0 && (
                <span className="text-slate-650 italic block text-center py-4">No matching orders found.</span>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
