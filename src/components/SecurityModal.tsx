"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Shield, X, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '@/lib/supabase';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (code: string) => void;
}

const VAULT_CODE = 'eagles';
const ADMIN_CODE = 'admin';
const ADMIN_EMAIL = 'glschool1@outlook.com';

export function SecurityModal({ isOpen, onClose, onSuccess }: SecurityModalProps) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUserEmail(user?.email ?? null);
    });
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isNormalSuccess = code === VAULT_CODE;
    const isAdminSuccess = code === ADMIN_CODE && userEmail === ADMIN_EMAIL;

    if (isNormalSuccess || isAdminSuccess) {
      setError(false);
      onSuccess(code);
    } else {
      setError(true);
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md p-0 overflow-hidden border-none bg-white">
        <motion.div 
          className="p-8"
          animate={shake ? { x: [-10, 10, -10, 10, 0] } : {}}
          transition={{ duration: 0.4 }}
        >
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-[#e8ebf4] to-[#d4d9ed] rounded-full flex items-center justify-center">
              <Shield className="w-8 h-8 text-[#3b4894]" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-center text-slate-900 mb-2">
            Security Clearance Required
          </h2>
          <p className="text-center text-slate-500 mb-8">
            Enter your access code to proceed to the secure area.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  value={code}
                  onChange={(e) => { setCode(e.target.value); setError(false); }}
                  placeholder="Access Code"
                  className={`w-full h-14 pl-12 pr-4 border-2 rounded-xl text-sm focus:outline-none transition-colors ${
                    error ? 'border-red-400 focus:border-red-400' : 'border-[#3b4894] focus:border-[#3b4894]'
                  }`}
                  autoFocus
                />
              </div>
              {error && (
                <p className="text-red-500 text-xs mt-2 text-center">Access denied. Invalid code.</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-14 bg-gradient-to-r from-[#3b4894] to-[#5a6bb5] hover:from-[#3b4894]/90 hover:to-[#5a6bb5]/90 text-white rounded-xl font-semibold text-base"
            >
              Verify Identity
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs text-center text-slate-400 uppercase tracking-wider">
              Classified System • Authorization Required
            </p>
          </div>
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
