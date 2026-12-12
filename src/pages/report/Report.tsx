import { useEffect, useState } from 'react';
import { useAuth } from '@ulabase/kit-react';
import { WEEK, type YogaClass } from '../../studio/data';
import '../../studio/studio.css';

interface Row {
  _id: string;
  booked: number;
  members: number;
}

/** The studio's weekly report: the aggregation `weekly-report`, called by name with the week. */
export default function Report() {
  const auth = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [classes, setClasses] = useState<YogaClass[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [r, c] = await Promise.all([
          auth.api(`/bookings/_aggrs/weekly-report?week=${WEEK}`).then(x => x.json()),
          auth.api('/classes?pagesize=50').then(x => x.json()),
        ]);
        setRows(r as Row[]);
        setClasses(c as YogaClass[]);
      } catch (err) {
        setError((err as { status?: number }).status === 403 ? 'Only the studio can see this report.' : 'The report could not be read.');
      }
    })();
  }, [auth]);

  const byId = new Map(classes.map(c => [c._id, c]));
  const all = classes
    .map(c => ({ c, booked: rows?.find(r => r._id === c._id)?.booked ?? 0 }))
    .sort((a, b) => b.booked / b.c.seats - a.booked / a.c.seats);

  return (
    <div className="studio-page">
      <header className="studio-hero">
        <p className="studio-kicker">Studio report · week {WEEK.slice(-2)}</p>
        <h1>How full is each class?</h1>
      </header>
      {error && <p className="studio-error">{error}</p>}
      {rows && (
        <div className="studio-report">
          {all.map(({ c, booked }) => {
            const pct = Math.round((booked / c.seats) * 100);
            return (
              <div key={c._id} className="studio-report-row" data-class={c._id}>
                <span className="studio-report-name">
                  <strong>{byId.get(c._id)?.title}</strong>
                  <span className="studio-meta">{c.weekday} {c.time}</span>
                </span>
                <div className="studio-bar is-big">
                  <span style={{ width: `${pct}%` }} />
                </div>
                <span className="studio-report-num">
                  {booked} / {c.seats}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
