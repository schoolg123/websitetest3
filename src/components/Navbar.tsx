"use client";

import { useState, useRef, useCallback } from 'react';
import { Search, Bell, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { User as SupabaseUser } from '@supabase/supabase-js';

interface NavbarProps {
  onLoginClick: () => void;
  onSignupClick: () => void;
  onSecretAccess: () => void;
  user: SupabaseUser | null;
  onLogout: () => void;
}

export function Navbar({ onLoginClick, onSignupClick, onSecretAccess, user, onLogout }: NavbarProps) {
  const clickCount = useRef(0);
  const clickTimer = useRef<NodeJS.Timeout | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleLogoClick = useCallback(() => {
    clickCount.current += 1;
    
    if (clickTimer.current) {
      clearTimeout(clickTimer.current);
    }
    
    if (clickCount.current >= 5) {
      clickCount.current = 0;
      onSecretAccess();
    } else {
      clickTimer.current = setTimeout(() => {
        clickCount.current = 0;
      }, 2000);
    }
  }, [onSecretAccess]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-slate-200">
      <div className="flex items-center justify-between px-6 h-16">
        <div className="flex items-center gap-3 cursor-pointer select-none" onClick={handleLogoClick}>
          <div className="w-10 h-10 bg-[#3b4894] rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">SM</span>
          </div>
          <span className="text-lg font-semibold text-slate-900">SM Student Portal</span>
        </div>

        <div className="flex-1 max-w-2xl mx-8">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search resources..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-11 pr-4 bg-slate-100 rounded-full text-sm border-none outline-none focus:ring-2 focus:ring-[#3b4894]/20"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="p-2 text-slate-500 hover:text-slate-700 transition-colors">
            <Bell className="w-5 h-5" />
          </button>
          
          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-full">
                <User className="w-4 h-4 text-slate-500" />
                <span className="text-sm font-medium text-slate-700 max-w-[150px] truncate">
                  {user.email}
                </span>
              </div>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={onLogout}
                className="text-slate-500 hover:text-red-600 hover:bg-red-50"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          ) : (
            <>
              <Button 
                variant="ghost" 
                onClick={onLoginClick}
                className="text-[#3b4894] hover:text-[#3b4894]/80 font-medium"
              >
                Login
              </Button>
              <Button 
                onClick={onSignupClick}
                className="bg-[#3b4894] hover:bg-[#3b4894]/90 text-white rounded-lg px-6"
              >
                Sign Up
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
