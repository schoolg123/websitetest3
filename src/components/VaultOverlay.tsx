"use client";

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, Gamepad2, MessageSquare, Link2, Code, 
  Eye, EyeOff, X, Lock, Send, Users, Settings,
  Pencil, Trash2, Reply, Bell, AtSign, Plus,
  StickyNote, VolumeX, Ban, History
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase, Profile, Message, Channel, RANK_ICONS, canPostUrls, canPostMedia, isStaff, canModerate } from '@/lib/supabase';
import { toast } from 'sonner';
import { VaultChatSidebar } from './VaultChatSidebar';
import { VaultMemberList } from './VaultMemberList';
import { ChangelogModal } from './ChangelogModal';
import { UpcomingUpdateModal } from './UpcomingUpdateModal';
import { VaultNotes } from './VaultNotes';

const VAULT_VERSION = "1.2.2";
const PROFANITY_LIST = [
  'fuck', 'shit', 'ass', 'bitch', 'dick', 'pussy', 'nigger', 'faggot', 'retard'
];

interface VaultOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const GAMES = [
  { name: 'Slope', url: 'https://slope-game.github.io/' },
  { name: 'Minecraft Classic', url: 'https://classic.minecraft.net/' },
  { name: 'Tetris', url: 'https://tetris.com/play-tetris' },
];

const VAULT_LINKS = [
  { name: 'Unblocked Games', url: 'https://sites.google.com/site/unblokedgames77/' },
  { name: 'Cool Math Games', url: 'https://www.coolmathgames.com/' },
  { name: 'Now.gg', url: 'https://now.gg/' },
];

export function VaultOverlay({ isOpen, onClose }: VaultOverlayProps) {
  const [activeTab, setActiveTab] = useState('games');
  const [cloakMode, setCloakMode] = useState(false);
  const [user, setUser] = useState<Profile | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
    const [showAuth, setShowAuth] = useState(false);
    const [showChangelog, setShowChangelog] = useState(false);
    const [showUpcomingUpdate, setShowUpcomingUpdate] = useState(false);
  
  const [currentChannel, setCurrentChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<(Message & { profiles: Profile; reply_to?: any })[]>([]);
  const [replyingTo, setReplyingTo] = useState<(Message & { profiles: Profile }) | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [mentionSearch, setMentionSearch] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [htmlCode, setHtmlCode] = useState('<h1>Hello World!</h1>\n<p>Edit this code...</p>');
  const [cssCode, setCssCode] = useState('body {\n  font-family: sans-serif;\n  padding: 20px;\n  background: #f8fafc;\n}');
  const [jsCode, setJsCode] = useState('console.log("Hello from JS!");');
  const [editorTab, setEditorTab] = useState<'html' | 'css' | 'js'>('html');
  
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const originalTitle = useRef<string>('');
  const originalFavicon = useRef<string>('');

  useEffect(() => {
    if (isOpen) {
      originalTitle.current = document.title;
      const favicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
      originalFavicon.current = favicon?.href || '';
    }
  }, [isOpen]);

  useEffect(() => {
    if (cloakMode) {
      document.title = 'Google';
      let favicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
      if (!favicon) {
        favicon = document.createElement('link');
        favicon.rel = 'icon';
        document.head.appendChild(favicon);
      }
      favicon.href = 'https://www.google.com/favicon.ico';
    } else if (isOpen) {
      document.title = originalTitle.current || 'SM Student Portal';
      const favicon = document.querySelector("link[rel*='icon']") as HTMLLinkElement;
      if (favicon && originalFavicon.current) {
        favicon.href = originalFavicon.current;
      }
    }
  }, [cloakMode, isOpen]);

    useEffect(() => {
      if (isOpen) {
        const seenVersion = localStorage.getItem('vault_update_seen');
        if (seenVersion !== VAULT_VERSION) {
          setShowChangelog(true);
          localStorage.setItem('vault_update_seen', VAULT_VERSION);
        }

        // Check for upcoming update popup
        const upcomingSeen = localStorage.getItem('vault_upcoming_seen_v1.3.0');
        if (!upcomingSeen) {
          setTimeout(() => setShowUpcomingUpdate(true), 2000); // Delay for better UX
          localStorage.setItem('vault_upcoming_seen_v1.3.0', 'true');
        }
      }
    }, [isOpen]);

  useEffect(() => {
    async function checkUser() {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single();
        
        if (profile) {
          setUser(profile);
          // Update last seen immediately
          await supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', authUser.id);
        } else {
          const { data: newProfile } = await supabase
            .from('profiles')
            .insert({ 
              id: authUser.id, 
              username: authUser.email?.split('@')[0],
              full_name: authUser.email?.split('@')[0],
              last_seen_at: new Date().toISOString()
            })
            .select()
            .single();
          if (newProfile) setUser(newProfile);
        }
      }
    }
    if (isOpen) {
      checkUser();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !user) return;

    const updateLastSeen = async () => {
      await supabase.from('profiles').update({ last_seen_at: new Date().toISOString() }).eq('id', user.id);
    };

    const interval = setInterval(updateLastSeen, 30000); // 30s heartbeat

    // Listen for profile changes (mute/ban)
    const profileSub = supabase
      .channel(`profile-${user.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'profiles',
        filter: `id=eq.${user.id}`
      }, (payload) => {
        setUser(payload.new as Profile);
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(profileSub);
    };
  }, [isOpen, user?.id]);

  useEffect(() => {
    if (!isOpen) return;
    
    async function fetchInitialChannel() {
      const { data } = await supabase
        .from('channels')
        .select('*')
        .eq('slug', 'general')
        .single();
      if (data) setCurrentChannel(data);

      const { data: profilesData } = await supabase.from('profiles').select('*');
      if (profilesData) setProfiles(profilesData);
    }
    fetchInitialChannel();
  }, [isOpen]);

  useEffect(() => {
    if (activeTab !== 'chat' || !isOpen || !currentChannel || !user) return;
    
    async function fetchMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*, profiles(*), reply_to:reply_to_id(*, profiles(*))')
        .eq('channel_id', currentChannel.id)
        .order('created_at', { ascending: true })
        .limit(100);
      
      if (data) setMessages(data as any);
    }
    
    fetchMessages();

    const fetchNotifications = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (data) setNotifications(data);
    };

    fetchNotifications();

    // Subscribe to notifications
    const notifChannel = supabase
      .channel(`notifications-${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`
      }, (payload) => {
        const newNotif = payload.new;
        setNotifications(prev => [newNotif, ...prev].slice(0, 20));
        
        // Play sound and show toast
        const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audio.play().catch(e => console.log('Audio play failed:', e));
        
        if (newNotif.type === 'mention') {
          toast.info(newNotif.content, {
            icon: <AtSign className="w-4 h-4 text-[#3b4894]" />,
            duration: 5000
          });
        } else if (newNotif.type === 'reply') {
          toast.info(newNotif.content, {
            icon: <Reply className="w-4 h-4 text-emerald-400" />,
            duration: 5000
          });
        }
      })
      .subscribe();

    const chatChannel = supabase
      .channel(`vault-chat-${currentChannel.id}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages',
        filter: `channel_id=eq.${currentChannel.id}`
      }, async (payload) => {
        const { data: fullMsg } = await supabase
          .from('messages')
          .select('*, profiles(*), reply_to:reply_to_id(*, profiles(*))')
          .eq('id', payload.new.id)
          .single();
        
        if (fullMsg) {
          setMessages(prev => {
            if (prev.some(m => m.id === fullMsg.id)) return prev;
            return [...prev, fullMsg as any];
          });
        }
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'messages',
        filter: `channel_id=eq.${currentChannel.id}`
      }, async (payload) => {
        const { data: fullMsg } = await supabase
          .from('messages')
          .select('*, profiles(*), reply_to:reply_to_id(*, profiles(*))')
          .eq('id', payload.new.id)
          .single();
        
        if (fullMsg) {
          setMessages(prev => prev.map(m => m.id === fullMsg.id ? { ...m, ...fullMsg as any } : m));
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
      supabase.removeChannel(notifChannel);
      supabase.removeChannel(chatChannel);
    };
  }, [activeTab, isOpen, currentChannel, user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Logged in!');
      setShowAuth(false);
      const { data: { user: authUser } } = await supabase.auth.getUser();
      if (authUser) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single();
        if (profile) setUser(profile);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newMessage.trim() || !currentChannel) return;
    
    if (user.is_muted) {
      toast.error('You are muted');
      return;
    }

    if (user.is_banned) {
      toast.error('You are banned from the vault');
      return;
    }

    const hasUrl = /https?:\/\/[^\s]+/.test(newMessage);
    const hasImage = /\.(jpg|jpeg|png|gif|webp)/i.test(newMessage);
    
    if (hasUrl && !canPostUrls(user.rank)) {
      toast.error('You need Elite rank to post URLs');
      return;
    }
    
    if (hasImage && !canPostMedia(user.rank)) {
      toast.error('You need Elite rank to post media');
      return;
    }

    const containsProfanity = PROFANITY_LIST.some(word => 
      newMessage.toLowerCase().includes(word.toLowerCase())
    );

    if (containsProfanity) {
      toast.error('Warning: Please keep the chat respectful. Profanity is not allowed.');
      return;
    }

    // Optimistic Update
    const tempId = crypto.randomUUID();
    const optimisticMsg = {
      id: tempId,
      user_id: user.id,
      channel_id: currentChannel.id,
      content: newMessage.trim(),
      reply_to_id: replyingTo?.id,
      created_at: new Date().toISOString(),
      profiles: user,
      reply_to: replyingTo ? { ...replyingTo } : null
    };
    
    setMessages(prev => [...prev, optimisticMsg as any]);
    setNewMessage('');
    setReplyingTo(null);

    const { data: sentMsg, error } = await supabase.from('messages').insert({
      id: tempId,
      user_id: user.id,
      channel_id: currentChannel.id,
      content: optimisticMsg.content,
      reply_to_id: optimisticMsg.reply_to_id
    }).select().single();

    if (error) {
      toast.error('Failed to send message');
      setMessages(prev => prev.filter(m => m.id !== tempId));
      return;
    }

    // Unhide logic: Only for current user and, if DM, the recipient
    await supabase
      .from('channel_members')
      .update({ is_hidden: false })
      .eq('channel_id', currentChannel.id)
      .eq('user_id', user.id);

    if (currentChannel.type === 'dm') {
      // Find other participant
      const { data: otherMember } = await supabase
        .from('channel_members')
        .select('user_id')
        .eq('channel_id', currentChannel.id)
        .neq('user_id', user.id)
        .single();
      
      if (otherMember) {
        await supabase
          .from('channel_members')
          .update({ is_hidden: false })
          .eq('channel_id', currentChannel.id)
          .eq('user_id', otherMember.user_id);
      }
    }
    
    // Handle mentions and notifications (deduplicated)
    const mentions = optimisticMsg.content.match(/@(\w+)/g);
    if (mentions) {
      const uniqueMentions = Array.from(new Set(mentions));
      for (const mention of uniqueMentions) {
        const username = mention.slice(1);
        const mentionedUser = profiles.find(p => p.username === username);
        if (mentionedUser && mentionedUser.id !== user.id) {
          await supabase.from('notifications').insert({
            user_id: mentionedUser.id,
            type: 'mention',
            title: 'You were mentioned',
            content: `${user.username} mentioned you in #${currentChannel.name}`,
            link: 'chat'
          });
        }
      }
    }

    if (replyingTo && replyingTo.user_id !== user.id) {
      await supabase.from('notifications').insert({
        user_id: replyingTo.user_id,
        type: 'reply',
        title: 'New reply',
        content: `${user.username} replied to your message in #${currentChannel.name}`,
        link: 'chat'
      });
    }
  };

  const handleUpdateMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMessageId || !editContent.trim()) return;

    const { error } = await supabase
      .from('messages')
      .update({ content: editContent.trim(), updated_at: new Date().toISOString() })
      .eq('id', editingMessageId);

    if (error) {
      toast.error(error.message);
    } else {
      setEditingMessageId(null);
      setEditContent('');
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    if (!confirm('Are you sure you want to delete this message?')) return;

    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('id', messageId);

    if (error) {
      toast.error(error.message);
    }
  };

  const handleMuteUser = async (targetProfile: Profile) => {
    if (!user || !isStaff(user.rank)) return;
    
    if (!canModerate(user.rank, targetProfile.rank)) {
      toast.error('You do not have permission to moderate this user');
      return;
    }

    const newMuteStatus = !targetProfile.is_muted;
    let reason = '';
    
    if (newMuteStatus) {
      const input = window.prompt(`Enter reason for muting ${targetProfile.username}:`);
      if (input === null) return;
      if (!input.trim()) {
        toast.error('A reason is required');
        return;
      }
      reason = input.trim();
    }

    const { error } = await supabase
      .from('profiles')
      .update({ is_muted: newMuteStatus })
      .eq('id', targetProfile.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(newMuteStatus ? `Muted ${targetProfile.username}` : `Unmuted ${targetProfile.username}`);
      
      if (newMuteStatus && reason) {
        const { data: general } = await supabase
          .from('channels')
          .select('id')
          .eq('slug', 'general')
          .single();
          
        if (general) {
          const announcement = `🚨 ${targetProfile.username} was muted by ${user.username}\nReason: ${reason}`;
          
          await supabase.from('messages').insert({
            channel_id: general.id,
            user_id: user.id,
            content: announcement
          });
        }
      }

      setMessages(prev => prev.map(m => 
        m.user_id === targetProfile.id 
          ? { ...m, profiles: { ...m.profiles!, is_muted: newMuteStatus } } 
          : m
      ));
    }
  };

  const handleBanUser = async (targetProfile: Profile) => {
    if (!user || !isStaff(user.rank)) return;
    
    if (!canModerate(user.rank, targetProfile.rank)) {
      toast.error('You do not have permission to moderate this user');
      return;
    }

    const input = window.prompt(`Enter reason for banning ${targetProfile.username}:`);
    if (input === null) return;
    if (!input.trim()) {
      toast.error('A reason is required');
      return;
    }
    const reason = input.trim();

    const { error } = await supabase
      .from('profiles')
      .update({ is_banned: true })
      .eq('id', targetProfile.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`Banned ${targetProfile.username}`);
      
      const { data: general } = await supabase
        .from('channels')
        .select('id')
        .eq('slug', 'general')
        .single();
        
      if (general) {
        const announcement = `🚨 ${targetProfile.username} was banned by ${user.username}\nReason: ${reason}`;
        
        await supabase.from('messages').insert({
          channel_id: general.id,
          user_id: user.id,
          content: announcement
        });
      }

      setMessages(prev => prev.map(m => 
        m.user_id === targetProfile.id 
          ? { ...m, profiles: { ...m.profiles!, is_banned: true } } 
          : m
      ));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, setter: (val: string) => void, value: string) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      
      const newValue = value.substring(0, start) + '  ' + value.substring(end);
      setter(newValue);
      
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      }, 0);
    }
  };

  const runHtml = () => {
    if (iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        const combined = `
          <html>
            <head>
              <style>${cssCode}</style>
            </head>
            <body>
              ${htmlCode}
              <script>${jsCode}<\/script>
            </body>
          </html>
        `;
        doc.open();
        doc.write(combined);
        doc.close();
      }
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'html') {
        runHtml();
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [htmlCode, cssCode, jsCode, activeTab]);

  const downloadCode = () => {
    const combined = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Vault Project</title>
  <style>${cssCode}</style>
</head>
<body>
  ${htmlCode}
  <script>${jsCode}<\/script>
</body>
</html>`;
    const blob = new Blob([combined], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'index.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyCode = () => {
    const code = editorTab === 'html' ? htmlCode : editorTab === 'css' ? cssCode : jsCode;
    navigator.clipboard.writeText(code);
    toast.success(`${editorTab.toUpperCase()} copied to clipboard`);
  };

  const resetCode = () => {
    if (confirm('Are you sure you want to reset the code?')) {
      setHtmlCode('<h1>Hello World!</h1>\n<p>Edit this code...</p>');
      setCssCode('body {\n  font-family: sans-serif;\n  padding: 20px;\n  background: #f8fafc;\n}');
      setJsCode('console.log("Hello from JS!");');
    }
  };

  const clearChat = async () => {
    if (!currentChannel || !user || user.rank !== 'admin') return;
    if (!confirm('Are you sure you want to clear ALL messages in this channel?')) return;

    const { error } = await supabase
      .from('messages')
      .delete()
      .eq('channel_id', currentChannel.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Chat cleared');
      setMessages([]);
    }
  };

  const tabs = [
    { id: 'games', label: 'Game Library', icon: Gamepad2 },
    { id: 'chat', label: 'Vault Chat', icon: MessageSquare },
    { id: 'notes', label: 'Vault Notes', icon: StickyNote },
    { id: 'links', label: 'Quick Links', icon: Link2 },
    { id: 'html', label: 'HTML Runner', icon: Code },
  ];

  if (!isOpen) return null;

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-[#0a0a1f]"
        >
        <div className="flex h-full">
          <aside className="w-64 bg-[#0d0d24] border-r border-white/5 flex flex-col">
            <div className="p-6 border-b border-white/5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-[#3b4894] to-[#6366f1] rounded-xl flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-white font-bold italic">The Vault</span>
              </div>
            </div>

              <nav className="flex-1 p-4 space-y-1">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-[#3b4894] text-white'
                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <tab.icon className="w-5 h-5" />
                    {tab.label}
                  </button>
                ))}
                
                <button
                  onClick={() => setShowChangelog(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/60 hover:bg-white/5 hover:text-white transition-all"
                >
                  <History className="w-5 h-5" />
                  Change Logs
                </button>
              </nav>

            <div className="p-4 border-t border-white/5">
              <div className="bg-white/5 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/40 uppercase tracking-wider font-semibold">Privacy Mode</span>
                  {cloakMode ? <EyeOff className="w-4 h-4 text-white/40" /> : <Eye className="w-4 h-4 text-white/40" />}
                </div>
                <Button
                  onClick={() => setCloakMode(!cloakMode)}
                  variant={cloakMode ? "default" : "outline"}
                  className={`w-full ${cloakMode ? 'bg-[#3b4894] text-white' : 'bg-white/10 text-white border-white/10 hover:bg-white/20'}`}
                >
                  {cloakMode ? 'Cloaked' : 'Cloak Tab'}
                </Button>
                <p className="text-xs text-white/30 mt-2">Changes title & icon instantly</p>
              </div>
            </div>

            <div className="p-4">
              <button
                onClick={onClose}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-colors text-sm"
              >
                <X className="w-4 h-4" />
                Exit Vault
              </button>
            </div>
          </aside>

          <main className="flex-1 overflow-auto p-8 relative">
            {activeTab === 'games' && (
              <div>
                <h1 className="text-3xl font-bold text-white italic mb-2">Game Library</h1>
                <p className="text-white/50 mb-8">Select a game to play. Games run in sandboxed iframes.</p>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {GAMES.map((game) => (
                    <motion.div
                      key={game.name}
                      whileHover={{ scale: 1.02 }}
                      className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden"
                    >
                      <div className="aspect-video bg-gradient-to-br from-[#1a1a3e] to-[#0d0d24] flex items-center justify-center">
                        <Gamepad2 className="w-16 h-16 text-white/20" />
                      </div>
                      <div className="p-4">
                        <h3 className="text-white font-semibold mb-3">{game.name}</h3>
                        <a
                          href={game.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block w-full text-center py-2 bg-[#3b4894] text-white rounded-lg hover:bg-[#3b4894]/80 transition-colors text-sm"
                        >
                          Play Now
                        </a>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'chat' && (
              <div className="h-full flex gap-6 overflow-hidden">
                <VaultChatSidebar 
                  currentChannel={currentChannel}
                  onChannelSelect={setCurrentChannel}
                  user={user}
                />

                <div className="flex-1 flex flex-col min-w-0">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h1 className="text-2xl font-bold text-white italic">
                        {currentChannel ? `# ${currentChannel.name}` : 'Vault Chat'}
                      </h1>
                      {currentChannel && (
                        <p className="text-white/50 text-xs">
                          {currentChannel.type === 'public' ? 'Public Channel' : 
                           currentChannel.type === 'staff' ? 'Staff Only Channel' :
                           currentChannel.type === 'private' ? 'Private Group' : 'Direct Message'}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {user?.rank === 'admin' && (
                        <Button
                          onClick={clearChat}
                          variant="outline"
                          size="sm"
                          className="bg-white/5 border-white/10 text-red-400 hover:bg-red-500/10 h-8 text-xs"
                        >
                          <Trash2 className="w-3 h-3 mr-2" />
                          Clear Chat
                        </Button>
                      )}
                      <VaultMemberList currentUser={user} onChannelSelect={setCurrentChannel} />
                      <div className="relative">
                        <Button
                          onClick={() => setShowNotifications(!showNotifications)}
                          variant="outline"
                          size="icon"
                          className="bg-white/5 border-white/10 text-white hover:bg-white/10 h-8 w-8 relative"
                        >
                          <Bell className="w-4 h-4" />
                          {notifications.some(n => !n.is_read) && (
                            <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full border-2 border-[#0a0a1f]" />
                          )}
                        </Button>
                        
                        <AnimatePresence>
                          {showNotifications && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: 10 }}
                              className="absolute right-0 mt-2 w-80 bg-[#0d0d24] border border-white/10 rounded-2xl shadow-2xl p-4 z-50"
                            >
                              <div className="flex items-center justify-between mb-4">
                                <h3 className="text-white font-bold text-sm italic">Notifications</h3>
                                <div className="flex gap-2">
                                  <button 
                                    onClick={async () => {
                                      if (!user) return;
                                      await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id);
                                      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
                                    }}
                                    className="text-[10px] text-white/40 hover:text-white"
                                  >
                                    Mark all read
                                  </button>
                                  <button 
                                    onClick={async () => {
                                      if (!user || !confirm('Clear all notifications?')) return;
                                      await supabase.from('notifications').delete().eq('user_id', user.id);
                                      setNotifications([]);
                                    }}
                                    className="text-[10px] text-red-400/60 hover:text-red-400"
                                  >
                                    Clear all
                                  </button>
                                </div>
                              </div>
                              <div className="space-y-2 max-h-64 overflow-auto">
                                {notifications.length === 0 ? (
                                  <p className="text-center text-white/20 text-xs py-4">No notifications yet</p>
                                ) : (
                                  notifications.map(n => (
                                    <div 
                                      key={n.id} 
                                      className={`p-3 rounded-xl border ${n.is_read ? 'bg-white/5 border-transparent' : 'bg-white/10 border-white/10'} transition-all`}
                                    >
                                      <div className="flex items-center gap-2 mb-1">
                                        {n.type === 'mention' && <AtSign className="w-3 h-3 text-[#3b4894]" />}
                                        {n.type === 'reply' && <Reply className="w-3 h-3 text-emerald-400" />}
                                        {n.type === 'invite' && <Plus className="w-3 h-3 text-amber-400" />}
                                        <span className="text-white font-semibold text-xs">{n.title}</span>
                                      </div>
                                      <p className="text-white/60 text-[10px] leading-relaxed">{n.content}</p>
                                    </div>
                                  ))
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col min-h-0">
                    {!user ? (
                      <div className="flex-1 flex items-center justify-center">
                        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 text-center max-w-sm">
                          <div className="w-16 h-16 mx-auto mb-4 bg-red-500/20 rounded-full flex items-center justify-center">
                            <Lock className="w-8 h-8 text-red-400" />
                          </div>
                          <h3 className="text-white text-xl font-bold italic mb-2">Log In</h3>
                          {showAuth ? (
                            <form onSubmit={handleLogin} className="space-y-3 mt-4">
                              <input
                                type="email"
                                value={authEmail}
                                onChange={(e) => setAuthEmail(e.target.value)}
                                placeholder="Email"
                                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 text-sm"
                              />
                              <input
                                type="password"
                                value={authPassword}
                                onChange={(e) => setAuthPassword(e.target.value)}
                                placeholder="Password"
                                className="w-full px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 text-sm"
                              />
                              <Button type="submit" className="w-full bg-[#3b4894]">
                                Sign In
                              </Button>
                            </form>
                          ) : (
                            <Button onClick={() => setShowAuth(true)} className="bg-[#3b4894] mt-4">
                              Log In
                            </Button>
                          )}
                        </div>
                      </div>
                    ) : user.is_banned ? (
                      <div className="flex-1 flex items-center justify-center">
                        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-12 text-center max-w-lg backdrop-blur-sm">
                          <div className="w-24 h-24 mx-auto mb-6 bg-red-500/20 rounded-full flex items-center justify-center animate-pulse">
                            <Ban className="w-12 h-12 text-red-500" />
                          </div>
                          <h2 className="text-red-500 text-4xl font-black italic mb-4 tracking-tighter uppercase">Access Denied</h2>
                          <div className="h-1 w-24 bg-red-500 mx-auto mb-6" />
                          <p className="text-white font-medium text-lg mb-2">Your account has been restricted from the Vault.</p>
                          <p className="text-white/40 text-sm">If you believe this is a mistake, please contact an administrator.</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex-1 bg-white/5 border border-white/10 rounded-2xl p-4 overflow-auto mb-4 relative">
                          {messages.length === 0 ? (
                            <div className="h-full flex items-center justify-center text-white/30">
                              No messages yet. Start the conversation!
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {messages.map((msg) => (
                                <div key={msg.id} className="flex gap-3 group px-2 py-1.5 rounded-xl hover:bg-white/[0.03] transition-colors relative">
                                  <div className="w-8 h-8 bg-gradient-to-br from-[#3b4894] to-[#6366f1] rounded-full flex items-center justify-center flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-white/20 transition-all">
                                    <span className="text-white text-xs font-bold">
                                      {msg.profiles?.username?.[0]?.toUpperCase() || '?'}
                                    </span>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    {msg.reply_to_id && (
                                      <div className="flex items-center gap-2 mb-1 pl-2 border-l-2 border-white/10 opacity-60">
                                        <Reply className="w-2 h-2 text-white/40" />
                                        {msg.reply_to ? (
                                          <>
                                            <span className="text-[10px] font-semibold text-white/60">{msg.reply_to.profiles?.username}</span>
                                            <span className="text-[10px] text-white/30 truncate">{msg.reply_to.content}</span>
                                          </>
                                        ) : (
                                          <span className="text-[10px] text-white/30 italic">Original message deleted</span>
                                        )}
                                      </div>
                                    )}
                                    <div className="flex items-center justify-between group/header">
                                      <div className="flex items-center gap-2">
                                        {msg.profiles?.rank && (
                                          <div className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                                            msg.profiles.rank === 'admin' 
                                              ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                                              : 'bg-white/10 text-white/70 border border-white/10'
                                          }`}>
                                            {msg.profiles.rank}
                                          </div>
                                        )}
                                        <span className={`font-semibold text-sm cursor-pointer hover:underline ${msg.profiles?.rank === 'admin' ? 'text-red-400' : 'text-white'}`}>
                                          {msg.profiles?.username || 'Anonymous'}
                                        </span>
                                        {msg.profiles?.rank && RANK_ICONS[msg.profiles.rank] && (
                                          <span>{RANK_ICONS[msg.profiles.rank]}</span>
                                        )}
                                        <span className="text-white/30 text-[10px]">
                                          {new Date(msg.created_at).toLocaleTimeString()}
                                        </span>
                                        {msg.updated_at && (
                                          <span className="text-white/20 text-[10px] italic">(edited)</span>
                                        )}
                                      </div>
                                  
                                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setReplyingTo(msg);
                                          }}
                                          className="p-1 text-white/40 hover:text-white transition-colors"
                                          title="Reply"
                                        >
                                          <Reply className="w-3 h-3" />
                                        </button>
                                        {(user.id === msg.user_id || isStaff(user.rank)) && (
                                          <>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setEditingMessageId(msg.id);
                                                setEditContent(msg.content);
                                              }}
                                              className="p-1 text-white/40 hover:text-white transition-colors"
                                              title="Edit Message"
                                            >
                                              <Pencil className="w-3 h-3" />
                                            </button>
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteMessage(msg.id);
                                              }}
                                              className="p-1 text-white/40 hover:text-red-400 transition-colors"
                                              title="Delete Message"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </div>
                                    
                                    {editingMessageId === msg.id ? (
                                      <form onSubmit={handleUpdateMessage} className="mt-1">
                                        <input
                                          autoFocus
                                          value={editContent}
                                          onChange={(e) => setEditContent(e.target.value)}
                                          className="w-full px-3 py-1.5 bg-white/10 border border-[#3b4894] rounded-lg text-white text-sm focus:outline-none"
                                        />
                                        <div className="flex gap-2 mt-2">
                                          <Button type="submit" size="sm" className="bg-[#3b4894] h-7 text-xs">Save</Button>
                                          <Button 
                                            type="button" 
                                            onClick={() => setEditingMessageId(null)} 
                                            variant="ghost" 
                                            size="sm" 
                                            className="text-white/50 hover:text-white h-7 text-xs"
                                          >
                                            Cancel
                                          </Button>
                                        </div>
                                      </form>
                                    ) : (
                                      <p className="text-white/80 text-sm break-words whitespace-pre-wrap">{msg.content}</p>
                                    )}
                                  </div>
                                </div>
                              ))}
                              <div ref={chatEndRef} />
                            </div>
                          )}
                        </div>
                        
                        {replyingTo && (
                          <div className="flex items-center justify-between px-4 py-2 bg-white/5 border-t border-white/10 rounded-t-xl text-xs">
                            <div className="flex items-center gap-2 text-white/60">
                              <Reply className="w-3 h-3" />
                              <span>Replying to <span className="font-bold text-white">{replyingTo.profiles?.username}</span></span>
                            </div>
                            <button onClick={() => setReplyingTo(null)} className="text-white/40 hover:text-white">
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        <form onSubmit={handleSendMessage} className="flex gap-3 relative">
                          <AnimatePresence>
                            {showMentions && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="absolute bottom-full left-0 mb-2 w-48 bg-[#0d0d24] border border-white/10 rounded-xl shadow-2xl p-2 z-50"
                              >
                                {profiles
                                  .filter(p => p.username?.toLowerCase().includes(mentionSearch.toLowerCase()))
                                  .slice(0, 5)
                                  .map(p => (
                                    <button
                                      key={p.id}
                                      type="button"
                                      onClick={() => {
                                        const parts = newMessage.split(' ');
                                        parts[parts.length - 1] = `@${p.username} `;
                                        setNewMessage(parts.join(' '));
                                        setShowMentions(false);
                                      }}
                                      className="w-full text-left px-3 py-2 text-xs text-white hover:bg-white/5 rounded-lg flex items-center gap-2"
                                    >
                                      <div className="w-5 h-5 bg-[#3b4894] rounded-full flex items-center justify-center text-[8px] font-bold">
                                        {p.username?.[0].toUpperCase()}
                                      </div>
                                      {p.username}
                                    </button>
                                  ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                          <input
                            type="text"
                            value={newMessage}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNewMessage(val);
                              
                              const lastWord = val.split(' ').pop() || '';
                              if (lastWord.startsWith('@')) {
                                setMentionSearch(lastWord.slice(1));
                                setShowMentions(true);
                              } else {
                                setShowMentions(false);
                              }
                            }}
                            placeholder={user.is_muted ? 'You are muted' : user.is_banned ? 'You are banned' : 'Type a message...'}
                            disabled={user.is_muted || user.is_banned}
                            className={`flex-1 px-4 py-3 bg-white/5 border border-white/10 ${replyingTo ? 'rounded-b-xl' : 'rounded-xl'} text-white placeholder-white/30 text-sm disabled:opacity-50`}
                          />

                          <Button 
                            type="submit" 
                            disabled={user.is_muted || user.is_banned || !newMessage.trim()}
                            className="bg-[#3b4894] px-6"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        </form>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notes' && (
              <VaultNotes user={user} />
            )}

            {activeTab === 'links' && (
              <div>
                <h1 className="text-3xl font-bold text-white italic mb-2">Quick Links</h1>
                <p className="text-white/50 mb-8">Curated collection of useful resources.</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {VAULT_LINKS.map((link) => (
                    <a
                      key={link.name}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-colors"
                    >
                      <Link2 className="w-5 h-5 text-[#3b4894]" />
                      <span className="text-white">{link.name}</span>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'html' && (
              <div className="h-full flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h1 className="text-3xl font-bold text-white italic">HTML Runner</h1>
                    <p className="text-white/50 text-sm">Write and preview HTML/CSS/JS code in real-time.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button onClick={copyCode} variant="outline" size="sm" className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                      Copy
                    </Button>
                    <Button onClick={downloadCode} variant="outline" size="sm" className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                      Download
                    </Button>
                    <Button onClick={resetCode} variant="outline" size="sm" className="bg-white/5 border-white/10 text-red-400 hover:bg-red-500/10">
                      Reset
                    </Button>
                  </div>
                </div>
                
                <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
                  <div className="flex flex-col bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
                    <div className="flex border-b border-white/10 bg-[#0d0d24]">
                      {(['html', 'css', 'js'] as const).map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setEditorTab(tab)}
                          className={`px-6 py-3 text-xs font-bold uppercase tracking-widest transition-colors ${
                            editorTab === tab 
                              ? 'bg-[#3b4894] text-white border-b-2 border-white' 
                              : 'text-white/40 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {tab}
                        </button>
                      ))}
                    </div>
                    <div className="flex-1 relative">
                        {editorTab === 'html' && (
                          <textarea
                            value={htmlCode}
                            onChange={(e) => setHtmlCode(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, setHtmlCode, htmlCode)}
                            className="absolute inset-0 w-full h-full p-4 bg-transparent text-white font-mono text-sm resize-none focus:outline-none"
                            spellCheck={false}
                            placeholder="<!-- HTML here -->"
                          />
                        )}
                        {editorTab === 'css' && (
                          <textarea
                            value={cssCode}
                            onChange={(e) => setCssCode(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, setCssCode, cssCode)}
                            className="absolute inset-0 w-full h-full p-4 bg-transparent text-white font-mono text-sm resize-none focus:outline-none"
                            spellCheck={false}
                            placeholder="/* CSS here */"
                          />
                        )}
                        {editorTab === 'js' && (
                          <textarea
                            value={jsCode}
                            onChange={(e) => setJsCode(e.target.value)}
                            onKeyDown={(e) => handleKeyDown(e, setJsCode, jsCode)}
                            className="absolute inset-0 w-full h-full p-4 bg-transparent text-white font-mono text-sm resize-none focus:outline-none"
                            spellCheck={false}
                            placeholder="// JavaScript here"
                          />
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col bg-white border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                      <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 flex items-center gap-2">
                        <div className="flex gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                          <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        </div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-2">Live Preview</span>
                      </div>
                      <iframe
                        ref={iframeRef}
                        className="flex-1 w-full h-full"
                        sandbox="allow-scripts allow-modals allow-popups"
                        title="HTML Preview"
                      />
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
        </motion.div>
      </AnimatePresence>
      <ChangelogModal isOpen={showChangelog} onClose={() => setShowChangelog(false)} />
      <UpcomingUpdateModal isOpen={showUpcomingUpdate} onClose={() => setShowUpcomingUpdate(false)} />
    </>
  );
}
