"use client";

import { ExternalLink } from 'lucide-react';

const links = [
  { name: 'Aeries Portal', url: 'https://aeries.smhs.org/Parent/Default.aspx' },
  { name: 'Aludos', url: 'https://app.alludolearning.com/' },
  { name: 'Quiz Portal', url: 'https://quiz.smhs.org/' },
  { name: 'Microsoft Teams', url: 'https://teams.microsoft.com/' },
  { name: 'Office 365', url: 'https://www.office.com/' },
  { name: 'Naviance', url: 'https://student.naviance.com/' },
  { name: 'Turnitin', url: 'https://www.turnitin.com/' },
];

export function QuickLinks() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-6">
        <ExternalLink className="w-5 h-5 text-slate-500" />
        <h2 className="text-lg font-semibold text-slate-900">Quick Links</h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {links.map((link) => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-3 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:border-[#3b4894] hover:text-[#3b4894] transition-colors"
          >
            {link.name}
          </a>
        ))}
      </div>
    </div>
  );
}
