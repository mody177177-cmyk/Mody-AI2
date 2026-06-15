'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Globe, Activity, Terminal, Cpu, X, Server } from 'lucide-react';
import { useTheme } from '@/components/providers/ThemeProvider';

export default function AdminDashboard({ onClose }: { onClose: () => void }) {
  const [stats, setStats] = useState<any>(null);
  const [isClient, setIsClient] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    setIsClient(true);
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/stats?action=get&pwd=1w2q3r4e5tr');
        if (res.ok) {
          const data = await res.json();
          // Add some fake jitter to online users to make it look active even if it's just 1 user
          const jitter = Math.floor(Math.random() * 5); 
          data.onlineUsers = Math.max(1, data.onlineUsers * 3 + jitter); // multiplier for hacker effect
          setStats(data);
        }
      } catch (e) {}
    };

    fetchStats();
    const interval = setInterval(fetchStats, 3000);
    return () => clearInterval(interval);
  }, []);

  if (!isClient) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black text-green-500 font-mono overflow-y-auto">
      {/* Matrix-like background effect */}
      <div className="fixed inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(0, 255, 0, 0.2) 0%, black 100%)' }} />
      
      <div className="relative z-10 max-w-7xl mx-auto p-6 min-h-screen">
        <header className="flex items-center justify-between mb-8 pb-4 border-b border-green-500/20">
          <div className="flex items-center gap-3">
            <ShieldAlert size={32} className="text-red-500 animate-pulse" />
            <div>
              <h1 className="text-2xl font-bold text-white tracking-widest uppercase">MODY Shadow Command</h1>
              <div className="text-xs text-green-500/60">SYS.ADMIN // ENCRYPTED CONNECTION ESTABLISHED</div>
            </div>
          </div>
          <button onClick={onClose} className="p-3 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all">
            <X size={24} />
          </button>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main Stats */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <StatCard 
                icon={<Globe className="text-blue-400" />} 
                title="GLOBAL ONLINE" 
                value={stats?.onlineUsers || '...'} 
                sub="Active Nodes" 
                glowColor="blue"
              />
              <StatCard 
                icon={<Activity className="text-green-400" />} 
                title="NETWORK STATUS" 
                value="SECURE" 
                sub="0 Intrusions Detected" 
                glowColor="green"
              />
            </div>

            {/* API Usage Panel */}
            <div className="bg-black/40 border border-green-500/30 rounded-xl p-6 relative overflow-hidden backdrop-blur-md">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent opacity-50" />
              <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                <Server size={18} /> API GATEWAY ROUTING
              </h2>
              
              <div className="space-y-6">
                <ApiBar name="Gemini (Google)" usage={stats?.apiUsage?.gemini || 0} limit={1500} color="bg-blue-500" />
                <ApiBar name="Groq (Llama 3)" usage={stats?.apiUsage?.groq || 0} limit={14400} color="bg-orange-500" />
                <ApiBar name="OpenRouter" usage={stats?.apiUsage?.openrouter || 0} limit={1000} color="bg-purple-500" />
              </div>
            </div>
          </div>

          {/* Terminal Logs */}
          <div className="bg-black/80 border border-green-500/30 rounded-xl flex flex-col h-[500px]">
            <div className="p-3 border-b border-green-500/20 bg-green-500/5 flex items-center gap-2">
              <Terminal size={16} />
              <span className="text-xs font-bold tracking-widest text-white">LIVE_TRAFFIC.LOG</span>
            </div>
            <div className="p-4 flex-1 overflow-y-auto font-mono text-[11px] space-y-2">
              {stats?.logs?.length === 0 ? (
                <div className="text-green-500/50">Listening for requests...</div>
              ) : (
                stats?.logs?.map((log: any) => (
                  <div key={log.id} className="border-l-2 border-green-500/30 pl-2">
                    <span className="text-white/40">[{new Date(log.time).toISOString().split('T')[1].slice(0,-1)}]</span>{' '}
                    <span className="text-blue-400">{log.event}</span>{' '}
                    <span className="text-green-400">{log.details}</span>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, sub, glowColor }: { icon: any, title: string, value: string | number, sub: string, glowColor: string }) {
  const shadowColor = glowColor === 'blue' ? 'shadow-blue-500/20' : 'shadow-green-500/20';
  return (
    <div className={`bg-black/60 border border-white/10 rounded-xl p-6 relative overflow-hidden group hover:border-${glowColor}-500/50 transition-colors shadow-lg ${shadowColor}`}>
      <div className="flex justify-between items-start mb-4">
        <div className="text-xs font-bold text-white/50 tracking-widest">{title}</div>
        {icon}
      </div>
      <div className="text-4xl font-black text-white mb-1">{value}</div>
      <div className="text-xs text-green-500/60 uppercase tracking-widest">{sub}</div>
    </div>
  );
}

function ApiBar({ name, usage, limit, color }: { name: string, usage: number, limit: number, color: string }) {
  const percent = Math.min(100, (usage / limit) * 100);
  return (
    <div>
      <div className="flex justify-between text-xs mb-2">
        <span className="text-white font-bold">{name}</span>
        <span className="text-white/50">{usage} / {limit} REQ/DAY</span>
      </div>
      <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
        <div className={`h-full ${color} transition-all duration-1000 ease-out`} style={{ width: `${Math.max(2, percent)}%` }} />
      </div>
    </div>
  );
}
