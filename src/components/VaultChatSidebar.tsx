"use client";

import { useState, useEffect } from 'react';
import { Hash, MessageSquare, Plus, Users, User as UserIcon, Lock, Trash2, Shield } from 'lucide-react';
import { supabase, Channel, Profile } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface VaultChatSidebarProps {
  currentChannel: Channel | null;
  onChannelSelect: (channel: Channel) => void;
  user: Profile | null;
}

export function VaultChatSidebar({ currentChannel, onChannelSelect, user }: VaultChatSidebarProps) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [groups, setGroups] = useState<Channel[]>([]);
  const [staffChannels, setStaffChannels] = useState<Channel[]>([]);
  const [dms, setDms] = useState<Channel[]>([]);

  useEffect(() => {
    async function fetchChannels() {
      if (!user) return;

      const { data: allChannels } = await supabase
        .from('channels')
        .select('*')
        .in('type', ['public', 'private', 'staff'])
        .order('name');
      
      if (allChannels) {
        setChannels(allChannels.filter(c => c.type === 'public'));
        
        // Groups (private) - only show if member
        const { data: memberOf } = await supabase
          .from('channel_members')
          .select('channel_id')
          .eq('user_id', user.id);
        
        const memberIds = memberOf?.map(m => m.channel_id) || [];
        setGroups(allChannels.filter(c => c.type === 'private' && memberIds.includes(c.id)));
        
        // Staff channels - only for staff
        if (user.rank === 'admin' || user.rank === 'moderator') {
          setStaffChannels(allChannels.filter(c => c.type === 'staff'));
        } else {
          setStaffChannels([]);
        }
      }

      // Fetch DMs where user is a member
      const { data: userDMMemberships, error: dmError } = await supabase
        .from('channel_members')
        .select(`
          channel_id,
          channels!inner (
            id,
            name,
            type,
            created_at,
            created_by
          )
        `)
        .eq('user_id', user.id)
        .eq('is_hidden', false)
        .eq('channels.type', 'dm');

      if (dmError) {
        console.error('Error fetching DM memberships:', dmError);
        setDms([]);
        return;
      }

      if (userDMMemberships && userDMMemberships.length > 0) {
        const dmIds = userDMMemberships.map(m => m.channel_id);
        
        // Fetch ALL members for these DM channels to find the other person
        const { data: allDMMembers, error: membersError } = await supabase
          .from('channel_members')
          .select(`
            channel_id,
            profiles (*)
          `)
          .in('channel_id', dmIds);

        if (membersError) {
          console.error('Error fetching DM members:', membersError);
          // Fallback: show DMs without other user profiles if possible
          setDms(userDMMemberships.map(m => ({ ...m.channels as any, otherUser: null })));
          return;
        }

        const processedDms = userDMMemberships.map(membership => {
          const channel = membership.channels as any;
          const channelMembers = allDMMembers?.filter(m => m.channel_id === channel.id) || [];
          const otherMember = channelMembers.find((m: any) => m.profiles?.id !== user.id);
          
          return {
            ...channel,
            otherUser: otherMember?.profiles || null
          };
        });

        setDms(processedDms);
      } else {
        setDms([]);
      }
    }

    fetchChannels();


    const channelSub = supabase
      .channel('channels-sidebar')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'channels' }, () => {
        fetchChannels();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'channel_members' }, () => {
        fetchChannels();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channelSub);
    };
  }, [user]);

    const createChannel = async (type: 'public' | 'private' | 'staff') => {
      if (!user) return;
      
      // Permission check: Only admins/moderators can create public or staff channels
      if ((type === 'public' || type === 'staff') && user.rank !== 'admin' && user.rank !== 'moderator') {
        toast.error('Only staff can create channels');
        return;
      }

      const label = type === 'public' ? 'channel' : type === 'private' ? 'group' : 'staff channel';
      const name = prompt(`Enter ${label} name:`);
      if (!name) return;

      const slug = name.toLowerCase().replace(/\s+/g, '-');
      const { data: channel, error } = await supabase
        .from('channels')
        .insert({ name, slug, type, created_by: user.id })
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      if (channel) {
        // Add the creator as a member
        await supabase.from('channel_members').insert({
          channel_id: channel.id,
          user_id: user.id
        });
        
        onChannelSelect(channel);
      }
    };

  const deleteChannel = async (e: React.MouseEvent, channel: Channel) => {
    e.stopPropagation();
    if (channel.slug === 'general') {
      toast.error('Cannot delete the general channel');
      return;
    }

    if (!confirm(`Are you sure you want to delete #${channel.name}?`)) return;

    const { error } = await supabase
      .from('channels')
      .delete()
      .eq('id', channel.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Channel deleted');
      if (currentChannel?.id === channel.id) {
        const general = channels.find(c => c.slug === 'general');
        if (general) onChannelSelect(general);
      }
    }
  };

  const hideChannel = async (e: React.MouseEvent, channel: Channel) => {
    e.stopPropagation();
    if (!user) return;

    if (!confirm(`Are you sure you want to hide ${channel.type === 'dm' ? 'this DM' : 'this group'}?`)) return;

    const { error } = await supabase
      .from('channel_members')
      .update({ is_hidden: true })
      .eq('channel_id', channel.id)
      .eq('user_id', user.id);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success('Hidden successfully');
      if (currentChannel?.id === channel.id) {
        const general = channels.find(c => c.slug === 'general');
        if (general) onChannelSelect(general);
      }
    }
  };

  return (
    <div className="w-64 bg-[#0d0d24] border-r border-white/5 flex flex-col h-full overflow-hidden">
      <div className="flex-1 overflow-auto">
        {/* Public Channels */}
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-bold text-xs uppercase tracking-wider opacity-40">Channels</h2>
            <button onClick={() => createChannel('public')} className="p-1 hover:bg-white/5 rounded text-white/60 hover:text-white">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1">
            {channels.map((ch) => (
              <div key={ch.id} className="group relative">
                <button
                  onClick={() => onChannelSelect(ch)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                    currentChannel?.id === ch.id
                      ? 'bg-[#3b4894] text-white'
                      : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Hash className="w-4 h-4" />
                  <span className="truncate flex-1 text-left">{ch.name}</span>
                  {(user?.id === ch.created_by || user?.rank === 'admin') && ch.slug !== 'general' && (
                    <button
                      onClick={(e) => deleteChannel(e, ch)}
                      className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Private Groups */}
        <div className="p-4 border-b border-white/5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white font-bold text-xs uppercase tracking-wider opacity-40">Private Groups</h2>
            <button onClick={() => createChannel('private')} className="p-1 hover:bg-white/5 rounded text-white/60 hover:text-white">
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1">
            {groups.length === 0 ? (
              <p className="text-[10px] text-white/20 px-3 italic">No private groups</p>
            ) : (
              groups.map((group) => (
                <div key={group.id} className="group relative">
                  <button
                    onClick={() => onChannelSelect(group)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                      currentChannel?.id === group.id
                        ? 'bg-[#3b4894] text-white'
                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Lock className="w-4 h-4" />
                    <span className="truncate flex-1 text-left">{group.name}</span>
                    <button
                      onClick={(e) => hideChannel(e, group)}
                      className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Staff Only */}
        {(user?.rank === 'admin' || user?.rank === 'moderator') && (
          <div className="p-4 border-b border-white/5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-red-400 font-bold text-xs uppercase tracking-wider opacity-60">Staff Only</h2>
              <button onClick={() => createChannel('staff')} className="p-1 hover:bg-white/5 rounded text-white/60 hover:text-white">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              {staffChannels.map((staff) => (
                <div key={staff.id} className="group relative">
                  <button
                    onClick={() => onChannelSelect(staff)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                      currentChannel?.id === staff.id
                        ? 'bg-[#3b4894] text-white'
                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    <span className="truncate flex-1 text-left">{staff.name}</span>
                    <button
                      onClick={(e) => deleteChannel(e, staff)}
                      className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Direct Messages */}
        <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white font-bold text-xs uppercase tracking-wider opacity-40">Direct Messages</h2>
              </div>
              <div className="space-y-1">
                {dms.length === 0 ? (
                  <p className="text-[10px] text-white/20 px-3">No active DMs</p>
                ) : (
                  dms.map((dm: any) => {
                    const otherUser = dm.otherUser;
                    const isOnline = otherUser?.last_seen_at && (Date.now() - new Date(otherUser.last_seen_at).getTime() < 10 * 60 * 1000);
                    
                    return (
                      <div key={dm.id} className="group relative">
                        <button
                          onClick={() => onChannelSelect(dm)}
                          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-all ${
                            currentChannel?.id === dm.id
                              ? 'bg-[#3b4894] text-white'
                              : 'text-white/60 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-slate-600'}`} />
                          <span className="truncate flex-1 text-left">{otherUser?.username || dm.name}</span>
                          <button
                            onClick={(e) => hideChannel(e, dm)}
                            className="p-1 opacity-0 group-hover:opacity-100 hover:text-red-400 transition-all"
                            title="Hide DM"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
          </div>
      </div>
    </div>
  );
}
