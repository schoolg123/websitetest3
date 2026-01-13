import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRank = 'admin' | 'moderator' | 'elite' | 'verified' | 'member';

export const RANK_WEIGHTS: Record<UserRank, number> = {
  admin: 100,
  moderator: 50,
  elite: 30,
  verified: 20,
  member: 10
};

export const canModerate = (staffRank: UserRank, targetRank: UserRank) => {
  return RANK_WEIGHTS[staffRank] > RANK_WEIGHTS[targetRank];
};

export interface Profile {
  id: string;
  username: string | null;
  full_name: string | null;
  rank: UserRank;
  is_muted: boolean;
  is_banned: boolean;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
}

export interface Channel {
  id: string;
  name: string;
  slug: string | null;
  type: 'public' | 'private' | 'staff' | 'dm';
  created_by: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  user_id: string;
  channel_id: string;
  content: string;
  reply_to_id: string | null;
  created_at: string;
  updated_at?: string;
  profiles?: Profile;
  reply_to?: Message & { profiles: Profile };
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'mention' | 'reply' | 'invite' | 'system';
  title: string | null;
  content: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ChannelInvite {
  id: string;
  channel_id: string;
  inviter_id: string;
  invitee_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  channels?: Channel;
  inviter?: Profile;
}

export const RANK_ICONS: Record<UserRank, string> = {
  admin: '👑',
  moderator: '🛡️',
  elite: '⭐',
  verified: '✅',
  member: ''
};

export const canPostUrls = (rank: UserRank) => ['admin', 'moderator', 'elite'].includes(rank);
export const canPostMedia = (rank: UserRank) => ['admin', 'moderator', 'elite'].includes(rank);
export const isStaff = (rank: UserRank) => ['admin', 'moderator'].includes(rank);
export const canInvite = (rank: UserRank) => ['admin', 'moderator', 'elite', 'verified'].includes(rank);
