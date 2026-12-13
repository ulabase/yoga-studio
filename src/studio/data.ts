import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@ulabase/kit-react';
import { since } from '../episode';

/** The ISO week of a date, as the bookings and the reports name it: 2026-W51. */
export function isoWeek(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  // the Thursday of the date's week decides the year the week belongs to
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/**
 * The week the studio's schedule is for: the current one, or next week's on Sunday. `?week=2026-W51` fixes another one for
 * the tab, as the recordings of the video series do.
 */
function chosenWeek(): string {
  // the classes run Monday to Saturday: on Sunday the schedule is already next week's
  const upcoming = isoWeek(new Date(Date.now() + 86400000));
  if (typeof window === 'undefined') return upcoming;
  const asked = new URLSearchParams(window.location.search).get('week');
  if (asked && /^\d{4}-W\d{2}$/.test(asked)) sessionStorage.setItem('yoga.week', asked);
  return sessionStorage.getItem('yoga.week') ?? upcoming;
}

export const WEEK = chosenWeek();

export interface YogaClass {
  _id: string;
  title: string;
  weekday: string;
  time: string;
  teacher: string;
  level?: string;
  seats: number;
}

export interface Booking {
  _id: { $oid: string };
  classId: string;
  week?: string;
}

interface Count {
  _id: string;
  booked: number;
}

const order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * The schedule of the week as a member sees it: the classes, the member's own bookings and, from
 * episode 4, the free spots of every class, kept current from episode 5 by the change stream.
 */
export function useSchedule() {
  const auth = useAuth();
  const [classes, setClasses] = useState<YogaClass[] | null>(null);
  const [mine, setMine] = useState<Booking[]>([]);
  const [booked, setBooked] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadClasses = useCallback(async () => {
    try {
      const res = await auth.api('/classes?pagesize=50');
      const list = (await res.json()) as YogaClass[];
      setClasses(list.sort((a, b) => order.indexOf(a.weekday) - order.indexOf(b.weekday)));
    } catch (err) {
      setError((err as { message?: string }).message ?? 'The classes could not be read.');
    }
  }, [auth]);

  const loadMine = useCallback(async () => {
    if (!since(3)) return;
    // the service returns the member's own bookings only; the week is picked here, since a member
    // may not send a filter of their own
    const res = await auth.api('/bookings?pagesize=100');
    setMine(((await res.json()) as Booking[]).filter(b => b.week === WEEK));
  }, [auth]);

  // the report counts every member's bookings; the app sets the counts beside the seats
  const loadSpots = useCallback(async () => {
    if (!since(4)) return;
    const res = await auth.api(`/bookings/_aggrs/free-spots?week=${WEEK}`);
    const counts = (await res.json()) as Count[];
    setBooked(Object.fromEntries(counts.map(c => [c._id, c.booked])));
  }, [auth]);

  useEffect(() => {
    void loadClasses();
    void loadMine();
    void loadSpots();
  }, [loadClasses, loadMine, loadSpots]);

  // every booking added or removed by anybody: the free spots are read again, and the member's own
  // bookings too, since one may come from elsewhere (another window, or Claude booking for them)
  useEffect(() => {
    if (!since(5)) return;
    return auth.stream('/bookings/_streams/changes', { onEvent: () => void Promise.all([loadSpots(), loadMine()]) });
  }, [auth, loadSpots, loadMine]);

  const book = async (classId: string) => {
    setBusy(classId);
    try {
      await auth.api('/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId, week: WEEK }),
      });
      await Promise.all([loadMine(), since(5) ? Promise.resolve() : loadSpots()]);
    } finally {
      setBusy(null);
    }
  };

  const cancel = async (booking: Booking) => {
    setBusy(booking.classId);
    try {
      await auth.api(`/bookings/${booking._id.$oid}`, { method: 'DELETE' });
      await Promise.all([loadMine(), since(5) ? Promise.resolve() : loadSpots()]);
    } finally {
      setBusy(null);
    }
  };

  const free = (c: YogaClass) => c.seats - (booked[c._id] ?? 0);
  const bookingOf = (classId: string) => mine.find(b => b.classId === classId);

  return { classes, mine, booked, free, bookingOf, book, cancel, busy, error };
}
