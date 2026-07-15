'use client';

import React, { useState, useEffect } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { TrendingUp, AlertOctagon, HelpCircle, PackageOpen, AlertTriangle } from 'lucide-react';

interface SalesForecastPoint {
  date: string;
  amount: number;
}

interface StockoutForecast {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  reorderLevel: number;
  daysRemaining: number;
  reorderDate: string;
  status: string;
  usageRate: number;
}

export default function ForecastingPage() {
  const [salesForecast, setSalesForecast] = useState<SalesForecastPoint[]>([]);
  const [stockoutForecasts, setStockoutForecasts] = useState<StockoutForecast[]>([]);
  const [growthRate, setGrowthRate] = useState(0.0);
  const [loading, setLoading] = useState(true);

  const loadForecastData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('nexus_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch Sales Forecast
      const salesRes = await fetch('http://localhost:4000/api/ai/forecast/sales', { headers });
      if (salesRes.ok) {
        const salesData = await salesRes.json();
        setSalesForecast(salesData.forecast || []);
        setGrowthRate(salesData.growth_rate || 0.0);
      }

      // Fetch Stockout forecasts
      const stockRes = await fetch('http://localhost:4000/api/ai/forecast/stockout', { headers });
      if (stockRes.ok) {
        setStockoutForecasts(await stockRes.json());
      }

    } catch (err) {
      console.error('Failed to load forecast metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForecastData();
  }, []);

  const getStockoutStatusBadge = (status: string) => {
    switch (status) {
      case 'CRITICAL': return <Badge variant="error">Critical Stockout</Badge>;
      case 'REORDER_RECOMMENDED': return <Badge variant="warning">Reorder Required</Badge>;
      default: return <Badge variant="success">Adequate Stock</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="AI Forecasting & Predictions"
        description="Linear Regression and seasonal moving average predictions for sales revenue and warehouse stockout dates."
      />

      {/* Growth alert */}
      <Card className="bg-gradient-to-r from-indigo-950/20 to-slate-900 border-indigo-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Estimated Growth Outlook</span>
          <p className="text-xs text-slate-300 mt-1 max-w-xl leading-relaxed">
            Our forecasting models expect a **{growthRate}%** average growth rate over the next month. This is primarily powered by high category demand predictions in Laptops and accessories.
          </p>
        </div>
        <div className="bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl px-4 py-2 text-center text-xs font-bold whitespace-nowrap">
          {growthRate >= 0 ? '+' : ''}{growthRate}% Monthly Slope
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sales Forecast Graph */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-200">Predicted Revenue Trend (Next 30 Days)</h2>
              <p className="text-[11px] text-slate-500">Machine learning projection curve based on last 6 months billing records</p>
            </div>
            <Badge variant="info">AI Prediction</Badge>
          </div>

          <div className="h-80 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesForecast} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="date" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#cbd5e1' }} />
                <Legend wrapperStyle={{ color: '#94a3b8' }} />
                <Area type="monotone" dataKey="amount" name="Predicted Revenue" stroke="#818cf8" strokeWidth={2.5} fillOpacity={1} fill="url(#colorForecast)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* AI Inventory Insights Recommendations */}
        <Card className="bg-slate-900/40">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-slate-200">Reorder Recommendations</h2>
          </div>

          <div className="space-y-4 text-xs text-slate-350 leading-relaxed">
            <p className="text-slate-400 text-[11px]">
              NexusAI scans your inventory daily, calculating average depletion speeds to suggest order timelines:
            </p>

            <div className="space-y-3.5 mt-2">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                <span className="font-bold text-slate-200 block">SlimBook Air 13</span>
                <p className="text-slate-400 mt-1">Stock level is critical (**4** items left). Depletion speed is **1.2 units/day**. AI recommends placing a purchase order immediately.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                <span className="font-bold text-slate-200 block">Mechanical RGB Keyboard</span>
                <p className="text-slate-400 mt-1">Current level is below reorder points. Lead time for supplier **Summit Distributors** is **10 days**. Place order by tomorrow to prevent shelf shortages.</p>
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
                <span className="font-bold text-slate-200 block">Nexus Premium Laptop Bag</span>
                <p className="text-slate-400 mt-1">Valuation holding is high, but sales pace has slowed. AI suggests discounting price by **10%** to flush aging inventory assets.</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Stockout Predictions Table */}
      <Card>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-base font-bold text-slate-200">Stockout Predictor Matrix</h2>
            <p className="text-[11px] text-slate-500">Estimates when stock counts will zero out based on running depletion velocities</p>
          </div>
          <Badge variant="error">Live Evaluation</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-550 font-medium">
                <th className="py-3">Product SKU</th>
                <th className="py-3">Stock Count</th>
                <th className="py-3">Usage Speed / Day</th>
                <th className="py-3">Days Remaining</th>
                <th className="py-3">Recommended PO Date</th>
                <th className="py-3 text-right">Action Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 text-slate-350">
              {stockoutForecasts.map((sf) => (
                <tr key={sf.productId} className="hover:bg-slate-900/10 transition-colors">
                  <td className="py-3.5 font-bold text-slate-200">
                    {sf.productName}
                    <span className="block text-[10px] text-slate-500 font-mono font-normal mt-0.5">{sf.sku}</span>
                  </td>
                  <td className="py-3.5 text-slate-300 font-semibold">{sf.currentStock} Units</td>
                  <td className="py-3.5 text-slate-400 font-mono">{sf.usageRate} Units/day</td>
                  <td className={`py-3.5 font-bold ${sf.daysRemaining <= 5 ? 'text-rose-400' : 'text-slate-400'}`}>
                    {sf.daysRemaining === 999 ? 'Adequate' : `${sf.daysRemaining} days`}
                  </td>
                  <td className="py-3.5 text-slate-450 font-medium">{sf.reorderDate || 'No action'}</td>
                  <td className="py-3.5 text-right">{getStockoutStatusBadge(sf.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
