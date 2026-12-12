import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@ulabase/kit-react';
import { since } from '../episode';

/** The week the studio's schedule is for, as the bookings and the reports name it. */
export const WEEK = '2026-W51';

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

  // every booking added or removed by anybody: the free spots are read again
  useEffect(() => {
    if (!since(5)) return;
    return auth.stream('/bookings/_streams/changes', { onEvent: () => void loadSpots() });
  }, [auth, loadSpots]);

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
