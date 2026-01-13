"use client";

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Shield, MessageSquare, Lock, Send, Users, 
  Eye, Trash2, Home, Search, AlertTriangle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase, Profile, Message, Channel, RANK_ICONS } from '@/lib/supabase';
import { toast } from 'sonner';

const ADMIN_EMAIL = 'glschool1@outlook.com';

export default function AdminDashboard() {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [currentChannel, setCurrentChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<(Message & { profiles: Profile })[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function checkAdmin() {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      
      if (!authUser || authUser.email !== ADMIN_EMAIL) {
        window.location.href = '/';
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .single();
      
      if (profile) setUser(profile);
      setLoading(false);
      fetchChannels();
    }
    checkAdmin();
  }, []);

  async function fetchChannels() {
    // Admin God View: Fetch ALL channels regardless of membership
    const { data } = await supabase
      .from('channels')
      .select('*')
      .order('type', { ascending: false })
      .order('name');
    
    if (data) {
      setChannels(data);
      if (data.length > 0) setCurrentChannel(data[0]);
    }
  }

  useEffect(() => {
    if (!currentChannel) return;
    
    async function fetchMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*, profiles(*)')
        .eq('channel_id', currentChannel.id)
        .order('created_at', { ascending: true })
        .limit(200);
      
      if (data) setMessages(data as (Message & { profiles: Profile })[]);
    }
    
    fetchMessages();

    const channel = supabase
      .channel(`admin-monitor-${currentChannel.id}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages',
        filter: `channel_id=eq.${currentChannel.id}`
      }, async (payload) => {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', payload.new.user_id)
          .single();
        
        if (profile) {
          setMessages(prev => [...prev, { ...payload.new as Message, profiles: profile }]);
        }
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${currentChannel.id}`
      }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== payload.old.id));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentChannel]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;

    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('id', messageId);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Message deleted');
    }
  };

  const clearChat = async () => {
    if (!currentChannel) return;
    if (!confirm('Are you sure you want to clear ALL messages in this channel?')) return;

    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('id', currentChannel.id); // This might be a mistake in logic, should be channel_id

    // Correction:
    const { error: deleteError } = await supabase
      .from('messages')
      .delete()
      .eq('channel_id', currentChannel.id);

    if (deleteError) {
      toast.error(deleteError.message);
    } else {
      toast.success('Chat cleared');
      setMessages([]);
    }
  };

  if (loading) return (
    <div className="min-h-screen bg-[#050510] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Shield className="w-12 h-12 text-red-500 animate-pulse" />
        <p className="text-red-500 font-mono text-sm tracking-widest uppercase">Initializing Safety Monitor...</p>
      </div>
    </div>
  );

  const filteredChannels = channels.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.type.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#050510] text-white font-sans selection:bg-red-500/30">
      <div className="flex h-screen">
        {/* Sidebar */}
        <aside className="w-80 bg-[#0a0a1a] border-r border-red-500/20 flex flex-col">
          <div className="p-6 border-b border-red-500/20 bg-red-500/5">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center shadow-[0_0_15px_rgba(239,68,68,0.4)]">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-black tracking-tighter uppercase leading-none">Safety</h1>
                <p className="text-[10px] text-red-500 font-mono tracking-widest uppercase opacity-70">Admin Monitor</p>
              </div>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-red-500/40" />
              <input 
                type="text"
                placeholder="SEARCH CHANNELS..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-black/40 border border-red-500/20 rounded-lg py-2 pl-10 pr-4 text-xs font-mono placeholder:text-red-500/20 focus:outline-none focus:border-red-500/50 transition-all"
              />
            </div>
          </div>

          <nav className="flex-1 overflow-auto p-4 space-y-2">
            {['public', 'private', 'staff', 'dm'].map(type => {
              const typeChannels = filteredChannels.filter(c => c.type === type);
              if (typeChannels.length === 0) return null;
              
              return (
                <div key={type} className="mb-6">
                  <h3 className="px-3 mb-2 text-[10px] font-black text-red-500/40 uppercase tracking-[0.2em]">{type}S</h3>
                  <div className="space-y-1">
                    {typeChannels.map((channel) => (
                      <button
                        key={channel.id}
                        onClick={() => setCurrentChannel(channel)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all border ${
                          currentChannel?.id === channel.id
                            ? 'bg-red-500 text-white border-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]'
                            : 'text-white/40 hover:bg-red-500/5 hover:text-red-400 border-transparent hover:border-red-500/20'
                        }`}
                      >
                        <span className="opacity-50 font-mono">#</span>
                        <span className="truncate">{channel.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </nav>

          <div className="p-4 border-t border-red-500/20">
            <button
              onClick={() => window.location.href = '/'}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-colors text-xs font-bold uppercase tracking-wider border border-red-500/20"
            >
              <Home className="w-4 h-4" />
              Return Home
            </button>
          </div>
        </aside>

        {/* Main Feed */}
        <main className="flex-1 flex flex-col min-w-0 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.03)_0%,transparent_70%)]">
          {currentChannel ? (
            <>
              <div className="p-6 border-b border-red-500/20 bg-[#0a0a1a]/80 backdrop-blur-md flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-red-500 font-mono text-xl">#</span>
                    <h2 className="text-2xl font-black italic tracking-tight">{currentChannel.name}</h2>
                    <span className={`ml-2 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${
                      currentChannel.type === 'staff' ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-white/5 border-white/10 text-white/50'
                    }`}>
                      {currentChannel.type}
                    </span>
                  </div>
                  <p className="text-[10px] text-white/30 font-mono uppercase tracking-widest">Live Monitoring Active • {messages.length} Cached Events</p>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="px-4 py-2 bg-red-500/5 border border-red-500/20 rounded-full flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">Live Feed</span>
                  </div>
                  <Button
                    onClick={clearChat}
                    variant="outline"
                    size="sm"
                    className="bg-black border-red-500/50 text-red-500 hover:bg-red-500 hover:text-white transition-all h-10 font-black uppercase tracking-widest text-[10px]"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Purge Channel
                  </Button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-8 space-y-6">
                <div className="flex flex-col gap-6">
                  {messages.map((msg) => (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      key={msg.id} 
                      className="flex gap-4 group"
                    >
                      <div className="w-10 h-10 bg-gradient-to-br from-[#1a1a3e] to-black rounded-xl border border-white/10 flex items-center justify-center flex-shrink-0 shadow-lg">
                        <span className="text-white text-sm font-black">
                          {msg.profiles?.username?.[0]?.toUpperCase() || '?'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className={`font-black text-sm tracking-tight ${msg.profiles?.rank === 'admin' ? 'text-red-500' : 'text-white'}`}>
                              {msg.profiles?.username || 'ANONYMOUS'}
                            </span>
                            {msg.profiles?.rank && (
                              <span className="text-[9px] font-mono text-white/20 uppercase tracking-widest">
                                [{msg.profiles.rank}]
                              </span>
                            )}
                            <span className="text-white/20 text-[10px] font-mono">
                              {new Date(msg.created_at).toLocaleString()}
                            </span>
                          </div>
                          
                          <button
                            onClick={() => handleDeleteMessage(msg.id)}
                            className="p-2 text-white/10 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Purge Message"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="relative">
                          <p className="text-white/70 text-sm leading-relaxed font-medium bg-white/5 p-4 rounded-2xl rounded-tl-none border border-white/5 group-hover:border-red-500/20 transition-all">
                            {msg.content}
                          </p>
                          {/https?:\/\/[^\s]+/.test(msg.content) && (
                            <div className="mt-2 flex items-center gap-2 px-3 py-1 bg-red-500/10 border border-red-500/20 rounded-md w-fit">
                              <AlertTriangle className="w-3 h-3 text-red-500" />
                              <span className="text-[10px] font-black text-red-500 uppercase tracking-widest">External Link Detected</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                  <div ref={chatEndRef} />
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-24 h-24 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20">
                <Eye className="w-12 h-12 text-red-500/40" />
              </div>
              <h2 className="text-2xl font-black italic mb-2 tracking-tight">Select Monitoring Target</h2>
              <p className="text-white/30 text-sm max-w-sm">Choose a channel from the sidebar to begin safety monitoring and content audit.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

