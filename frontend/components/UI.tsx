'use client';

import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  gradient?: boolean;
}

export function Card({ children, className = '', gradient = false, ...props }: CardProps) {
  return (
    <div 
      className={`rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur-md p-6 ${
        gradient ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/20' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral';
  className?: string;
}

export function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  const getColors = () => {
    switch (variant) {
      case 'success': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'warning': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'error': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'info': return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      default: return 'bg-slate-800 text-slate-400 border-slate-700/50';
    }
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getColors()} ${className}`}>
      {children}
    </span>
  );
}

interface StatCardProps {
  title: string;
  value: string | number;
  change?: number;
  timeframe?: string;
  icon?: React.ReactNode;
  loading?: boolean;
}

export function StatCard({ title, value, change, timeframe = 'vs yesterday', icon, loading = false }: StatCardProps) {
  return (
    <Card className="hover:border-slate-700/80 transition-all duration-200 group">
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider block">{title}</span>
          {loading ? (
            <div className="h-8 w-24 bg-slate-800 animate-pulse rounded-lg mt-2"></div>
          ) : (
            <span className="text-2xl font-bold text-slate-100 tracking-tight block mt-2 group-hover:text-white transition-colors">{value}</span>
          )}
        </div>
        <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-850 text-slate-400 group-hover:text-indigo-400 transition-colors">
          {icon}
        </div>
      </div>
      
      {change !== undefined && !loading && (
        <div className="flex items-center gap-1.5 mt-4">
          <span className={`flex items-center text-xs font-bold px-1.5 py-0.5 rounded ${
            change >= 0 
              ? 'bg-emerald-500/10 text-emerald-400' 
              : 'bg-rose-500/10 text-rose-400'
          }`}>
            {change >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {Math.abs(change)}%
          </span>
          <span className="text-[10px] text-slate-500 font-medium">{timeframe}</span>
        </div>
      )}
    </Card>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-100 tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          {title}
        </h1>
        {description && <p className="text-slate-400 text-sm mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  );
}
