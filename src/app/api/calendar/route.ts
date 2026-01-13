import { NextResponse } from 'next/server';
import ical from 'node-ical';

const ICS_URL = 'https://www.smhs.org/fs/calendar-manager/events.ics?calendar_ids%5B%5D=17';
export async function GET(request: Request) {
  const START_DATE = new Date();
  START_DATE.setHours(0, 0, 0, 0);
  
  try {
    const events = await ical.async.fromURL(ICS_URL);
    
    const parsedEvents = Object.values(events)
      .filter((event): event is ical.VEvent => event.type === 'VEVENT')
      .map(event => ({
        id: event.uid,
        title: event.summary || 'No Title',
        description: event.description || '',
        start: event.start ? new Date(event.start).toISOString() : null,
        end: event.end ? new Date(event.end).toISOString() : null,
        allDay: !event.start || (event.start as Date).getHours() === 0,
        location: event.location || ''
      }))
      .filter(event => event.start && new Date(event.start) >= START_DATE)
      .sort((a, b) => new Date(a.start!).getTime() - new Date(b.start!).getTime());
    
    return NextResponse.json({ events: parsedEvents });
  } catch (error) {
    console.error('Calendar fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch calendar' }, { status: 500 });
  }
}
