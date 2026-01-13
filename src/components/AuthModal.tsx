"use client";

import { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mail, Lock, ArrowRight, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

const STUDENT_EMAIL_DOMAIN = '@smhsstudents.org';
const BYPASS_CODE = 'Turbo';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'login' | 'signup';
  onSwitchMode: () => void;
  onBypassRequired: (email: string) => void;
  isBypassed?: boolean;
}

export function AuthModal({ isOpen, onClose, mode, onSwitchMode, onBypassRequired, isBypassed }: AuthModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (!email.endsWith(STUDENT_EMAIL_DOMAIN) && !isBypassed) {
          onBypassRequired(email);
          setLoading(false);
          return;
        }
        
        const response = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });

        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Signup failed');
        
        // Auto-login after signup
        const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
        
        toast.success('Account created! You are now logged in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success('Welcome back!');
      }
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-none">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-[#e8ebf4] rounded-full flex items-center justify-center">
              <ArrowRight className="w-8 h-8 text-[#3b4894]" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-center text-[#3b4894] mb-2">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-center text-slate-500 mb-8">
            {mode === 'login' ? 'Log in to your student account.' : 'Sign up for a student account.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@smhsstudents.org"
                  className="w-full h-12 pl-12 pr-4 border-2 border-slate-200 rounded-xl text-sm focus:border-[#3b4894] focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pl-12 pr-4 border-2 border-slate-200 rounded-xl text-sm focus:border-[#3b4894] focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-[#3b4894] hover:bg-[#3b4894]/90 text-white rounded-xl font-semibold"
            >
              {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Sign Up'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-6">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              onClick={onSwitchMode}
              className="text-[#3b4894] font-semibold hover:underline"
            >
              {mode === 'login' ? 'Sign Up' : 'Sign In'}
            </button>
          </p>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs text-center text-slate-400 uppercase tracking-wider">
              Secure Authentication • SMHS Student Portal
            </p>
            <p className="text-xs text-center text-slate-300 mt-1">
              https://uibejtqgiafjteijfqii.supabase.co
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface BypassModalProps {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  onSuccess: () => void;
}

export function BypassModal({ isOpen, onClose, email, onSuccess }: BypassModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().toLowerCase() === BYPASS_CODE.toLowerCase()) {
      setError(false);
      onSuccess();
    } else {
      setError(true);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-none">
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-[#e8ebf4] rounded-full flex items-center justify-center">
              <Lock className="w-8 h-8 text-[#3b4894]" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-center text-[#3b4894] mb-2">
            Access Restricted
          </h2>
          <p className="text-center text-slate-500 mb-8">
            Non-student email detected. Please enter the bypass code to continue.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                Bypass Code
              </label>
              <input
                type="password"
                value={code}
                onChange={(e) => { setCode(e.target.value); setError(false); }}
                placeholder="• • • •"
                className={`w-full h-12 px-4 border-2 rounded-xl text-sm text-center tracking-[0.5em] font-mono focus:outline-none transition-colors ${
                  error ? 'border-red-400 focus:border-red-400' : 'border-slate-200 focus:border-[#3b4894]'
                }`}
                required
              />
              {error && (
                <p className="text-red-500 text-xs mt-2 text-center">Invalid bypass code</p>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="flex-1 h-12 rounded-xl"
              >
                Back
              </Button>
              <Button
                type="submit"
                className="flex-1 h-12 bg-[#3b4894] hover:bg-[#3b4894]/90 text-white rounded-xl font-semibold"
              >
                Verify Code
              </Button>
            </div>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs text-center text-slate-400 uppercase tracking-wider">
              Secure Authentication • SMHS Student Portal
            </p>
            <p className="text-xs text-center text-slate-300 mt-1">
              https://uibejtqgiafjteijfqii.supabase.co
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
