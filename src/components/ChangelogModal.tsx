"use client";

import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ChangelogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const UPDATES = [
  {
    title: "Banned vs Muted",
    description: "Differentiated restrictions: Banned users get an Access Denied overlay, while muted users can still read but not speak.",
    icon: ShieldAlert,
    color: "text-red-400"
  },
  {
    title: "Mandatory Reasons",
    description: "Staff are now required to provide a reason for all moderation actions to ensure transparency.",
    icon: CheckCircle2,
    color: "text-emerald-400"
  },
  {
    title: "Chat Announcements",
    description: "Every ban and mute is automatically logged and announced in the #general channel for all to see.",
    icon: Sparkles,
    color: "text-blue-400"
  },
  {
    title: "Quick Ban Button",
    description: "Added a dedicated Ban button to the message context menu for staff to quickly handle bad actors.",
    icon: X,
    color: "text-amber-400"
  }
];

export function ChangelogModal({ isOpen, onClose }: ChangelogModalProps) {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="w-full max-w-lg bg-[#0d0d24] border border-white/10 rounded-3xl shadow-2xl overflow-hidden"
        >
          <div className="relative p-8">
            <button
              onClick={onClose}
              className="absolute top-6 right-6 p-2 text-white/40 hover:text-white hover:bg-white/5 rounded-full transition-all"
            >
              <X className="w-5 h-5" />
            </button>
  
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 bg-[#3b4894]/20 rounded-2xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-[#3b4894]" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white italic">Vault Update v1.2.2</h2>
                <p className="text-white/40 text-sm">See what's new in the secret sector</p>
              </div>
            </div>

            <div className="space-y-6">
              {UPDATES.map((update, index) => (
                <motion.div
                  key={update.title}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex gap-4 p-4 bg-white/5 rounded-2xl border border-white/5"
                >
                  <div className={`mt-1 ${update.color}`}>
                    <update.icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold text-sm mb-1">{update.title}</h3>
                    <p className="text-white/50 text-xs leading-relaxed">
                      {update.description}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="mt-8">
              <Button
                onClick={onClose}
                className="w-full bg-[#3b4894] hover:bg-[#3b4894]/80 text-white h-12 rounded-xl font-bold italic"
              >
                Got it, let's go!
              </Button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}


