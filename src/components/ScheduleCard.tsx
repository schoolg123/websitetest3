"use client";

import { useState, useEffect } from 'react';
import { Calendar, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  start: string;
  end: string;
  allDay: boolean;
  location: string;
}

export function ScheduleCard() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);

  useEffect(() => {
    async function fetchEvents() {
      try {
          const res = await fetch('/api/calendar');
          const data = await res.json();
          // Filter to get the first 5 unique days
          const uniqueDays: CalendarEvent[] = [];
          const seenDates = new Set<string>();
          
            if (data.events) {
              for (const event of data.events) {
                // Use UTC date string to avoid local timezone shifts
                const dateObj = new Date(event.start);
                const dateStr = dateObj.toISOString().split('T')[0];
                if (!seenDates.has(dateStr)) {
                  seenDates.add(dateStr);
                  uniqueDays.push(event);
                }
                if (uniqueDays.length >= 5) break;
              }
            }
            
            setEvents(uniqueDays);
          } catch {
          console.error('Failed to fetch events');
        } finally {
          setLoading(false);
        }
      }
      fetchEvents();
    }, []);
  
    const formatDate = (dateStr: string) => {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        timeZone: 'UTC'
      }).toUpperCase();
    };

  return (
    <>
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Calendar className="w-5 h-5 text-slate-500" />
          <h2 className="text-lg font-semibold text-slate-900">Schedule</h2>
        </div>

        {loading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="animate-pulse flex items-center gap-4 py-3">
                <div className="w-16 h-4 bg-slate-200 rounded" />
                <div className="flex-1 h-4 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1">
            {events.map((event, idx) => (
              <button
                key={event.id || idx}
                onClick={() => setSelectedEvent(event)}
                className="w-full flex items-center py-4 border-b border-slate-100 last:border-0 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition-colors text-left"
              >
                <div className="w-20 text-xs font-semibold text-[#3b4894]">
                  ALL DAY
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-[#3b4894]">{event.title}</div>
                  <div className="text-xs text-slate-400 uppercase">{formatDate(event.start)}</div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-300" />
              </button>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-[#3b4894] text-xl">{selectedEvent?.title}</DialogTitle>
          </DialogHeader>
          <div className="text-sm text-slate-500 mb-4">All Day Event</div>
          {selectedEvent?.description && (
            <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-700 whitespace-pre-wrap font-mono">
              {selectedEvent.description}
            </div>
          )}
          <button 
            onClick={() => setSelectedEvent(null)}
            className="mt-4 text-[#3b4894] font-semibold uppercase text-sm tracking-wide self-end"
          >
            Close
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
