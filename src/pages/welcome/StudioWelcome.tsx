/* ─────────────────────────────────────────────────────────────────────────
   The studio's public first page, from episode 2 on: what the studio offers,
   this week's classes and, in the public demo, a note that it is a demo of
   Ulabase, with Stripe's test card. Signed-in members never see it: "/" sends them to the schedule.
   ───────────────────────────────────────────────────────────────────────── */

import { Link, Navigate } from 'react-router-dom';
import { useAuth, takeReturnUrl } from '@ulabase/kit-react';
import { environment } from '../../environments/environment';
import DemoBanner from '../../studio/DemoBanner';
import '../../studio/studio.css';
import './StudioWelcome.css';

/** The week's classes, as the setup writes them (backend/studio.ts): the page shows them to anyone. */
const CLASSES = [
  { day: 'Mon', time: '07:00', title: 'Sunrise flow', teacher: 'Maya', level: 'all levels' },
  { day: 'Tue', time: '18:00', title: 'Vinyasa flow', teacher: 'Maya', level: 'intermediate' },
  { day: 'Wed', time: '12:30', title: 'Lunch break yoga', teacher: 'Sam', level: 'beginners' },
  { day: 'Thu', time: '19:00', title: 'Yin yoga', teacher: 'Sam', level: 'all levels' },
  { day: 'Fri', time: '18:30', title: 'Power yoga', teacher: 'Leo', level: 'advanced' },
  { day: 'Sat', time: '10:00', title: 'Morning hatha', teacher: 'Maya', level: 'all levels' },
];

export default function StudioWelcome() {
  const { isAuthenticated, initializing } = useAuth();
  if (initializing) return null;
  // signed in: back to the page the guard turned away, if any (a deep link), else the app
  if (isAuthenticated) return <Navigate to={takeReturnUrl() ?? '/home'} replace />;

  const { emailRegistration, oauthLogin } = environment.features;
  const canJoin = emailRegistration || oauthLogin;

  return (
    <div className="sw">
      <DemoBanner />
      <header className="sw-header">
        <span className="sw-logo">Yoga Studio</span>
        <nav className="sw-nav">
          <Link to="/auth/login" className="btn-secondary">Sign in</Link>
          {canJoin && <Link to="/auth/signup" className="btn-primary">Join</Link>}
        </nav>
      </header>

      <main className="sw-main">
        <div className="sw-top">
        <section className="sw-hero">
          <p className="studio-kicker">A small yoga studio</p>
          <h1>Book your class in a tap.</h1>
          <p className="sw-lead">
            See this week's classes, book a spot, and know how many are left before you leave home.
            Come often with a pack of ten classes, paid by card.
          </p>
          <div className="sw-actions">
            {canJoin && <Link to="/auth/signup" className="btn-primary">Join the studio</Link>}
            <Link to="/auth/login" className="btn-secondary">Sign in</Link>
          </div>
        </section>
        {environment.demo && <aside className="sw-demo" aria-label="About this demo">
          <h2>A demo of Ulabase</h2>
          <p>
            Yoga Studio is a demo of <a href="https://ulabase.com">Ulabase</a>, the backend that gives apps their core
            APIs. It is a real app, built step by step in a video series: sign-up,
            bookings that only their owner sees, free spots that update live, a weekly report and payments. Join
            with your own email address: you will receive a confirmation link.
          </p>
          <p>
            Payments run in Stripe's test mode, and no money is taken. To buy the class pack, pay with the card{' '}
            <code>4242 4242 4242 4242</code>, any future date and any CVC.
          </p>
          <p className="sw-links">
            <a href="https://ulabase.com/videos">Watch the video series</a>
            <a href="https://github.com/ulabase/starter-yoga-studio">The code on GitHub</a>
            <a href="https://ulabase.com">Ulabase</a>
          </p>
        </aside>}
        </div>

        <section aria-labelledby="sw-week">
          <h2 id="sw-week" className="sw-title">This week</h2>
          <div className="sw-classes">
            {CLASSES.map(c => (
              <article key={c.day} className="studio-card sw-class">
                <div className="studio-when">
                  <span className="studio-day">{c.day}</span>
                  <span className="studio-time">{c.time}</span>
                </div>
                <div className="studio-body">
                  <h3>{c.title}</h3>
                  <p className="studio-meta">
                    with {c.teacher}
                    <span className="studio-level">{c.level}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>


      </main>
    </div>
  );
}
