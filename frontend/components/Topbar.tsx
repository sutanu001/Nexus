'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Search, UserCircle2, ChevronDown, CheckSquare, AlertCircle, ShoppingBag } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface NotificationItem {
  id: string;
  message: string;
  type: string;
  isRead: boolean;
  timestamp: string;
}

interface TopbarProps {
  user: {
    name: string;
    role: string;
    email: string;
  } | null;
  onSearch?: (query: string) => void;
}

export default function Topbar({ user, onSearch }: TopbarProps) {
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('nexus_token');
      if (!token) return;
      const res = await fetch('http://localhost:4000/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, []);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Handle Demo Login Switch
  const switchRole = async (targetEmail: string) => {
    try {
      const res = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: 'password123' })
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('nexus_token', data.token);
        localStorage.setItem('nexus_user', JSON.stringify(data.user));
        // Force state reload
        window.location.reload();
      } else {
        alert('Failed to log in as ' + targetEmail);
      }
    } catch (err) {
      console.error('Error switching roles:', err);
    }
  };

  const handleDismissNotification = async (id: string) => {
    try {
      const token = localStorage.getItem('nexus_token');
      await fetch(`http://localhost:4000/api/notifications/dismiss/${id}`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchNotifications();
    } catch (err) {
      console.error('Failed to dismiss notification:', err);
    }
  };

  const router = useRouter();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'LOW_STOCK': return <ShoppingBag className="w-4 h-4 text-rose-400" />;
      case 'LATE_PAYMENT': return <AlertCircle className="w-4 h-4 text-amber-400" />;
      case 'APPROVAL': return <CheckSquare className="w-4 h-4 text-purple-400" />;
      default: return <Bell className="w-4 h-4 text-sky-400" />;
    }
  };

  const demoAccounts = [
    { name: 'John Admin (Super Admin)', email: 'admin@nexuserp.com' },
    { name: 'Alice Manager (Manager)', email: 'manager@nexuserp.com' },
    { name: 'Bob Sales (Sales Employee)', email: 'sales@nexuserp.com' },
    { name: 'Charlie Warehouse (Warehouse)', email: 'warehouse@nexuserp.com' },
    { name: 'Diana Accountant (Accountant)', email: 'accountant@nexuserp.com' },
  ];

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900 flex items-center justify-between px-8 text-slate-300 relative z-30">
      {/* Global Search form */}
      <form onSubmit={handleSearchSubmit} className="relative w-80">
        <input
          type="text"
          placeholder="Global search products, orders, customers..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-slate-950/70 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/30 transition-all text-slate-200"
        />
        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
      </form>

      <div className="flex items-center gap-6">
        {/* Dynamic System Switcher Panel Indicator */}
        <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-[10px] font-semibold tracking-wide uppercase">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
          RBAC Test Sandbox Enabled
        </div>

        {/* Notifications Icon Button */}
        <div className="relative">
          <button 
            onClick={() => { setShowNotifications(!showNotifications); setShowProfileMenu(false); }}
            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 rounded-xl transition relative"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-rose-500 text-white text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-slate-950 border border-slate-800 rounded-2xl shadow-xl shadow-black/40 overflow-hidden divide-y divide-slate-800/60">
              <div className="p-4 flex items-center justify-between bg-slate-900/60">
                <span className="font-semibold text-sm text-slate-200">Alert Center</span>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-medium">
                  {unreadCount} New
                </span>
              </div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-600">
                    No active notifications
                  </div>
                ) : (
                  notifications.map((note) => (
                    <div 
                      key={note.id} 
                      className={`p-3.5 flex gap-3 hover:bg-slate-900/40 transition relative group ${
                        !note.isRead ? 'bg-slate-900/10' : 'opacity-70'
                      }`}
                    >
                      <div className="mt-0.5 flex-shrink-0">
                        {getNotificationIcon(note.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-slate-300 leading-relaxed font-normal">{note.message}</p>
                        <span className="text-[9px] text-slate-500 block mt-1">
                          {new Date(note.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      {!note.isRead && (
                        <button 
                          onClick={() => handleDismissNotification(note.id)}
                          className="text-[9px] text-indigo-400 hover:text-indigo-300 font-semibold absolute top-3.5 right-3 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          Dismiss
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Demo Profile Switcher Dropdown */}
        <div className="relative">
          <button 
            onClick={() => { setShowProfileMenu(!showProfileMenu); setShowNotifications(false); }}
            className="flex items-center gap-2 hover:bg-slate-800/50 px-3.5 py-1.5 rounded-xl border border-slate-850 hover:border-slate-800 transition"
          >
            <UserCircle2 className="w-5 h-5 text-indigo-400" />
            <span className="text-xs font-semibold text-slate-200">{user?.name || 'My Profile'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-72 bg-slate-950 border border-slate-800 rounded-2xl shadow-xl shadow-black/40 py-2.5 overflow-hidden divide-y divide-slate-850">
              {/* Header Profile Switch */}
              <div className="px-4 py-2 bg-slate-900/40">
                <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Quick Switch Sandbox User</span>
                <span className="text-[11px] text-slate-500 block mt-0.5 leading-snug">Click below to change your active role and verify security permissions instantly:</span>
              </div>
              
              {/* Switch Accounts List */}
              <div className="py-1">
                {demoAccounts.map((account) => {
                  const isCurrent = user?.email === account.email;
                  return (
                    <button
                      key={account.email}
                      onClick={() => {
                        switchRole(account.email);
                        setShowProfileMenu(false);
                      }}
                      className={`w-full text-left px-4 py-2.5 text-xs hover:bg-slate-900 flex items-center justify-between transition-colors ${
                        isCurrent ? 'bg-indigo-600/10 text-indigo-400 font-semibold' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span>{account.name}</span>
                      {isCurrent && <span className="text-[9px] bg-indigo-500/20 text-indigo-400 px-1.5 py-0.5 rounded border border-indigo-500/30 uppercase font-bold">Active</span>}
                    </button>
                  );
                })}
              </div>

              {/* Standard Logout link */}
              <div className="pt-1.5 px-2">
                <button 
                  onClick={() => {
                    localStorage.removeItem('nexus_token');
                    localStorage.removeItem('nexus_user');
                    window.location.reload();
                  }}
                  className="w-full text-center px-4 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 rounded-xl transition"
                >
                  Logout Session
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
