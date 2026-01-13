"use client";

import { useState, useEffect } from 'react';
import { Shield, MoreVertical, Ban, VolumeX, Volume2, UserPlus, Trash2, Users, MessageSquare, Search } from 'lucide-react';
import { supabase, Profile, RANK_ICONS, isStaff, UserRank, Channel, canInvite, canModerate } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import { toast } from 'sonner';

interface VaultMemberListProps {
  currentUser: Profile | null;
  onChannelSelect?: (channel: Channel) => void;
}

export function VaultMemberList({ currentUser, onChannelSelect }: VaultMemberListProps) {
  const [members, setMembers] = useState<Profile[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
      async function fetchData() {
        if (!currentUser) return;

        // Get all members, ordered by rank
        const { data: membersData } = await supabase
          .from('profiles')
          .select('*')
          .order('rank', { ascending: false });
        
        if (membersData) setMembers(membersData);

        // Fetch channels where user is a member
        const { data: memberOf } = await supabase
          .from('channel_members')
          .select('channel_id')
          .eq('user_id', currentUser.id);

        const memberChannelIds = memberOf?.map(m => m.channel_id) || [];

        // Fetch public, private and staff channels that the user is a member of
        let query = supabase
          .from('channels')
          .select('*')
          .in('type', ['public', 'private', 'staff'])
          .in('id', memberChannelIds)
          .order('name');

        const { data: channelsData } = await query;
        
        if (channelsData) setChannels(channelsData);
      }

      fetchData();
      const interval = setInterval(fetchData, 30000); // Refresh every 30s

      return () => clearInterval(interval);
    }, [currentUser]);

  const isOnline = (lastSeen: string | null) => {
    if (!lastSeen) return false;
    const diff = Date.now() - new Date(lastSeen).getTime();
    return diff < 10 * 60 * 1000; // 10 minutes
  };

  const isAway = (lastSeen: string | null) => {
    if (!lastSeen) return false;
    const diff = Date.now() - new Date(lastSeen).getTime();
    return diff > 2 * 60 * 1000 && diff < 10 * 60 * 1000; // 2-10 minutes
  };

  const filteredMembers = members.filter(m => 
    m.username?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const onlineMembers = filteredMembers.filter(m => isOnline(m.last_seen_at));
  const offlineMembers = filteredMembers.filter(m => !isOnline(m.last_seen_at));

    const addToChannel = async (userId: string, channelId: string) => {
      if (!currentUser || !canInvite(currentUser.rank)) return;

      // Security check: is currentUser in this channel?
      const { data: membership } = await supabase
        .from('channel_members')
        .select('*')
        .eq('channel_id', channelId)
        .eq('user_id', currentUser.id)
        .single();

      if (!membership && !isStaff(currentUser.rank)) {
        toast.error('You must be a member of this group to invite others');
        return;
      }

      const { error } = await supabase
        .from('channel_members')
        .upsert({ channel_id: channelId, user_id: userId }, { onConflict: 'channel_id,user_id' });

      if (error) {
        toast.error('User already in channel or error adding');
      } else {
        const channel = channels.find(c => c.id === channelId);
        await supabase.from('notifications').insert({
          user_id: userId,
          type: 'invite',
          title: 'Added to group',
          content: `${currentUser.username} added you to #${channel?.name}`,
          link: 'chat'
        });
        toast.success('Added to channel');
      }
    };

    const handleModeration = async (member: Profile, action: 'mute' | 'unmute' | 'ban' | 'unban' | 'set-rank', value?: any) => {
      if (!currentUser || !isStaff(currentUser.rank)) {
        toast.error('Unauthorized');
        return;
      }

      if (!canModerate(currentUser.rank, member.rank)) {
        toast.error('You do not have permission to moderate this user');
        return;
      }

      let update: any = {};
      let reason = '';
      
      if (action === 'mute' || action === 'ban') {
        const promptText = action === 'mute' ? 'Enter reason for muting user:' : 'Enter reason for banning user:';
        const input = window.prompt(promptText);
        if (input === null) return; // Cancelled
        if (!input.trim()) {
          toast.error('A reason is required');
          return;
        }
        reason = input.trim();
      }

      if (action === 'mute') update = { is_muted: true };
      if (action === 'unmute') update = { is_muted: false };
      if (action === 'ban') update = { is_banned: true };
      if (action === 'unban') update = { is_banned: false };
      if (action === 'set-rank') update = { rank: value };

      const { error } = await supabase
        .from('profiles')
        .update(update)
        .eq('id', member.id);

      if (error) {
        toast.error(error.message);
      } else {
        toast.success('Action successful');
        setMembers(prev => prev.map(m => m.id === member.id ? { ...m, ...update } : m));

        // Post announcement to #general if it was a mute or ban
        if ((action === 'mute' || action === 'ban') && reason) {
          const { data: general } = await supabase
            .from('channels')
            .select('id')
            .eq('slug', 'general')
            .single();
            
          if (general) {
            const announcement = `🚨 ${member.username} was ${action === 'mute' ? 'muted' : 'banned'} by ${currentUser.username}\nReason: ${reason}`;
            
            await supabase.from('messages').insert({
              channel_id: general.id,
              user_id: currentUser.id,
              content: announcement
            });
          }
        }
      }
    };

  const startDM = async (otherUser: Profile) => {
    if (!currentUser || !onChannelSelect) return;

    // Direct query to find existing DM between these two users
    const { data: existingChannel } = await supabase
      .from('channels')
      .select(`
        *,
        members:channel_members!inner(*)
      `)
      .eq('type', 'dm')
      .eq('channel_members.user_id', otherUser.id)
      .filter('id', 'in', `(
        SELECT channel_id 
        FROM channel_members 
        WHERE user_id = '${currentUser.id}'
      )`)
      .maybeSingle();

    // Wait, Supabase JS doesn't support subqueries like that easily in .filter()
    // Let's use a simpler approach that is still more efficient than the old one.
    
    // 1. Get all DM channels the current user is in
    const { data: myDms } = await supabase
      .from('channel_members')
      .select('channel_id')
      .eq('user_id', currentUser.id);
    
    const myDmIds = myDms?.map(m => m.channel_id) || [];

    if (myDmIds.length > 0) {
      // 2. See if the other user is in any of those channels (and it's a DM)
      const { data: commonDm } = await supabase
        .from('channel_members')
        .select('*, channels!inner(*)')
        .eq('user_id', otherUser.id)
        .eq('channels.type', 'dm')
        .in('channel_id', myDmIds)
        .maybeSingle();

      if (commonDm) {
        const existingDm = commonDm.channels as Channel;
        
        await supabase
          .from('channel_members')
          .update({ is_hidden: false })
          .eq('channel_id', existingDm.id);

        onChannelSelect(existingDm);
        setIsOpen(false);
        return;
      }
    }

    // Create new DM
    const { data: newDm, error } = await supabase
      .from('channels')
      .insert({
        name: `${currentUser.username} & ${otherUser.username}`,
        type: 'dm',
        created_by: currentUser.id
      })
      .select()
      .single();

    if (error) {
      toast.error(error.message);
      return;
    }

    if (newDm) {
      await supabase.from('channel_members').insert([
        { channel_id: newDm.id, user_id: currentUser.id, is_hidden: false },
        { channel_id: newDm.id, user_id: otherUser.id, is_hidden: false }
      ]);
      onChannelSelect(newDm);
      setIsOpen(false);
    }
  };

  const MemberItem = ({ member }: { member: Profile }) => (
    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 group">
      <div className="flex items-center gap-2 overflow-hidden">
        <div className="relative flex-shrink-0">
          <div className="w-7 h-7 bg-gradient-to-br from-[#3b4894] to-[#6366f1] rounded-full flex items-center justify-center">
            <span className="text-white text-[10px] font-bold">
              {member.username?.[0]?.toUpperCase() || '?'}
            </span>
          </div>
          <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#0d0d24] ${
            isOnline(member.last_seen_at) 
              ? (isAway(member.last_seen_at) ? 'bg-amber-500' : 'bg-green-500')
              : 'bg-slate-600'
          }`} />
        </div>
          <div className="overflow-hidden">
            <div className="flex items-center gap-2">
              {member.rank && (
                <div className={`px-1 py-0 rounded-[4px] text-[7px] font-black uppercase tracking-tighter ${
                  member.rank === 'admin' 
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                    : 'bg-white/10 text-white/70 border border-white/10'
                }`}>
                  {member.rank}
                </div>
              )}
              <span className={`text-xs font-medium truncate ${member.rank === 'admin' ? 'text-red-400' : 'text-white'} ${!isOnline(member.last_seen_at) ? 'opacity-50' : ''}`}>
                {member.username}
              </span>
              {RANK_ICONS[member.rank] && <span className="text-[10px]">{RANK_ICONS[member.rank]}</span>}
            </div>
            <div className="flex gap-1 items-center">
              {member.is_muted && <span className="text-[7px] text-red-400 font-bold uppercase bg-red-400/10 px-1 rounded">Muted</span>}
              {member.is_banned && <span className="text-[7px] text-red-500 font-bold uppercase bg-red-500/10 px-1 rounded">Banned</span>}
            </div>
          </div>
      </div>

      <div className="flex items-center gap-1">
        {currentUser && currentUser.id !== member.id && (
          <button 
            onClick={() => startDM(member)}
            className="p-1 text-white/40 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
            title="Message"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
        )}

        {currentUser && (isStaff(currentUser.rank) || canInvite(currentUser.rank)) && currentUser.id !== member.id && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1 text-white/40 hover:text-white opacity-20 group-hover:opacity-100 transition-opacity">
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 bg-[#1a1a3e] border-white/10 text-white z-[110]">
                {isStaff(currentUser.rank) && (
                  <>
                    <div className="px-2 py-1.5 text-xs text-white/40 font-semibold uppercase">Moderation</div>
                    {member.is_muted ? (
                      <DropdownMenuItem onClick={() => handleModeration(member, 'unmute')} className="hover:bg-white/5 cursor-pointer text-xs">
                        <Volume2 className="w-3.5 h-3.5 mr-2" /> Unmute User
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => handleModeration(member, 'mute')} className="hover:bg-white/5 cursor-pointer text-red-400 text-xs">
                        <VolumeX className="w-3.5 h-3.5 mr-2" /> Mute User
                      </DropdownMenuItem>
                    )}
                    
                    {member.is_banned ? (
                      <DropdownMenuItem onClick={() => handleModeration(member, 'unban')} className="hover:bg-white/5 cursor-pointer text-xs">
                        <Shield className="w-3.5 h-3.5 mr-2" /> Unban User
                      </DropdownMenuItem>
                    ) : (
                      <DropdownMenuItem onClick={() => handleModeration(member, 'ban')} className="hover:bg-white/5 cursor-pointer text-red-500 text-xs">
                        <Ban className="w-3.5 h-3.5 mr-2" /> Ban User
                      </DropdownMenuItem>
                    )}

                    {currentUser.rank === 'admin' && (
                      <>
                        <DropdownMenuSeparator className="bg-white/5" />
                        <div className="px-2 py-1.5 text-xs text-white/40 font-semibold uppercase">Set Rank</div>
                        {(['moderator', 'elite', 'verified', 'member'] as UserRank[]).map((r) => (
                          <DropdownMenuItem 
                            key={r} 
                            onClick={() => handleModeration(member, 'set-rank', r)}
                            className={`hover:bg-white/5 cursor-pointer text-xs ${member.rank === r ? 'bg-white/10' : ''}`}
                          >
                            {RANK_ICONS[r]} {r.charAt(0).toUpperCase() + r.slice(1)}
                          </DropdownMenuItem>
                        ))}
                      </>
                    )}
                  </>
                )}

                {canInvite(currentUser.rank) && channels.length > 0 && (
                  <>
                    <DropdownMenuSeparator className="bg-white/5" />
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger className="hover:bg-white/5 cursor-pointer text-xs">
                        <UserPlus className="w-3.5 h-3.5 mr-2" /> Add to Group
                      </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent className="bg-[#1a1a3e] border-white/10 text-white min-w-[150px] z-[110]">
                          {channels
                            .filter(c => c.type === 'private' || c.type === 'staff')
                            .map((channel) => (
                            <DropdownMenuItem 
                              key={channel.id}
                              onClick={() => addToChannel(member.id, channel.id)}
                              className="hover:bg-white/5 cursor-pointer text-xs"
                            >
                              # {channel.name}
                            </DropdownMenuItem>
                          ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

      </div>
    </div>
  );

  return (
    <div className="relative">
      <Button
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
        size="sm"
        className="bg-white/5 border-white/10 text-white hover:bg-white/10 flex items-center gap-2 h-8 text-xs"
      >
        <Users className="w-3 h-3" />
        <span>{onlineMembers.length} Online</span>
      </Button>

      {isOpen && (
        <div className="absolute top-10 right-0 w-64 bg-[#0d0d24] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden">
          <div className="p-3 border-b border-white/5 bg-white/5 flex items-center justify-between">
            <h3 className="text-white font-bold text-[10px] uppercase tracking-wider opacity-40">Members</h3>
            <span className="text-[10px] text-white/30">{onlineMembers.length} online / {members.length} total</span>
          </div>
          
          <div className="px-2 py-2 border-b border-white/5 bg-[#0d0d24]">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/20" />
              <input
                type="text"
                placeholder="Search members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-md py-1.5 pl-8 pr-2 text-[11px] text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 transition-colors"
              />
            </div>
          </div>

          <div className="max-h-96 overflow-auto p-1 space-y-0.5">
            {onlineMembers.length > 0 && (
              <>
                <div className="px-2 py-1 text-[9px] text-white/20 font-bold uppercase">Online</div>
                {onlineMembers.map(member => <MemberItem key={member.id} member={member} />)}
              </>
            )}
            {offlineMembers.length > 0 && (
              <>
                <div className="px-2 py-1 mt-2 text-[9px] text-white/20 font-bold uppercase">Offline</div>
                {offlineMembers.map(member => <MemberItem key={member.id} member={member} />)}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
