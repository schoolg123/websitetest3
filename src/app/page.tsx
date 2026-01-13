"use client";

import { useState, useEffect } from 'react';
import { Navbar } from '@/components/Navbar';
import { Sidebar } from '@/components/Sidebar';
import { ScheduleCard } from '@/components/ScheduleCard';
import { QuickLinks } from '@/components/QuickLinks';
import { FloatingSuggestions } from '@/components/FloatingSuggestions';
import { AuthModal, BypassModal } from '@/components/AuthModal';
import { SecurityModal } from '@/components/SecurityModal';
import { VaultOverlay } from '@/components/VaultOverlay';
import { Toaster } from 'sonner';
import { supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';
import { toast } from 'sonner';

export default function Home() {
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [bypassModalOpen, setBypassModalOpen] = useState(false);
  const [bypassEmail, setBypassEmail] = useState('');
  const [isBypassed, setIsBypassed] = useState(false);
  const [securityModalOpen, setSecurityModalOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error('Error logging out');
    } else {
      toast.success('Logged out successfully');
    }
  };

  const handleLoginClick = () => {
    setAuthMode('login');
    setAuthModalOpen(true);
  };

  const handleSignupClick = () => {
    setAuthMode('signup');
    setAuthModalOpen(true);
  };

  const handleSwitchMode = () => {
    setAuthMode(authMode === 'login' ? 'signup' : 'login');
  };

  const handleBypassRequired = (email: string) => {
    setBypassEmail(email);
    setAuthModalOpen(false);
    setBypassModalOpen(true);
  };

  const handleBypassSuccess = () => {
    setBypassModalOpen(false);
    setIsBypassed(true);
    setAuthMode('signup');
    setAuthModalOpen(true);
  };

  const handleSecretAccess = () => {
    setSecurityModalOpen(true);
  };

  const handleVaultAccess = (code: string) => {
    setSecurityModalOpen(false);
    if (code === 'admin') {
      window.location.href = '/admin';
    } else {
      setVaultOpen(true);
    }
  };

  return (
    <>
      <Toaster position="top-center" richColors />
      
      <div className="min-h-screen bg-[#f8fafc]">
        <Navbar 
          onLoginClick={handleLoginClick}
          onSignupClick={handleSignupClick}
          onSecretAccess={handleSecretAccess}
          user={user}
          onLogout={handleLogout}
        />
        
        <div className="pt-24 pb-16 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-12 gap-6">
              <div className="col-span-12 lg:col-span-3">
                <Sidebar />
              </div>
              
              <div className="col-span-12 lg:col-span-5">
                <ScheduleCard />
              </div>
              
              <div className="col-span-12 lg:col-span-4">
                <QuickLinks />
              </div>
            </div>
          </div>
        </div>

        <footer className="py-6 text-center text-sm text-slate-400 border-t border-slate-200">
          © 2026 Grant SM website. All rights reserved.
        </footer>
      </div>

      <FloatingSuggestions />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        mode={authMode}
        onSwitchMode={handleSwitchMode}
        onBypassRequired={handleBypassRequired}
        isBypassed={isBypassed}
      />

      <BypassModal
        isOpen={bypassModalOpen}
        onClose={() => setBypassModalOpen(false)}
        email={bypassEmail}
        onSuccess={handleBypassSuccess}
      />

      <SecurityModal
        isOpen={securityModalOpen}
        onClose={() => setSecurityModalOpen(false)}
        onSuccess={handleVaultAccess}
      />

      <VaultOverlay
        isOpen={vaultOpen}
        onClose={() => setVaultOpen(false)}
      />
    </>
  );
}
