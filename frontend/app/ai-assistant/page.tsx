'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Card, Badge, PageHeader } from '@/components/UI';
import { MessageSquare, Sparkles, Send, Bot, User, HelpCircle, ArrowRight, Mail } from 'lucide-react';

interface ChatMessage {
  sender: 'user' | 'ai';
  text: string;
  type?: 'products' | 'suppliers' | 'finance' | 'inventory' | 'text';
  timestamp: Date;
  emailDraft?: { to: string; subject: string; body: string };
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const quickQuestions = [
    "Which products sold best last month?",
    "Show unpaid invoices.",
    "Which supplier is the cheapest?",
    "Why did profits fall?",
    "Are there any low stock warnings?"
  ];

  useEffect(() => {
    // Welcome message
    setMessages([
      {
        sender: 'ai',
        text: "Hello! I am your NexusERP AI Assistant. I have read-access to your sales catalogs, logistics ledgers, employee sheets, and customer CRM pipelines. How can I help you today?",
        timestamp: new Date()
      }
    ]);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    // Append User Message
    const userMsg: ChatMessage = {
      sender: 'user',
      text: textToSend,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMsg]);
    setQuery('');
    setLoading(true);

    try {
      const token = localStorage.getItem('nexus_token');
      const res = await fetch('http://localhost:4000/api/ai/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ query: textToSend })
      });

      if (res.ok) {
        const data = await res.json();
        const aiMsg: ChatMessage = {
          sender: 'ai',
          text: data.response,
          type: data.type || 'text',
          timestamp: new Date(),
          emailDraft: data.email_draft
        };
        setMessages(prev => [...prev, aiMsg]);
      } else {
        throw new Error('API failure');
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        sender: 'ai',
        text: "I encountered an error querying the Python AI forecasting service. Please verify that the python uvicorn process is running on port 5000.",
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)]">
      <PageHeader
        title="AI Assistant Chatbot"
        description="Interact with a natural language agent trained on your inventory logs, supplier lists, and cash sheets."
      />

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
        
        {/* Quick Help Panel */}
        <Card className="lg:col-span-1 flex flex-col gap-4 bg-slate-900/40">
          <div className="flex items-center gap-2 text-indigo-400">
            <HelpCircle className="w-5 h-5" />
            <h2 className="text-sm font-bold text-slate-200">Suggested Inquiries</h2>
          </div>
          <p className="text-[11px] text-slate-500 leading-normal">
            Click on any of the precompiled queries below to trigger an instant audit search across the databases:
          </p>
          <div className="flex flex-col gap-2.5">
            {quickQuestions.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                disabled={loading}
                className="w-full text-left p-3 rounded-xl bg-slate-950/60 border border-slate-850 hover:border-indigo-500/30 text-xs text-slate-400 hover:text-slate-250 transition-all flex items-center justify-between group"
              >
                <span>{q}</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-indigo-400" />
              </button>
            ))}
          </div>
        </Card>

        {/* Chat Interface */}
        <Card className="lg:col-span-3 flex flex-col min-h-0 border-indigo-500/10">
          
          {/* Chat header */}
          <div className="border-b border-slate-850 pb-4 mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-400" />
              <div>
                <span className="font-bold text-sm text-slate-200 block">NexusAI Agent</span>
                <span className="text-[10px] text-slate-500 font-semibold tracking-wide uppercase">Core NLP Sandbox</span>
              </div>
            </div>
            <Badge variant="info">Online</Badge>
          </div>

          {/* Messages box */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                className={`flex gap-3 max-w-[85%] ${
                  m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''
                }`}
              >
                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border ${
                  m.sender === 'user' 
                    ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400' 
                    : 'bg-slate-950 border-slate-850 text-indigo-400'
                }`}>
                  {m.sender === 'user' ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className={`p-4 rounded-2xl text-xs leading-relaxed ${
                  m.sender === 'user'
                    ? 'bg-indigo-600/90 text-white rounded-tr-none shadow-md shadow-indigo-500/10'
                    : 'bg-slate-950/80 border border-slate-850 text-slate-300 rounded-tl-none'
                }`}>
                  <p className="whitespace-pre-line font-medium">{m.text}</p>
                  
                  {m.emailDraft && (
                    <div className="mt-3.5 p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-3.5">
                      <div className="flex items-center gap-1.5 font-bold text-indigo-400">
                        <Mail className="w-4 h-4" />
                        <span>Email Draft Details</span>
                      </div>
                      <div className="space-y-2 text-[11px] text-slate-400">
                        <div><strong>To:</strong> <span className="text-slate-300 font-medium">{m.emailDraft.to}</span></div>
                        <div><strong>Subject:</strong> <span className="text-slate-300 font-medium">{m.emailDraft.subject}</span></div>
                        <div className="mt-2 bg-slate-950 p-3 rounded-lg border border-slate-850 font-mono text-[10px] text-slate-355 whitespace-pre-wrap leading-normal">{m.emailDraft.body}</div>
                      </div>
                      <a 
                        href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(m.emailDraft.to)}&su=${encodeURIComponent(m.emailDraft.subject)}&body=${encodeURIComponent(m.emailDraft.body)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-4 py-2 rounded-xl text-xs transition duration-200"
                      >
                        <Mail className="w-3.5 h-3.5" /> Open in Google Gmail
                      </a>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-3 max-w-[85%]">
                <div className="w-8 h-8 rounded-full bg-slate-950 border border-slate-850 flex items-center justify-center flex-shrink-0 text-indigo-400 animate-pulse">
                  <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
                </div>
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-850 text-slate-500 text-xs rounded-tl-none flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-100"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-200"></span>
                  <span>NexusAI is scanning company ledger databases...</span>
                </div>
              </div>
            )}
            <div ref={scrollRef}></div>
          </div>

          {/* Input form */}
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(query); }}
            className="flex gap-2 border-t border-slate-850 pt-4"
          >
            <input
              type="text"
              placeholder="Ask anything about sales metrics, low stock levels, supplier rankings..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-xs placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-slate-200"
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 rounded-xl transition flex items-center justify-center gap-1 font-semibold text-xs"
            >
              <Send className="w-4 h-4" /> Send
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
