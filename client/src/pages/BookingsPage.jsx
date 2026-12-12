import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { money, when, hasStarted } from '../format.js';

export default function BookingsPage() {
  const [bookings, setBookings] = useState(null);
  const [error, setError] = useState('');

  const load = () => api('/bookings/me').then(setBookings).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function cancel(b) {
    if (!window.confirm(`Cancel ${b.tickets} ticket(s) for ${b.event?.name}?`)) return;
    try {
      setError('');
      await api(`/bookings/${b._id}/cancel`, { method: 'POST' });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold sm:text-4xl">My bookings</h1>
      {error && <p role="alert" className="mt-4 text-coral">{error}</p>}
      {bookings === null && !error && <p className="mt-6 text-ink/60">Loading…</p>}
      {bookings?.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-ink/20 p-8 text-center text-ink/70">
          You haven't booked anything yet. <Link to="/" className="font-bold text-violet underline">Find an event</Link>
        </p>
      )}
      <ul className="mt-6 space-y-4">
        {bookings?.map((b) => {
          const cancellable = b.status === 'confirmed' && b.event && !hasStarted(b.event.date);
          return (
            <li key={b._id} className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-5 shadow-sm">
              <div className="min-w-0 flex-1">
                <h2 className="text-lg font-extrabold">{b.event?.name ?? 'Event removed'}</h2>
                <p className="text-sm text-ink/70">
                  {b.event ? `${b.event.venue} · ${when(b.event.date)}` : 'This event is no longer listed'}
                </p>
                <p className="mt-1 text-xs text-ink/50">Booked {when(b.bookedAt)}</p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl font-extrabold">{money(b.totalPrice)}</p>
                <p className="text-sm text-ink/70">{b.tickets} ticket{b.tickets > 1 ? 's' : ''}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${b.status === 'confirmed' ? 'bg-lime text-ink' : 'bg-ink/10 text-ink/60'}`}>
                {b.status}
              </span>
              {cancellable && <button className="btn-danger" onClick={() => cancel(b)}>Cancel</button>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
