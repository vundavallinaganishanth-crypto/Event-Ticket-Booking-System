import { useState } from 'react';
import { api } from '../api.js';
import { money } from '../format.js';

/** Lets the user pick a ticket count (1..seats left) and confirms the booking. */
export default function BookModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const max = event.seatsAvailable;

  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await api(`/events/${event._id}/book`, { method: 'POST', body: { tickets } });
      onBooked(`Booked ${tickets} ticket${tickets > 1 ? 's' : ''} for ${event.name}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-ink/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={`Book ${event.name}`}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-extrabold">{event.name}</h2>
        <p className="text-sm text-ink/70">{money(event.price)} per ticket</p>

        <p className="label mt-5">How many tickets?</p>
        <div className="flex items-center gap-4">
          <button className="btn-ghost !px-3" aria-label="Fewer tickets" disabled={tickets <= 1} onClick={() => setTickets(tickets - 1)}>−</button>
          <span className="w-8 text-center font-display text-2xl font-extrabold" aria-live="polite">{tickets}</span>
          <button className="btn-ghost !px-3" aria-label="More tickets" disabled={tickets >= max} onClick={() => setTickets(tickets + 1)}>+</button>
          <span className="text-xs text-ink/60">{max} left</span>
        </div>

        <p className="mt-5 flex justify-between border-t border-dashed border-ink/20 pt-4 font-bold">
          <span>Total</span><span>{money(event.price * tickets)}</span>
        </p>
        {error && <p role="alert" className="mt-3 rounded-lg bg-coral/10 px-3 py-2 text-sm font-medium text-coral">{error}</p>}
        <div className="mt-5 flex gap-2">
          <button className="btn-ghost flex-1" onClick={onClose}>Close</button>
          <button className="btn-primary flex-1" disabled={busy} onClick={confirm}>{busy ? 'Booking…' : 'Confirm booking'}</button>
        </div>
      </div>
    </div>
  );
}
