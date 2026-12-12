import { useSchedule } from '../../studio/data';
import '../../studio/studio.css';

/** The member's own bookings: the service returns only theirs, whoever asks. */
export default function MyBookings() {
  const s = useSchedule();
  const byId = new Map((s.classes ?? []).map(c => [c._id, c]));

  return (
    <div className="studio-page">
      <header className="studio-hero">
        <p className="studio-kicker">My bookings</p>
        <h1>{s.mine.length ? `You're booked for ${s.mine.length} ${s.mine.length === 1 ? 'class' : 'classes'}` : 'No bookings yet'}</h1>
      </header>
      <div className="studio-list">
        {s.mine.map(b => {
          const c = byId.get(b.classId);
          return (
            <div key={b._id.$oid} className="studio-row">
              <span className="studio-day">{c?.weekday.slice(0, 3)}</span>
              <span className="studio-time">{c?.time}</span>
              <strong>{c?.title ?? b.classId}</strong>
              <span className="studio-meta">with {c?.teacher}</span>
              <button className="studio-link" disabled={s.busy === b.classId} onClick={() => void s.cancel(b)}>
                Cancel
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
