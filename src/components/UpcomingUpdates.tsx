"use client";

import { motion, AnimatePresence } from 'framer-motion';
import { Rocket, X, Star, Zap, Sparkles, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface UpcomingUpdateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UpcomingUpdateModal({ isOpen, onClose }: UpcomingUpdateModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-lg bg-[#0d0d24] border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
        >
          {/* Decorative background */}
          <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-br from-[#3b4894]/30 to-transparent pointer-events-none" />
          <div className="absolute top-10 right-10 w-32 h-32 bg-[#6366f1]/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="relative p-8">
            <button
              onClick={onClose}
              className="absolute top-6 right-6 p-2 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-all"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-gradient-to-br from-[#3b4894] to-[#6366f1] rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Rocket className="w-8 h-8 text-white animate-bounce" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white italic tracking-tight">Major Update Incoming!</h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase rounded-full border border-emerald-500/30">Version 1.3.0</span>
                  <span className="text-white/40 text-[10px] font-medium tracking-wider uppercase">Releasing Soon</span>
                </div>
              </div>
            </div>

            <div className="space-y-6 mb-8">
              <p className="text-white/60 leading-relaxed">
                We're putting the finishing touches on the next big evolution of The Vault. Get ready for enhanced security, smoother performance, and brand new social features!
              </p>

              <div className="grid gap-4">
                <div className="flex items-start gap-3 p-4 bg-white/5 border border-white/10 rounded-2xl transition-all hover:bg-white/[0.07] hover:border-white/20">
                  <div className="p-2 bg-amber-500/20 rounded-xl">
                    <Star className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1">Global Leaderboards</h4>
                    <p className="text-xs text-white/40">Compete with other vault users and show off your achievements.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-white/5 border border-white/10 rounded-2xl transition-all hover:bg-white/[0.07] hover:border-white/20">
                  <div className="p-2 bg-indigo-500/20 rounded-xl">
                    <Zap className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1">Instant File Sharing</h4>
                    <p className="text-xs text-white/40">Share images and snippets directly in your private group chats.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 p-4 bg-white/5 border border-white/10 rounded-2xl transition-all hover:bg-white/[0.07] hover:border-white/20">
                  <div className="p-2 bg-emerald-500/20 rounded-xl">
                    <Sparkles className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white mb-1">Custom Themes</h4>
                    <p className="text-xs text-white/40">Personalize your vault experience with new dark and light theme options.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button
                onClick={onClose}
                className="flex-1 h-12 bg-[#3b4894] hover:bg-[#3b4894]/80 text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Got it!
              </Button>
              <Button
                variant="outline"
                className="h-12 border-white/10 bg-white/5 text-white/60 hover:text-white hover:bg-white/10 rounded-xl"
              >
                <Bell className="w-4 h-4 mr-2" />
                Notify Me
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
