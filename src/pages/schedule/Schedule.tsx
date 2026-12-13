import { useAuth } from '@ulabase/kit-react';
import { since } from '../../episode';
import { useSchedule } from '../../studio/data';
import '../../studio/studio.css';
import { environment } from '../../environments/environment';
import { Link } from 'react-router-dom';

/** The first screen of the studio: this week's classes, and from episode 3 a spot to book. */
export default function Schedule() {
  const auth = useAuth();
  const s = useSchedule();
  const firstName = auth.user?.profile?.name?.trim() ?? '';

  return (
    <div className="studio-page">
      <header className="studio-hero">
        <p className="studio-kicker">This week at the studio</p>
        <h1>{firstName ? `Hi ${firstName}, find your class` : 'Find your class'}</h1>
        {since(5) && (
          <p className="studio-live">
            <span className="studio-live-dot" /> Free spots update live
          </p>
        )}
      </header>
      {environment.demo && (
        <p className="studio-tip">
          Tap <strong>Book</strong> to take a spot: it appears in <Link to="/bookings">My bookings</Link>, and only you
          see it. Open this page in a second window and book there: the free spots change here at once. You can also{' '}
          <Link to="/claude">book by asking Claude</Link>, or buy a <Link to="/pack">pack of ten classes</Link>.
        </p>
      )}

      {s.error && <p className="studio-error">{s.error}</p>}

      <div className="studio-grid">
        {(s.classes ?? []).map(c => {
          const booking = s.bookingOf(c._id);
          const free = s.free(c);
          const full = free <= 0;
          return (
            <article key={c._id} className={`studio-card${booking ? ' is-booked' : ''}`} data-class={c._id}>
              <div className="studio-when">
                <span className="studio-day">{c.weekday.slice(0, 3)}</span>
                <span className="studio-time">{c.time}</span>
              </div>
              <div className="studio-body">
                <h2>{c.title}</h2>
                <p className="studio-meta">
                  with {c.teacher}
                  {c.level && <span className="studio-level">{c.level}</span>}
                </p>
                {since(4) ? (
                  <div className="studio-spots" data-free={free}>
                    <div className="studio-bar">
                      <span style={{ width: `${Math.min(100, ((c.seats - free) / c.seats) * 100)}%` }} />
                    </div>
                    <span className="studio-spots-label">{full ? 'Full' : `${free} of ${c.seats} spots free`}</span>
                  </div>
                ) : (
                  <p className="studio-meta">{c.seats} spots</p>
                )}
              </div>
              {since(3) && (
                <div className="studio-action">
                  {booking ? (
                    <button className="studio-btn is-booked" disabled={s.busy === c._id} onClick={() => void s.cancel(booking)}>
                      Booked ✓
                    </button>
                  ) : (
                    <button className="studio-btn" disabled={full || s.busy === c._id} onClick={() => void s.book(c._id)}>
                      {full ? 'Full' : 'Book'}
                    </button>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
