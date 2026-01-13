"use client";

import { MessageSquare } from 'lucide-react';

export function FloatingSuggestions() {
  return (
    <a
      href="https://forms.office.com/r/w1vMXk8RtA"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-8 right-8 flex items-center gap-2 bg-[#3b4894] text-white px-5 py-3 rounded-lg shadow-lg hover:bg-[#3b4894]/90 transition-all hover:scale-105 z-40"
    >
      <MessageSquare className="w-5 h-5" />
      <span className="font-medium">Suggestions</span>
    </a>
  );
}
