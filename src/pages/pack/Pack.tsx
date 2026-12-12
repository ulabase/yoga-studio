import { useEffect, useState } from 'react';
import { useAuth } from '@ulabase/kit-react';
import '../../studio/studio.css';

/**
 * Episode 7: the 10-class pack. The app asks the service for an order and goes to Stripe's
 * checkout; back here, the order says whether it was paid.
 *
 * The order's id is kept in sessionStorage before leaving for Stripe: the return URL is set on
 * the service, and the fragment with the order does not always come back with the buyer.
 */
const PENDING = 'yoga.pendingOrder';
export default function Pack() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState<'paid' | 'waiting' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // back from Stripe: #order=<id>&secret=<secret>
  useEffect(() => {
    const f = new URLSearchParams(window.location.hash.slice(1));
    const id = f.get('order') ?? sessionStorage.getItem(PENDING);
    if (!id) return;
    setPaid('waiting');
    let tries = 0;
    const poll = async () => {
      const res = await auth.api(`/orders/${id}`).catch(() => null);
      const order = (await res?.json().catch(() => null)) as { status?: string } | null;
      if (order?.status === 'paid') {
        sessionStorage.removeItem(PENDING);
        return setPaid('paid');
      }
      if (++tries < 20) return void setTimeout(poll, 1500);
      // not paid after half a minute: a checkout left halfway, so the Buy button comes back
      sessionStorage.removeItem(PENDING);
      setPaid(null);
    };
    void poll();
  }, [auth]);

  const buy = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await auth.api('/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ productId: 'pack-10', quantity: 1 }] }),
      });
      const { _id, checkout_url } = (await res.json()) as { _id: string | { $oid: string }; checkout_url: string };
      sessionStorage.setItem(PENDING, typeof _id === 'string' ? _id : _id.$oid);
      window.location.assign(checkout_url);
    } catch {
      setError('The checkout could not start.');
      setBusy(false);
    }
  };

  return (
    <div className="studio-page">
      <header className="studio-hero">
        <p className="studio-kicker">Class packs</p>
        <h1>{paid === 'paid' ? 'Your pack is ready!' : 'Come more often, pay less'}</h1>
      </header>
      <article className="studio-card studio-pack">
        <div className="studio-when">
          <span className="studio-time">10</span>
          <span className="studio-day">classes</span>
        </div>
        <div className="studio-body">
          <h2>10-class pack</h2>
          <p className="studio-meta">Ten classes of your choice, any day of the week.</p>
          <p className="studio-price">€90</p>
        </div>
        <div className="studio-action">
          {paid === 'paid' ? (
            <span className="studio-btn is-booked">Paid ✓</span>
          ) : paid === 'waiting' ? (
            <span className="studio-btn is-booked">Confirming…</span>
          ) : (
            <button className="studio-btn" disabled={busy} onClick={() => void buy()}>
              {busy ? 'Opening checkout…' : 'Buy'}
            </button>
          )}
        </div>
      </article>
      {error && <p className="studio-error">{error}</p>}
    </div>
  );
}
