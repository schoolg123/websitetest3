"use client";

import { Calendar, Info, BookOpen, Laptop, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

const menuItems = [
  { icon: Calendar, label: 'Bell Schedule', href: 'https://home.smhsstudents.org/uncategorized/bell-schedule/' },
  { icon: Info, label: 'Tech Center', href: 'https://3000-d6c6359d-d529-4637-99f7-32959297a9cf.orchids.cloud/#' },
  { icon: BookOpen, label: 'eBooks', href: 'https://home.smhsstudents.org/ecampus/' },
  { icon: Laptop, label: 'Loaner Laptops', href: 'https://3000-d6c6359d-d529-4637-99f7-32959297a9cf.orchids.cloud/#' },
  { icon: Trophy, label: 'Athletics', href: 'https://3000-d6c6359d-d529-4637-99f7-32959297a9cf.orchids.cloud/#' },
];

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  return (
    <aside className={cn("w-80", className)}>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Main Menu</h2>
        <nav className="space-y-1">
          {menuItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="flex items-center gap-3 px-3 py-3 text-slate-600 hover:bg-slate-50 rounded-lg transition-colors"
            >
              <item.icon className="w-5 h-5 text-slate-400" />
              <span className="text-sm font-medium">{item.label}</span>
            </a>
          ))}
        </nav>
      </div>

      <div className="mt-6 bg-[#3b4894] rounded-2xl p-6 text-white">
        <h3 className="text-lg font-bold mb-2">Need Tech Help?</h3>
        <p className="text-sm text-white/80 mb-4">
          The Tech Center is open Mon-Fri, 7:30am – 3:30pm.
        </p>
        <a
          href="https://helpme.smhs.org/portal/login.php"
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full bg-white text-[#3b4894] text-center py-3 rounded-lg font-semibold hover:bg-slate-100 transition-colors"
        >
          Open Support Ticket
        </a>
      </div>
    </aside>
  );
}
